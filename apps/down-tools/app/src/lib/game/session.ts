import type { Amount, AwayReport, BuyResult, CrewId, DigEvent, DigState, GameSave, GearId, KitId, PerkId, RefillResult, TapResult } from '@ld/down-tools-core'
import type { IdleClocks, IdlePayMode, IdleSession } from '@ld/game'
import type { SnapshotStatus, SnapshotStore } from '@ld/offline'
import { awayRules, BALANCE, buyGear, buyKit, fillIn, hire, learn, MOST, newSave, settle, tap } from '@ld/down-tools-core'
import { createIdleSession } from '@ld/game'

export type GameStatus = 'loading' | 'ready' | 'future' | 'corrupt'

/** Everything the screen draws from. Replaced, never changed, so React can compare by identity. */
export interface GameView {
  status: GameStatus
  save: GameSave
  saveStatus: SnapshotStatus
  /** The newest save could not be read and an older one was loaded. */
  fellBack: boolean
}

export interface SessionOptions {
  store: SnapshotStore<GameSave>
  clocks: IdleClocks
  /** Time away shorter than this is dug without a report. */
  reportAfterMs?: number
}

const TICK_MS = 250
const SAVE_EVERY_MS = 5000
/** The longest anybody can be paid for. `pay` holds each player to what they have learned. */
const MOST_AWAY_MS = BALANCE.away.capMs + BALANCE.perks.hours.cap * BALANCE.perks.hours.step

function addReports(earlier: AwayReport | null, later: AwayReport): AwayReport {
  if (!earlier)
    return later
  return {
    ms: earlier.ms + later.ms,
    from: earlier.from,
    to: later.to,
    earned: Math.min(MOST, earlier.earned + later.earned),
    finds: [...earlier.finds, ...later.finds],
    daves: earlier.daves + later.daves,
  }
}

/**
 * The running game on this device: one save, one idle clock. The digging is done by the rules in `core`, in small steps
 * while the game is open and once on return. Saved every few seconds, and at once after a purchase, time away, or going
 * to the background. Nothing here decides an outcome; it only asks the rules.
 */
export class GameSession {
  private readonly store: SnapshotStore<GameSave>
  private readonly clocks: IdleClocks
  private readonly reportAfterMs: number
  private readonly idle: IdleSession
  private readonly listeners = new Set<() => void>()
  private readonly watchers = new Set<(events: DigEvent[]) => void>()
  private view: GameView
  private dig: DigState
  private save: GameSave
  private away: AwayReport | null = null
  private timer: ReturnType<typeof setInterval> | null = null
  private lastSaved = 0
  private booting: Promise<void> | null = null

  constructor(options: SessionOptions) {
    this.store = options.store
    this.clocks = options.clocks
    this.reportAfterMs = options.reportAfterMs ?? 60_000
    this.save = newSave(BALANCE, this.clocks.wall())
    this.dig = this.save.dig
    this.idle = createIdleSession({ clocks: this.clocks, awayCapMs: MOST_AWAY_MS, pay: (ms, mode) => this.pay(ms, mode) })
    this.view = this.makeView('loading', false)
    this.store.subscribe(() => this.publish({}))
  }

