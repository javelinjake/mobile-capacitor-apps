import type { CareerConfig, Plan, Race, RaceId, Rival, Run } from '@ld/skirting-board-gp-core'
import { lapsDone, pushMs, raceById, rivalsFor, runRace, teamPace } from '@ld/skirting-board-gp-core'

export type RacePhase = 'lights' | 'racing' | 'over'

/** What the race panel shows, renewed about ten times a second. */
export interface RaceView {
  phase: RacePhase
  /** Lights lit before the start, 0 to 3. */
  lights: number
  /** The player's lap, from 1. */
  lap: number
  /** Each car's place now, 1 to 4: the player's first, then the rivals. */
  places: number[]
  /** How much of the race each has done, 0 to 1. */
  shares: number[]
  /** How much of the push is used, 0 to 1. */
  push: number
}

export interface RaceRunOptions {
  career: CareerConfig
  race: RaceId
  plan: Plan
  /** The team's level at the start: parts bought during a race count from the next one. */
  level: number
  clock: () => number
  /** Called once, at the flag, with the taps that counted. */
  onFinish: (taps: number) => void
  onLight?: (light: number) => void
}

const LIGHT_MS = 550
export const LIGHTS = 3
const TICK_MS = 100
/** After the player crosses the line, the cars run on for this long before the result. */
const RUN_ON_MS = 1100
/** How quickly the drawn car takes up the ground a tap gains. */
const PUSH_EASE_MS = 250

/**
 * One race as it is watched. The rules already know how every plan ends, so this only plays it back against a clock:
 * the lights, the four cars going round, the player's taps and the flag. Nothing here is saved. Closing the app loses
 * the race and nothing else.
 */
export class RaceRun {
  readonly race: Race
  readonly plan: Plan
  readonly level: number
  readonly rivals: readonly Rival[]
  readonly run: Run
  private readonly listeners = new Set<() => void>()
  private taps = 0
  /** The push as drawn, easing towards what the taps have earned. */
  private eased = { push: 0, at: 0 }
  /** Clock time at which the race time below was right; null while stopped. */
  private since: number | null = null
  /** Race time so far, milliseconds: negative while the lights are on. */
  private base = -LIGHT_MS * (LIGHTS + 1)
  private timer: ReturnType<typeof setInterval> | null = null
  private lit = 0
  private over = false
  private view: RaceView

  constructor(readonly options: RaceRunOptions) {
    const { career, race, plan, level } = options
    this.race = raceById(career, race)
    this.plan = plan
    this.level = level
    this.rivals = rivalsFor(career, this.race)
    this.run = runRace(career, this.race, plan, teamPace(career, this.race, level))
    this.view = this.look()
  }

  subscribe = (listener: () => void) => {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  getView = () => this.view

  /** Starts, or carries on after a pause. */
  resume() {
    if (this.since !== null || this.over)
      return
    this.since = this.options.clock()
    this.timer = setInterval(() => this.tick(), TICK_MS)
  }

  /** Stops the clock: the app is in the background. Past the flag the race is run, so it is settled before the app goes. */
  pause() {
    if (this.since === null)
      return
    if (!this.over && this.finished())
      return this.finish()
    this.base = this.time()
    this.since = null
    this.stop()
  }

  /** One tap. True when it pushed the car: after the lights, before the flag, and up to the most that counts. */
  push(): boolean {
    if (this.time() < 0 || this.over || this.taps >= this.options.career.push.taps || this.finished())
      return false
    this.taps++
    return true
  }

  /** Straight to the result, with the taps so far. */
  skip() {
    this.finish()
  }

  /** Walks away: no result, and nothing lost. Past the flag there is a result already, and it stands. */
  leave() {
    if (!this.over && this.finished())
      return this.finish()
    this.over = true
    this.stop()
  }

  /** How far round each car is, for drawing: the player's first. `now` is on the same clock as `options.clock`. */
  cars(now: number): { laps: number, other: boolean }[] {
    const time = this.time(now)
    const { push, at } = this.eased
    const target = this.pushed()
    const ease = push + (target - push) * (1 - Math.exp(-Math.max(0, now - at) / PUSH_EASE_MS))
    this.eased = { push: ease, at: now }
    const { career } = this.options
    const other = (plan: Plan) => career.options[this.race.room].some(option => option.id === plan.option && option.effect.other)
    return [
      { laps: runOn(this.run, time < 0 ? 0 : time + ease), other: other(this.plan) },
      ...this.rivals.map(rival => ({ laps: runOn(rival.run, time), other: other(rival.plan) })),
    ]
  }

  private time(now = this.options.clock()): number {
    return this.since === null ? this.base : this.base + Math.max(0, now - this.since)
  }

  private pushed(): number {
    return pushMs(this.options.career, this.run, this.taps)
  }

  private finished(): boolean {
    return this.time() + this.pushed() >= this.run.ms
  }

  private tick() {
    const lit = Math.min(LIGHTS, Math.floor(this.time() / LIGHT_MS) + LIGHTS + 1)
    if (this.time() < 0 && lit > this.lit) {
      this.lit = lit
      this.options.onLight?.(lit)
    }
    else if (this.time() >= 0 && this.lit <= LIGHTS) {
      this.lit = LIGHTS + 1
      this.options.onLight?.(this.lit)
    }
    if (this.time() + this.pushed() >= this.run.ms + RUN_ON_MS) {
      this.finish()
      return
    }
    this.publish()
  }

  private finish() {
    if (this.over)
      return
    this.over = true
    this.stop()
    this.publish()
    this.options.onFinish(this.taps)
  }

  private stop() {
    if (this.timer !== null)
      clearInterval(this.timer)
    this.timer = null
  }

  private publish() {
    const next = this.look()
    if (JSON.stringify(next) === JSON.stringify(this.view))
      return
    this.view = next
    for (const listener of this.listeners)
      listener()
  }

  private look(): RaceView {
    const time = this.time()
    const mine = time < 0 ? 0 : time + this.pushed()
    const { laps } = this.race
    // Time still to go settles the order at the flag, where every car has done all its laps.
    const left = [this.run.ms - mine, ...this.rivals.map(rival => rival.run.ms - Math.max(0, time))]
    const done = [lapsDone(this.run, mine), ...this.rivals.map(rival => lapsDone(rival.run, time))]
    const ahead = (a: number, b: number) => done[a] === done[b] ? left[a]! < left[b]! || (left[a] === left[b] && a < b) : done[a]! > done[b]!
    return {
      phase: this.over ? 'over' : time < 0 ? 'lights' : 'racing',
      lights: time < 0 ? Math.max(0, Math.min(LIGHTS, Math.floor(time / LIGHT_MS) + LIGHTS + 1)) : 0,
      lap: Math.min(laps, Math.floor(done[0]!) + 1),
      places: done.map((_, index) => 1 + done.filter((__, other) => other !== index && ahead(other, index)).length),
      shares: done.map(each => Math.round(each / laps * 100) / 100),
      push: this.taps / this.options.career.push.taps,
    }
  }
}

/** Laps done, carrying on past the flag at the car's own average speed. */
function runOn(run: Run, ms: number): number {
  return ms < run.ms ? lapsDone(run, ms) : run.laps + (ms - run.ms) / (run.ms / run.laps)
}
