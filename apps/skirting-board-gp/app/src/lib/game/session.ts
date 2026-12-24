import type { IdleClocks, IdlePayMode, IdleSession } from '@ld/game'
import type { SnapshotStatus, SnapshotStore } from '@ld/offline'
import type { Balance, BodyId, BuyResult, CatchResult, ClaimResult, EconomyState, GameSave, ImproveResult, MoveOnResult, MoveResult, PaintId, PartId, Place, Plan, RaceId, RaceResult, ReturnSummary, TapResult, UpgradeId } from '@ld/skirting-board-gp-core'
import { createIdleSession } from '@ld/game'
import { buildTrack, buy, carRate, catchBattery, changeLook, claimJob, crewBuy, earn, finishRace, improvePart, MAX_COINS, moveHouse, moveOn, newSave, placeFor, placeOf, rulesFor, settle, tap, togglePart } from '@ld/skirting-board-gp-core'

export type GameStatus = 'loading' | 'ready' | 'future' | 'corrupt'

/** Laps paid while watching, for the coins that rise from the finish line. */
export interface Payout {
  credits: number
  /** Counts up with every payout, so the same amount twice still shows twice. */
  serial: number
}

/** Everything the screen draws from. Replaced, never changed, so React can compare by identity. */
export interface GameView {
  status: GameStatus
  save: GameSave
  /** Each car's work a millisecond, by slot, without turbo. */
  rates: number[]
  /** Steady-clock time the economy was last settled, so the race can carry the cars on smoothly between ticks. */
  settledAt: number
  saveStatus: SnapshotStatus
  payout: Payout | null
  /** The newest save could not be read and an older one was loaded. */
  fellBack: boolean
}

export interface SessionOptions {
  store: SnapshotStore<GameSave>
  clocks: IdleClocks
  /** Time away shorter than this is paid without a summary. */
  summaryAfterMs?: number
}

const TICK_MS = 250
const SAVE_EVERY_MS = 5000
/** How often the crew look for a part to buy. */
const CREW_EVERY_MS = 1000

function emptySummary(): ReturnSummary {
  return { awayMs: 0, laps: 0, credits: 0 }
}

function mergeSummary(earlier: ReturnSummary | null, later: ReturnSummary): ReturnSummary {
  if (!earlier)
    return later
  // Held to the most coins there can be: past it, the sum is no longer a whole number the save can be read back with.
  return { awayMs: earlier.awayMs + later.awayMs, laps: earlier.laps + later.laps, credits: Math.min(MAX_COINS, earlier.credits + later.credits) }
}

/**
 * The running game on this device: one save, one idle clock. Time is paid by the rules in `core`, in small steps
 * while the game is open and once on return. Saved every few seconds, and at once after a purchase, time away, or going
 * to the background. Nothing here decides an outcome; it only asks the rules.
 */
export class GameSession {
  private readonly store: SnapshotStore<GameSave>
  private readonly clocks: IdleClocks
  private readonly summaryAfterMs: number
  private readonly idle: IdleSession
  private readonly listeners = new Set<() => void>()
  private view: GameView
  private economy: EconomyState
  private save: GameSave
  private away: ReturnSummary | null = null
  private timer: ReturnType<typeof setInterval> | null = null
  private lastSaved = 0
  private crewLooked = 0
  private serial = 0
  private booting: Promise<void> | null = null

  constructor(options: SessionOptions) {
    this.store = options.store
    this.clocks = options.clocks
    this.summaryAfterMs = options.summaryAfterMs ?? 60_000
    this.save = this.newGame()
    this.economy = this.save.economy
    const home = placeFor(0).balance
    // The longest any player can be paid for. `pay` holds each one to what they have won.
    const awayCapMs = Math.max(home.awayCapMs, home.perks.away.value)
    this.idle = createIdleSession({ clocks: this.clocks, awayCapMs, pay: (ms, mode) => this.pay(ms, mode) })
    this.view = this.makeView('loading', { fellBack: false, payout: null })
    this.store.subscribe(() => this.publish({}))
  }

  /** Where the team is: every number the rules run on comes from the house it is in. */
  private get place(): Place {
    return placeOf(this.economy)
  }

  private get balance(): Balance {
    return this.place.balance
  }

  private newGame(): GameSave {
    return newSave(placeFor(0).balance, this.clocks.wall())
  }

