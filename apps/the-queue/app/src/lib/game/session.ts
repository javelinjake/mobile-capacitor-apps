import type { IdleClocks, IdlePayMode, IdleSession } from '@ld/game'
import type { SnapshotStore } from '@ld/offline'
import type { Going, Queue, Save, Settings, Step, UpgradeId } from '@ld/the-queue-core'
import type { GameEvent } from './events'
import type { JustNow } from './happenings'
import { createIdleSession } from '@ld/game'
import { AWAY, awayCard, buy, CLOCK, comeBack, goOn, isWaitingToBePaidFor, LAST_PLACE, newSave, nextLine, nextLineAfter, play, reachTheFront, sayNextLast, spread, startAgain, TALK, tap, tellTheClerk, waveOn } from '@ld/the-queue-core'
import { eventsBetween, minutesPlayed } from './events'
import { Happenings, NOTHING_YET } from './happenings'

export type GameStatus = 'loading' | 'ready' | 'future' | 'corrupt'

/** Everything the screens draw from. Replaced, never changed, so React can compare by identity. */
export interface GameView {
  status: GameStatus
  save: Save
  /** What somebody's saying right now. */
  line: string | null
  /** What the picture shows happening. */
  now: JustNow
}

export interface SessionOptions {
  store: SnapshotStore<Save>
  clocks: IdleClocks
  /** A number from 0 up to 1, for who speaks when. The rules themselves are never random. */
  random: () => number
  onEvent?: (event: GameEvent) => void
}

/** The longest step the rules are given at once, in seconds. Only the testing panel's speeds need more than one. */
const LONGEST_STEP = 1

/**
 * The running game on this phone: one save and one clock. Ten times a second it asks the rules in `core` what time has
 * done, once on coming back it asks what time away has, and it writes the save down. Nothing here decides an outcome.
 */
export class GameSession {
  private readonly store: SnapshotStore<Save>
  private readonly clocks: IdleClocks
  private readonly random: () => number
  private readonly onEvent: (event: GameEvent) => void
  private readonly idle: IdleSession
  private readonly listeners = new Set<() => void>()
  private readonly happenings = new Happenings()
  private view: GameView
  private timer: ReturnType<typeof setInterval> | null = null
  private booting: Promise<void> | null = null
  private savedAt = 0
  private tappedAt = -Infinity
  /** Tapped too soon, so it counts as soon as the second's up. Only one ever waits. */
  private tapWaits = false
  /** Milliseconds until somebody speaks, or stops. */
  private talkIn = TALK.first * 1000
  /** The queue is what's on screen. */
  private watched = false
  /** How many things are open over the queue. */
  private covers = 0
  private speed = 1

  constructor({ store, clocks, random, onEvent = () => undefined }: SessionOptions) {
    this.store = store
    this.clocks = clocks
    this.random = random
    this.onEvent = onEvent
    this.view = { status: 'loading', save: newSave(clocks.wall()), line: null, now: NOTHING_YET }
    this.idle = createIdleSession({
      clocks,
      awayCapMs: AWAY.mostSteps * AWAY.stepSeconds * 1000,
      pay: (ms, mode) => this.pay(ms, mode),
    })
  }

