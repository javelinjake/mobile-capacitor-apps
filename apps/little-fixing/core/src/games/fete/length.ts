import type { Save, Who } from '../../rules/types'
import { bigDayDice } from '../../rules/big-day'
import { yearOf } from '../../rules/calendar'
import { length as numbers } from './numbers.json'

/**
 * Guess the length. Something is on a cushion, with one of the hoopla rings beside it, and you say how long it is. Everybody
 * else has said already, and the nearest has it. All of it is in millimetres.
 */

export type CushionThing = 'key' | 'trowel' | 'candle' | 'spoon' | 'comb' | 'whistle' | 'rock' | 'hammer'

export const SHORTEST = numbers.shortest
export const LONGEST = numbers.longest
export const STEP = numbers.step
/** How far across the ring on the cushion is, which is the only thing there that anybody tells you. */
export const RING = numbers.ring

export interface Guess {
  who: Who
  says: number
}

export interface Cushion {
  thing: CushionThing
  long: number
  guesses: Guess[]
}

const toAStep = (mm: number) => Math.round(mm / STEP) * STEP
const isOnTheSlider = (mm: number) => mm >= SHORTEST && mm <= LONGEST

/** This year’s. It is never the same thing two years running, and nobody else is ever very near. */
export function cushionFor(save: Pick<Save, 'seed' | 'day'>): Cushion {
  // Rolled as if for the first year, so that every year is the next thing in the drawer.
  const first = bigDayDice({ seed: save.seed, day: 1 }, 'fete', 'drawer').int(0, numbers.things.length - 1)
  const { id, from, to } = numbers.things[(first + yearOf(save.day)) % numbers.things.length]!
  const dice = bigDayDice(save, 'fete', 'length')
  const long = toAStep(dice.int(from, to))
  const guesses = dice.shuffle(numbers.offBy).map(([least, most], index): Guess => {
    const off = toAStep(dice.int(least!, most!)) * (dice.int(0, 1) === 0 ? -1 : 1)
    return { who: numbers.guessers[index] as Who, says: isOnTheSlider(long + off) ? long + off : long - off }
  })
  return { thing: id as CushionThing, long, guesses }
}

/** Along the slider by this many steps, and no further than either end. */
export const slid = (mm: number, steps: number): number => Math.max(SHORTEST, Math.min(LONGEST, toAStep(mm) + steps * STEP))

/** Whoever of the others was nearest. */
export function nearestOf({ guesses, long }: Cushion): Guess {
  return guesses.reduce((best, guess) => Math.abs(guess.says - long) < Math.abs(best.says - long) ? guess : best)
}

/** Nobody is nearer. Somebody who says the same as Dev has as good an eye as Dev, and you were asked. */
export const isNearest = (cushion: Cushion, says: number): boolean => Math.abs(says - cushion.long) <= Math.abs(nearestOf(cushion).says - cushion.long)

/** To the nearest quarter of a ring, which is as near as an eye gets, and near enough to win with. */
export const inRings = (mm: number): number => Math.round(mm / RING * 4) / 4

/**
 * Where your eye says it is. Somebody who has measured a lot of things has a very good idea, and the more they have measured
 * the better. Null for somebody who has only measured a few.
 */
export function eyeFor(save: Pick<Save, 'seed' | 'day' | 'measured'>, { long }: Cushion): { from: number, to: number } | null {
  const { from, widest, each, narrowest } = numbers.eye
  const more = save.measured.length - from
  if (more < 0)
    return null
  const wide = Math.max(narrowest, toAStep(widest - more * each))
  // Somewhere in it, and not always in the middle.
  const before = toAStep(bigDayDice(save, 'fete', 'eye').next() * wide)
  const left = Math.max(SHORTEST, Math.min(LONGEST - wide, long - before))
  return { from: left, to: left + wide }
}
