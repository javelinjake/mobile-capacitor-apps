import type { Go } from './types'
import { createRng, hashSeed } from '@ld/utils/random/rng'
import { NUMBERS } from './numbers'

/** What the machine does, from a starting number. The same number is the same go on every phone. */
export function goFor(seed: number): Go {
  const rng = createRng(seed)
  return {
    stopsAfter: rng.int(...NUMBERS.stopsAfter),
    jackUp: NUMBERS.jackUp,
    nutOff: rng.int(...NUMBERS.nutOff),
    tyre: NUMBERS.tyre,
    nutOn: rng.int(...NUMBERS.nutOn),
    jackDown: NUMBERS.jackDown,
  }
}

/** The first practice: the same jobs, with time to see each one. */
export function slowGo(): Go {
  const long = (time: number) => Math.round(time * NUMBERS.slow)
  return {
    stopsAfter: NUMBERS.stopsAfter[0],
    jackUp: long(NUMBERS.jackUp),
    nutOff: long(NUMBERS.nutOff[1]),
    tyre: long(NUMBERS.tyre),
    nutOn: long(NUMBERS.nutOn[1]),
    jackDown: long(NUMBERS.jackDown),
  }
}

/** The time nobody can beat: the machine with no waiting at all. */
export const bestPossible = ({ jackUp, nutOff, tyre, nutOn, jackDown }: Go) => jackUp + nutOff + 2 * tyre + nutOn + jackDown

/**
 * Which way of making a daily stop this build knows. A day remembers the one it was played with. Changing how `dailyGo`
 * or `goFor` works means a new number here, and keeping the old way for the days before.
 */
export const DAILY_VERSION = 1
/** The first day there was a stop. */
export const FIRST_DAILY = '2026-12-24'

/** The stop for a date, made from the date and nothing else, so everybody has the same one with nothing to download. */
export const dailyGo = (date: string): Go => goFor(hashSeed('two-point-two', DAILY_VERSION, date))