  subscribe = (listener: () => void) => {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  getView = () => this.view

  /** Loads the save and starts the clock. Safe to call more than once: later calls wait for the first. */
  boot(): Promise<void> {
    this.booting ??= this.load()
    return this.booting
  }

  private async load() {
    const loaded = await this.store.load()
    if (loaded.kind === 'future') {
      this.publish({ status: 'future' })
      return
    }
    if (loaded.kind === 'corrupt') {
      this.publish({ status: 'corrupt' })
      return
    }
    // 0 is a save converted from the first playtest build, whose rules are gone: a new game, starting now.
    const fresh = loaded.kind === 'empty' || loaded.value.settledUtcMs === 0
    this.save = fresh ? this.newGame() : loaded.value
    this.economy = this.save.economy
    this.publish({ status: 'ready', fellBack: loaded.kind === 'loaded' && loaded.fellBack })
    this.collectAway(() => this.idle.start(this.save.settledUtcMs))
    this.startTimer()
    if (fresh)
      await this.persist()
  }

  /** The app went to the background: pays up to now, saves, and stops. */
  async pause() {
    if (this.view.status !== 'ready' || !this.idle.running())
      return
    this.idle.pause()
    this.stopTimer()
    await this.persist()
  }

  /** The app is back: pays the time away once, then carries on. */
  async resume() {
    if (this.view.status !== 'ready' || this.idle.running())
      return
    this.collectAway(() => this.idle.resume())
    this.startTimer()
    await this.persist()
  }

  /** One tap on the race, paid at once. Null while the game is not running. */
  tap(): TapResult | null {
    if (this.view.status !== 'ready' || !this.idle.running())
      return null
    this.idle.tick()
    const result = tap(this.economy, this.balance)
    this.economy = result.state
    this.publish({})
    return result
  }

  /** Buys one level: time so far is paid at the old rate first. `fromLevel` is the level the player was shown. */
  purchase(id: UpgradeId, fromLevel: number): BuyResult {
    this.idle.tick()
    return this.spend(buy(this.economy, this.balance, id, fromLevel))
  }

  /** Builds the circuit the player was shown. */
  build(id: string): BuyResult {
    this.idle.tick()
    return this.spend(buildTrack(this.economy, this.balance, id))
  }

  /** Catches the loose battery the player was shown. */
  catchBattery(serial: number): CatchResult {
    this.idle.tick()
    return this.spend(catchBattery(this.economy, this.balance, serial))
  }

  /** Settles a race at the flag: the medal and its prize, paid and saved before the result is shown. */
  finishRace(id: RaceId, plan: Plan, level: number, taps: number): RaceResult {
    this.idle.tick()
    return this.spend(finishRace(this.economy, this.balance, this.place.career, id, plan, level, taps))
  }

  /** Moves house for the blueprints the player was shown. */
  moveHouse(earned: number): MoveResult {
    this.idle.tick()
    return this.spend(moveHouse(this.economy, this.balance, earned))
  }

  /** Goes on to the next house. `from` is the one the player was told they were leaving. */
  moveOn(from: number): MoveOnResult {
    this.idle.tick()
    return this.spend(moveOn(this.economy, from))
  }

  /** Takes a finished job off the board for its cogs. `serial` is the job the player was shown. */
  claimJob(serial: number): ClaimResult<EconomyState> {
    this.idle.tick()
    return this.spend(claimJob(this.economy, serial))
  }

  /** Makes a gadget one level better for cogs. `fromLevel` is the level the player was shown. */
  improvePart(id: PartId, fromLevel: number): ImproveResult<EconomyState> {
    return this.spend(improvePart(this.economy, id, fromLevel))
  }

  /** Puts a gadget on the car, or takes it off. */
  togglePart(id: PartId) {
    this.change(togglePart(this.economy, id))
  }

  /** Sets how much of what is in hand the crew may spend on parts, percent. */
  setCrewShare(crewShare: number) {
    if (this.balance.crewShares.includes(crewShare))
      this.change({ ...this.economy, crewShare })
  }

  setLook(look: { paint?: PaintId, body?: BodyId }) {
    this.change(changeLook(this.economy, look))
  }

  private change(economy: EconomyState) {
    if (economy !== this.economy)
      this.spend({ ok: true, state: economy })
  }

  private spend<Result extends { ok: true, state: EconomyState } | { ok: false }>(result: Result): Result {
    if (result.ok) {
      this.economy = result.state
      this.publish({})
      void this.persist()
    }
    return result
  }

  dismissSummary() {
    if (!this.save.pendingSummary)
      return
    this.save = { ...this.save, pendingSummary: null }
    this.publish({})
    void this.persist()
  }

  /** The story of the season has been shown, and does not come up by itself again. */
  markSeasonSeen() {
    if (this.save.seasonSeen)
      return
    this.save = { ...this.save, seasonSeen: true }
    this.publish({})
    void this.persist()
  }

  /** How a year of the tour went has been shown, and does not come up by itself again. */
  markYearSeen(year: number) {
    if (this.save.yearsSeen >= year)
      return
    this.save = { ...this.save, yearsSeen: year }
    this.publish({})
    void this.persist()
  }

  /** Playtest builds only: puts the game somewhere else. */
  replace(change: (economy: EconomyState) => EconomyState) {
    this.idle.tick()
    this.change(change(this.economy))
  }

  /** Playtest builds only: hands over coins, to reach a circuit without earning it. */
  grant(credits: number) {
    this.economy = earn(this.economy, credits)
    this.publish({})
    void this.persist()
  }

  /** Playtest builds only: pays `ms` of extra time as if the player had been away. */
  async advance(ms: number) {
    if (this.view.status !== 'ready')
      return
    this.idle.tick()
    this.collectAway(() => {
      let left = ms
      while (left > 0) {
        const step = Math.min(left, rulesFor(this.economy, this.balance).awayCapMs)
        this.pay(step, 'away')
        left -= step
      }
      return { paidMs: ms, forfeitMs: 0 }
    }, 0)
    await this.persist()
  }

  /** Deletes the save on this device and starts again. Ask the player first. */
  async reset() {
    this.stopTimer()
    await this.store.reset()
    this.save = this.newGame()
    this.economy = this.save.economy
    this.publish({ status: 'ready', fellBack: false, payout: null })
    this.idle.start(this.save.settledUtcMs)
    this.startTimer()
    await this.persist()
  }

  dispose() {
    this.stopTimer()
    this.listeners.clear()
  }

  private pay(asked: number, mode: IdlePayMode) {
    const ms = mode === 'away' ? Math.min(asked, rulesFor(this.economy, this.balance).awayCapMs) : asked
    const result = settle(this.economy, this.balance, ms)
    this.economy = result.state
    if (mode === 'away' && this.away) {
      this.away.awayMs += ms
      this.away.laps += result.laps
      this.away.credits = Math.min(MAX_COINS, this.away.credits + result.credits)
    }
    this.publish(mode === 'foreground' && result.laps > 0 ? { payout: { credits: result.credits, serial: ++this.serial } } : {})
  }

  /** Runs a catch-up, and keeps a summary of it for the player when it was long enough to be worth one. */
  private collectAway(run: () => { paidMs: number }, threshold = this.summaryAfterMs) {
    this.away = emptySummary()
    const { paidMs } = run()
    const summary = this.away
    this.away = null
    if (paidMs >= threshold && summary.awayMs > 0) {
      this.save = { ...this.save, pendingSummary: mergeSummary(this.save.pendingSummary, summary) }
      this.publish({})
    }
  }

  private tick = () => {
    this.idle.tick()
    const now = this.clocks.steady()
    if (now - this.crewLooked >= CREW_EVERY_MS) {
      this.crewLooked = now
      const economy = crewBuy(this.economy, this.balance)
      if (economy !== this.economy) {
        this.economy = economy
        this.publish({})
      }
    }
    if (now - this.lastSaved >= SAVE_EVERY_MS)
      void this.persist()
  }

  private startTimer() {
    this.stopTimer()
    this.timer = setInterval(this.tick, TICK_MS)
  }

  private stopTimer() {
    if (this.timer !== null)
      clearInterval(this.timer)
    this.timer = null
  }

  /** Saves the economy with the moment paid time has reached, in one record. */
  private async persist() {
    if (this.view.status !== 'ready')
      return
    this.lastSaved = this.clocks.steady()
    this.save = { ...this.save, economy: this.economy, settledUtcMs: this.idle.watermark() }
    await this.store.save(this.save)
  }

  private makeView(status: GameStatus, extra: Pick<GameView, 'fellBack' | 'payout'>): GameView {
    const save = this.save.economy === this.economy ? this.save : { ...this.save, economy: this.economy }
    return {
      status,
      save,
      rates: this.economy.phase.map((_, slot) => carRate(this.economy, this.balance, slot)),
      settledAt: this.clocks.steady(),
      saveStatus: this.store.status(),
      ...extra,
    }
  }

  private publish(patch: Partial<GameView>) {
    const previous = this.view
    const next = this.makeView(patch.status ?? previous.status, {
      fellBack: patch.fellBack ?? previous.fellBack,
      payout: patch.payout === undefined ? previous.payout : patch.payout,
    })
    // The race carries cars on from the last settlement; a view that settled nothing keeps its time.
    if (next.save.economy === previous.save.economy)
      next.settledAt = previous.settledAt
    this.view = next
    for (const listener of this.listeners)
      listener()
  }
}
