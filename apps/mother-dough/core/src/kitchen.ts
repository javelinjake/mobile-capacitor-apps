import { createRng, hashSeed } from '@ld/utils/random/rng'
import { WARMTH } from './numbers'

/**
 * How warm the kitchen is on a date, as a share of the usual. It is made from the date alone, so it is the same all day,
 * the same on every phone, and needs no weather and nobody's location.
 */
export function warmthOn(day: string): number {
  const { coldest, warmest } = WARMTH
  return coldest + (warmest - coldest) * createRng(hashSeed('kitchen', day)).next()
}

export type KitchenFeel = 'cold' | 'usual' | 'warm'

export function kitchenFeels(warmth: number): KitchenFeel {
  if (warmth < WARMTH.usual - WARMTH.feelsDifferent)
    return 'cold'
  return warmth > WARMTH.usual + WARMTH.feelsDifferent ? 'warm' : 'usual'
}
