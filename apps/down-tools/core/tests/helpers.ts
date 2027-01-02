import type { DigState } from '../src'
import { BALANCE, fillIn, isThrough, knowHowFor, newDig, settle, sitesOpen, tap } from '../src'
import { shop, study } from '../src/robot'

export const MINUTE = 60_000
export const HOUR = 60 * MINUTE

/** A new garden, with whatever a test wants changed. */
export function digWith(changes: Partial<DigState> = {}): DigState {
  return { ...newDig(BALANCE, 7), ...changes }
}

/** Plays on for `ms` at so many taps a second, buying whatever pays for itself soonest. */
export function play(state: DigState, ms: number, tapsPerSecond: number): DigState {
  let owed = 0
  for (let at = 0; at < ms; at += 1000) {
    state = settle(state, BALANCE, 1000).state
    for (owed += tapsPerSecond; owed >= 1; owed--)
      state = tap(state, BALANCE).state
    for (let n = 0; n < 6; n++)
      state = shop(state, BALANCE, tapsPerSecond)
  }
  return state
}

/** Fills the hole in, if there is anything to learn from it, and spends what was learned. */
export function startAgain(state: DigState): DigState {
  const through = isThrough(state, BALANCE)
  const result = fillIn(state, BALANCE, knowHowFor(state, BALANCE), through ? sitesOpen(1).at(-1)! : state.site)
  if (!result.ok)
    throw new Error(result.reason)
  return study(result.state, BALANCE)
}
