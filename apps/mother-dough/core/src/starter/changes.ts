import type { Feed, Jar } from './types'
import { addDays } from '@ld/utils/date/local-time'
import { clamp } from '@ld/utils/number/clamp'
import { FEED, LONGEST_IN_THE_FRIDGE, SLOW_PACE } from '../numbers'
import { feedProblem, feedsToForgive, stateNow, timeForHim } from './state'

const step = (value: number) => clamp(Math.round(value), 0, FEED.mostSteps)

export const isExtraWater = (water: number) => water >= FEED.extraWater

/** Days running with extra water. Slowed down, he only needs feeding every other day, so a day's gap is allowed. */
function wetDaysAfter(jar: Jar, water: number, day: string): number {
  if (!isExtraWater(water))
    return 0
  if (jar.wetDays === 0 || day < jar.fedOn)
    return 1
  if (day === jar.fedOn)
    return jar.wetDays
  return day <= addDays(jar.fedOn, jar.slow ? 2 : 1) ? jar.wetDays + 1 : 1
}

/** Feeds him, if he can be fed. `day` is the date it is there. */
export function feed<T extends Jar>(jar: T, { flour, water }: Feed, now: number, day: string): T {
  if (feedProblem(jar, now))
    return jar
  return {
    ...jar,
    flour: step(flour),
    water: step(water),
    fedAt: now,
    fedOn: day,
    feedsOwed: Math.max(0, feedsToForgive(jar, now) - 1),
    halfTaken: false,
    wetDays: wetDaysAfter(jar, step(water), day),
  }
}

/** Takes half of him to bake with or give away. Only while he is doubled, and only once each time. */
export function takeHalf<T extends Jar>(jar: T, now: number): T {
  return stateNow(jar, now).mood === 'doubled' ? { ...jar, halfTaken: true } : jar
}

export function putInFridge<T extends Jar>(jar: T, now: number): T {
  return jar.fridgeSince === undefined ? { ...jar, fridgeSince: Math.max(now, jar.fedAt) } : jar
}

/** Takes him out. The time he spent asleep is as if it never passed, up to eight weeks of it. */
export function takeOutOfFridge<T extends Jar>(jar: T, now: number): T {
  if (jar.fridgeSince === undefined)
    return jar
  const { fridgeSince, ...awake } = jar
  const asleep = clamp(now - fridgeSince, 0, LONGEST_IN_THE_FRIDGE)
  return { ...awake, fedAt: jar.fedAt + asleep } as T
}

/** Doubles all the times, or puts them back. He stays exactly as risen as he was. */
export function setSlow<T extends Jar>(jar: T, slow: boolean, now: number): T {
  if (slow === jar.slow)
    return jar
  const time = timeForHim(jar, now)
  const passed = time - jar.fedAt
  return { ...jar, slow, fedAt: Math.round(time - (slow ? passed * SLOW_PACE : passed / SLOW_PACE)) }
}

/** A new piece: half of somebody's, just fed the usual amounts. */
export function newJar(now: number, day: string): Jar {
  return { flour: FEED.flour, water: FEED.water, fedAt: now, fedOn: day, slow: false, feedsOwed: 0, halfTaken: false, wetDays: 0 }
}
