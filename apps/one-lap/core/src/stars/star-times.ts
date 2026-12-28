import type { Pace, QuickLaps } from '../types'
import { STEPS_A_SECOND } from '../car/numbers'

/**
 * How many times the quick robot's lap each star allows, one star first. A car nobody steers takes at least 1.53 times,
 * so every star needs driving. Changing these changes how many stars everybody already has.
 */
export const STAR_TIMES = [1.5, 1.25, 1.05] as const
export const MOST_STARS = STAR_TIMES.length

/** The slowest lap, in steps, that earns one star, two and three. */
export type StarTimes = readonly [one: number, two: number, three: number]

const TENTH = STEPS_A_SECOND / 10

/** Rounded to a tenth of a second, so the time on the screen is the time to beat and not nearly it. */
export const starTimes = (quick: number): StarTimes => STAR_TIMES.map(times => Math.round(quick * times / TENTH) * TENTH) as unknown as StarTimes

export const starTimesOf = (quick: QuickLaps): Record<Pace, StarTimes> => ({ normal: starTimes(quick.normal.steps), slower: starTimes(quick.slower.steps) })

/** How many stars a lap is worth. */
export const starsFor = (steps: number, times: StarTimes) => times.filter(time => steps <= time).length

/** The next time to beat for somebody whose best is this, or null once they have all three. */
export function nextStar(best: number | null, times: StarTimes): { stars: number, steps: number } | null {
  const held = best === null ? 0 : starsFor(best, times)
  return held === MOST_STARS ? null : { stars: held + 1, steps: times[held]! }
}