  subscribe = (listener: () => void) => {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  /** Hears what turns up while the player is watching, as it does. What turned up while they were away is in the report. */
  watch = (watcher: (events: DigEvent[]) => void) => {
    this.watchers.add(watcher)
    return () => {
      this.watchers.delete(watcher)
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
    if (loaded.kind === 'future' || loaded.kind === 'corrupt') {
      this.publish({ status: loaded.kind })
      return
    }
    const fresh = loaded.kind === 'empty'
    this.save = fresh ? newSave(BALANCE, this.clocks.wall()) : loaded.value
    this.dig = this.save.dig
    this.publish({ status: 'ready', fellBack: loaded.kind === 'loaded' && loaded.fellBack })
    this.collectAway(() => this.idle.start(this.save.settledUtcMs))
    this.startTimer()
    if (fresh)
      await this.persist()
  }

  /** The app went to the background: digs up to now, saves, and stops. */
  async pause() {
    if (this.view.status !== 'ready' || !this.idle.running())
      return
    this.idle.pause()
    this.stopTimer()
    await this.persist()
  }

  /** The app is back: digs the time away once, then carries on. */
  async resume() {
    if (this.view.status !== 'ready' || this.idle.running())
      return
    this.collectAway(() => this.idle.resume())
    this.startTimer()
    await this.persist()
  }

  /** One tap on the hole, dug and paid at once. Null while the game is not running. */
  tap(): TapResult | null {
    if (this.view.status !== 'ready' || !this.idle.running())
      return null
    this.idle.tick()
    const result = tap(this.dig, BALANCE)
    this.dig = result.state
    this.publish({})
    this.tell(result.events)
    return result
  }

  /** Buys levels. Time so far is dug at the old rate first. `fromLevel` is the level the player was shown. */
  buyGear(id: GearId, fromLevel: number, amount: Amount): BuyResult {
    this.idle.tick()
    return this.spend(buyGear(this.dig, BALANCE, id, fromLevel, amount))
  }

  hire(id: CrewId, fromLevel: number, amount: Amount): BuyResult {
    this.idle.tick()
    return this.spend(hire(this.dig, BALANCE, id, fromLevel, amount))
  }

  buyKit(id: KitId): BuyResult {
    this.idle.tick()
    return this.spend(buyKit(this.dig, BALANCE, id))
  }

  learn(id: PerkId, fromLevel: number): BuyResult {
    return this.spend(learn(this.dig, BALANCE, id, fromLevel))
  }

  /** Fills the hole in for the know-how the player was shown, and starts one at `site`. */
  fillIn(expected: number, site: number): RefillResult {
    this.idle.tick()
    return this.spend(fillIn(this.dig, BALANCE, expected, site))
  }

  private spend<Result extends { ok: true, state: DigState } | { ok: false }>(result: Result): Result {
    if (result.ok) {
      this.dig = result.state
      this.publish({})
      void this.persist()
    }
    return result
  }

  dismissReport() {
    if (this.save.away)
      this.keep({ away: null })
  }

  /** A message that comes up once has been shown. */
  markTold(id: string) {
    if (!this.save.told.includes(id))
      this.keep({ told: [...this.save.told, id] })
  }

  private keep(patch: Partial<Pick<GameSave, 'away' | 'told'>>) {
    this.save = { ...this.save, ...patch }
    this.publish({})
    void this.persist()
  }

  /** Playtest builds only: puts the game somewhere else. */
  replace(change: (dig: DigState) => DigState) {
    this.idle.tick()
    this.spend({ ok: true, state: change(this.dig) })
  }

  /** Playtest builds only: digs `ms` of extra time as if the player had been away. */
  async advance(ms: number) {
    if (this.view.status !== 'ready')
      return
    this.idle.tick()
    this.collectAway(() => {
      let left = ms
      while (left > 0) {
        const step = Math.min(left, awayRules(this.dig, BALANCE).capMs)
        this.pay(step, 'away')
        left -= step
      }
      return { paidMs: ms }
    }, 0)
    await this.persist()
  }

  /** Deletes the save on this device and starts again. Ask the player first. */
  async reset() {
    this.stopTimer()
    await this.store.reset()
    this.save = newSave(BALANCE, this.clocks.wall())
    this.dig = this.save.dig
    this.publish({ status: 'ready', fellBack: false })
    this.idle.start(this.save.settledUtcMs)
    this.startTimer()
    await this.persist()
  }

  dispose() {
    this.stopTimer()
    this.listeners.clear()
    this.watchers.clear()
  }

  private pay(asked: number, mode: IdlePayMode) {
    const ms = mode === 'away' ? Math.min(asked, awayRules(this.dig, BALANCE).capMs) : asked
    const result = settle(this.dig, BALANCE, ms, mode === 'away' ? 'away' : 'here')
    this.dig = result.state
    if (mode === 'away' && this.away) {
      this.away = addReports(this.away, {
        ms,
        from: this.away.from,
        to: this.dig.course,
        earned: result.earned,
        finds: result.events.flatMap(event => event.kind === 'find' ? [event.find] : []),
        daves: result.events.filter(event => event.kind === 'dave').length,
      })
    }
    this.publish({})
    if (mode !== 'away')
      this.tell(result.events)
  }

  private tell(events: DigEvent[]) {
    if (events.length === 0)
      return
    for (const watcher of this.watchers)
      watcher(events)
  }

  /** Runs a catch-up, and keeps a report of it for the player when it was long enough to be worth one. */
  private collectAway(run: () => { paidMs: number }, threshold = this.reportAfterMs) {
    const { course } = this.dig
    this.away = { ms: 0, from: course, to: course, earned: 0, finds: [], daves: 0 }
    const { paidMs } = run()
    const report = this.away
    this.away = null
    if (paidMs >= threshold && report.ms > 0) {
      this.save = { ...this.save, away: addReports(this.save.away, report) }
      this.publish({})
    }
  }

  private tick = () => {
    this.idle.tick()
    if (this.clocks.steady() - this.lastSaved >= SAVE_EVERY_MS)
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

  /** Saves the hole with the moment dug time has reached, in one record. */
  private async persist() {
    if (this.view.status !== 'ready')
      return
    this.lastSaved = this.clocks.steady()
    this.save = { ...this.save, dig: this.dig, settledUtcMs: this.idle.watermark() }
    await this.store.save(this.save)
  }

  private makeView(status: GameStatus, fellBack: boolean): GameView {
    const save = this.save.dig === this.dig ? this.save : { ...this.save, dig: this.dig }
    return { status, save, saveStatus: this.store.status(), fellBack }
  }

  private publish({ status = this.view.status, fellBack = this.view.fellBack }: Partial<Pick<GameView, 'status' | 'fellBack'>>) {
    this.view = this.makeView(status, fellBack)
    for (const listener of this.listeners)
      listener()
  }
}