  subscribe = (listener: () => void) => {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  getView = () => this.view

  /** Reads the save and starts the clock. Safe to call more than once: later calls wait for the first. */
  boot(): Promise<void> {
    this.booting ??= this.load()
    return this.booting
  }

  private async load() {
    const loaded = await this.store.load()
    if (loaded.kind === 'future' || loaded.kind === 'corrupt') {
      this.show({ status: loaded.kind })
      return
    }
    const save = loaded.kind === 'loaded' ? loaded.value : newSave(this.clocks.wall())
    this.show({ status: 'ready', save })
    this.countAway(() => this.idle.start(save.queue.seen))
    this.startTimer()
  }

  /** The app has gone to the background: counts up to now, writes the save, and stops. */
  async pause() {
    if (this.view.status !== 'ready' || !this.idle.running())
      return
    this.idle.pause()
    this.stopTimer()
    this.tapWaits = false
    await this.write()
  }

  /** The app is back: counts the time away once, then carries on. */
  async resume() {
    if (this.view.status !== 'ready' || this.idle.running())
      return
    this.countAway(() => this.idle.resume())
    this.startTimer()
    await this.write()
  }

  // What the player does.

  /** "Join the back", on the first screen. */
  join() {
    if (this.view.save.step === 'start')
      this.keep({ ...this.view.save, step: 'playing', startedAt: this.clocks.wall() })
  }

  /** "Won't be long now". One a second counts, and one more waits its turn. False if there's one waiting already. */
  tap(): boolean {
    this.idle.tick()
    if (this.sayIt())
      return true
    if (this.tapWaits || this.view.save.step !== 'playing')
      return false
    this.tapWaits = true
    return true
  }

  private sayIt(): boolean {
    const now = this.clocks.steady()
    const before = this.view.save.queue
    const queue = tap(before, (now - this.tappedAt) / 1000, this.going())
    if (queue.people <= before.people || this.view.save.step !== 'playing')
      return false
    this.tapWaits = false
    this.tappedAt = now
    this.show({ now: this.happenings.tapped(before, queue) })
    this.setQueue(queue)
    return true
  }

  buy(id: UpgradeId) {
    this.act(queue => buy(queue, id))
  }

  /** Spreads this place's rumour. */
  spread() {
    this.act(spread)
  }

  /** Puts the card about time away down, and lets the queue go if it was on a doorstep. */
  readAway() {
    const { save } = this.view
    if (!save.away)
      return
    this.keep({ ...save, away: null, queue: waveOn(save.queue, { paid: save.paid }) })
  }

  changeSettings(change: Partial<Settings>) {
    this.keep({ ...this.view.save, settings: { ...this.view.save.settings, ...change } })
  }

  // Buying the rest.

  /** Waiting at the coast for the rest to be bought. */
  isStopped(): boolean {
    return isWaitingToBePaidFor(this.view.save.queue, this.view.save.paid)
  }

  minutesPlayed(): number {
    return minutesPlayed(this.view.save)
  }

  /** You've come this far has opened by itself, and doesn't again. */
  markOffered() {
    if (!this.view.save.offered)
      this.keep({ ...this.view.save, offered: true })
  }

  setPaid() {
    if (!this.view.save.paid)
      this.keep({ ...this.view.save, paid: true })
  }

  // The ending.

  /** On to a step of the ending. Asking twice does nothing. */
  goOn(from: Step, to: Step) {
    this.keep(goOn(this.view.save, from, to))
  }

  sayNextLast() {
    this.keep(sayNextLast(this.view.save))
  }

  setDraft(draft: string) {
    this.keep({ ...this.view.save, draft })
  }

  tellTheClerk() {
    this.keep(tellTheClerk(this.view.save))
  }

  /** How far down the credits they've walked, from 0 to 1. */
  setWalked(walked: number) {
    if (this.view.save.step === 'credits')
      this.keep({ ...this.view.save, walked: Math.max(this.view.save.walked, Math.min(1, walked)) })
  }

  startAgain() {
    this.talkIn = TALK.first * 1000
    this.keep(startAgain(this.view.save, this.idle.watermark()), { line: null })
  }

  // What's on screen.

  /** The queue has come on screen. Returns what to call when it goes. It never meets its own front unwatched. */
  watch(): () => void {
    this.watched = true
    return () => {
      this.watched = false
    }
  }

  /** Something has opened over the queue, so it waits on the doorstep. Returns what to call when it closes. */
  cover(): () => void {
    this.covers += 1
    return () => {
      this.covers -= 1
    }
  }

  // The testing panel. Nothing in a release build calls these.

  /** How many times faster time goes. */
  setSpeed(speed: number) {
    this.speed = speed
  }

  getSpeed() {
    return this.speed
  }

  replace(change: (save: Save) => Save) {
    this.idle.tick()
    this.keep(change(this.view.save))
  }

  /** As if the app had been closed for this long. */
  pretendAway(seconds: number) {
    this.idle.tick()
    this.awayFrom(seconds, Math.min(seconds, AWAY.mostSteps * AWAY.stepSeconds))
    void this.write()
  }

  /** Throws the save away and starts from the very beginning. Ask first. */
  async reset() {
    this.stopTimer()
    await this.store.reset()
    this.show({ status: 'ready', save: newSave(this.clocks.wall()), line: null })
    this.idle.start(this.view.save.queue.seen)
    this.startTimer()
    await this.write()
  }

  dispose() {
    this.stopTimer()
    this.listeners.clear()
  }

  private going(): Going {
    const { queue, away, paid } = this.view.save
    const unwatchedEnding = queue.place === LAST_PLACE - 1 && !this.watched
    return { paid, held: this.covers > 0 || away !== null || unwatchedEnding }
  }

  private act(change: (queue: Queue) => Queue) {
    this.idle.tick()
    const queue = change(this.view.save.queue)
    if (this.view.save.step !== 'playing' || queue === this.view.save.queue)
      return
    this.setQueue(queue)
    void this.write()
  }

  private pay(ms: number, mode: IdlePayMode) {
    if (this.view.save.step !== 'playing' || mode === 'away') {
      this.tapWaits = false
      return
    }
    // The phone went to sleep without telling the app, so this wasn't playing.
    if (ms > CLOCK.asleepAfterMs) {
      this.awayFrom(ms / 1000, ms / 1000)
      return
    }
    let queue = this.view.save.queue
    for (let left = ms / 1000 * this.speed; left > 0; left -= LONGEST_STEP)
      queue = play(queue, Math.min(left, LONGEST_STEP), this.going())
    this.talk(ms)
    const now = this.happenings.played(this.view.save.queue, queue, ms / 1000)
    if (now !== this.view.now)
      this.show({ now })
    this.setQueue(queue)
    if (this.tapWaits)
      this.sayIt()
  }

  private countAway(run: () => { paidMs: number, forfeitMs: number }) {
    const { paidMs, forfeitMs } = run()
    this.awayFrom((paidMs + forfeitMs) / 1000, paidMs / 1000)
  }

  /** `seconds` is how long they were gone, and `counted` how much of it the queue grew for. */
  private awayFrom(seconds: number, counted: number) {
    const { save } = this.view
    if (save.step !== 'playing' || counted <= 0)
      return
    const queue = comeBack(save.queue, counted)
    this.show({ save: { ...save, queue, away: awayCard(save.queue, queue, seconds, save.away) } })
  }

  private talk(ms: number) {
    this.talkIn -= ms
    if (this.talkIn > 0)
      return
    if (this.view.line !== null) {
      this.talkIn = nextLineAfter(this.random()) * 1000
      this.show({ line: null })
      return
    }
    this.talkIn = TALK.shownFor * 1000
    const { save } = this.view
    const { line, said } = nextLine(save.queue.place, save.said, this.random())
    this.show({ line, save: { ...save, said } })
  }

  private setQueue(queue: Queue) {
    const { save } = this.view
    if (queue === save.queue)
      return
    if (queue.place === save.queue.place) {
      this.show({ save: { ...save, queue } })
      return
    }
    // A new place, with its own things to say.
    this.talkIn = TALK.first * 1000
    this.show({ save: reachTheFront({ ...save, queue, said: [] }), line: null })
    void this.write()
  }

  /** Shows a new save and writes it down at once. */
  private keep(save: Save, extra: Partial<GameView> = {}) {
    if (save === this.view.save)
      return
    this.show({ save, ...extra })
    void this.write()
  }

  private show(part: Partial<GameView>) {
    const before = this.view
    this.view = { ...before, ...part }
    for (const listener of this.listeners)
      listener()
    if (before.status === 'ready')
      eventsBetween(before.save, this.view.save, this.clocks.wall()).forEach(this.onEvent)
  }

  private tick = () => {
    this.idle.tick()
    if (this.clocks.steady() - this.savedAt >= CLOCK.saveEveryMs)
      void this.write()
  }

  private startTimer() {
    this.stopTimer()
    this.timer = setInterval(this.tick, CLOCK.tickMs)
  }

  private stopTimer() {
    if (this.timer !== null)
      clearInterval(this.timer)
    this.timer = null
  }

  /** Writes the save, with the moment time has been counted up to, as one record. */
  private async write() {
    if (this.view.status !== 'ready')
      return
    this.savedAt = this.clocks.steady()
    const { save } = this.view
    await this.store.save({ ...save, queue: { ...save.queue, seen: this.idle.watermark() } })
  }
}
