import type { Flick } from './types'
import { BAR, THROW, WEIGHT } from '../numbers'

/** Where the bar is, from -1 (soft) through 0 (good weight) to 1 (hard), this long after it set off. */
export function barAt(ms: number): number {
  const lap = ms % BAR.thereAndBackMs / BAR.thereAndBackMs
  return Math.abs(lap * 2 - 1) * 2 - 1
}

/** How far either side of the middle still says “Good weight”: the green part of the bar. */
export const BAR_GOOD = WEIGHT.good / BAR.curve

/** A throw from where the bar was stopped. It scores the same as a flick of the same weight. */
export function flickFromBar(position: number, random: () => number): Flick {
  return {
    speed: THROW.goodSpeed * Math.exp(position * BAR.curve),
    angle: (random() - 0.5) * BAR.angleSpread,
    bend: 0,
  }
}
