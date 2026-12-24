import type { Beach } from '../tide/types'

/** Half the castle, for two stars. Percent. */
export const HALF = 50

/** What the castle must have left for each of its four towers to stand, the first to fall first. */
export const TOWERS_FALL = [80, 60, 40, 20] as const
/** And for the keep in the middle. Below this it is a flat lump with a flag leaning over. */
export const KEEP_FALLS = 12

export function towersStanding(left: number): boolean[] {
  return TOWERS_FALL.map(needs => left > needs)
}

/** Whole percent, for people. A castle with anything left never says 0, and a wet one never says 100. */
export function percentLeft(left: number): number {
  if (left <= 0)
    return 0
  return left >= 100 ? 100 : Math.min(99, Math.max(1, Math.round(left)))
}

export type Stars = 0 | 1 | 2 | 3

/** One for any castle left, two for half of it, three for half of it in the beach's best number of scoops or fewer. */
export function starsFor(beach: Pick<Beach, 'best'>, left: number, scoops: number): Stars {
  if (left <= 0)
    return 0
  if (left < HALF)
    return 1
  return scoops <= beach.best ? 3 : 2
}
