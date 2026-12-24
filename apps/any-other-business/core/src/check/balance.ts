import type { Choice, Meter, Motion } from '../types'
import { CONFIG } from '../config'
import { WELCOME } from '../rules/term'
import { METERS } from '../types'

export interface Balance {
  /** Every change to a meter across the deck added up, as a share of all of them. 0 is even. */
  lean: Record<Meter, number>
  /** The share of motions where a meter moves the same way whichever side is chosen. */
  noCleanAnswer: number
  /** The share of changes that get the big dot. */
  bigChanges: number
}

function changes(choices: Choice[], meter: Meter): number[] {
  return choices.map(choice => choice.moves[meter] ?? 0).filter(change => change !== 0)
}

function sum(numbers: number[]): number {
  return numbers.reduce((total, number) => total + number, 0)
}

function leanOfMeter(choices: Choice[], meter: Meter): number {
  const all = changes(choices, meter)
  return sum(all) / sum(all.map(Math.abs))
}

function hasNoCleanAnswer(motion: Motion): boolean {
  return METERS.some(meter => (motion.yes.moves[meter] ?? 0) * (motion.no.moves[meter] ?? 0) > 0)
}

/** The numbers from “Rules for anyone writing motions”, so a new batch can be checked before it is played. */
export function balanceOf(deck: Motion[]): Balance {
  const motions = deck.filter(motion => motion.id !== WELCOME)
  const choices = motions.flatMap(motion => [motion.yes, motion.no])
  const all = METERS.flatMap(meter => changes(choices, meter))
  return {
    lean: Object.fromEntries(METERS.map(meter => [meter, leanOfMeter(choices, meter)])) as Record<Meter, number>,
    noCleanAnswer: motions.filter(hasNoCleanAnswer).length / motions.length,
    bigChanges: all.filter(change => Math.abs(change) >= CONFIG.bigDot).length / all.length,
  }
}
