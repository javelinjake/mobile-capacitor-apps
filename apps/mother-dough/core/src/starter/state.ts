import type { Feed, Jar, State } from './types'
import { clamp } from '@ld/utils/number/clamp'
import { warmthOn } from '../kitchen'
import { CLOCKS_AGREE_WITHIN, DAY, DOUBLING, FEED, FEEDS_TO_FORGIVE, HOUR, LEVELS, LONGEST_IN_THE_FRIDGE, SLOW_PACE, TIMES, WARMTH } from '../numbers'

/** From -1 for the least on a slider to 1 for the most. */
const lean = (step: number) => clamp(step / FEED.mostSteps, 0, 1) * 2 - 1

/** How long he takes to double: slower with more flour, quicker with more water or a warmer kitchen. */
export function hoursToDouble({ flour, water }: Feed, warmth: number): number {
  const heat = (warmth - WARMTH.usual) / (WARMTH.warmest - WARMTH.usual)
  const hours = DOUBLING.usual + lean(flour) * DOUBLING.flour - lean(water) * DOUBLING.water - heat * DOUBLING.warmth
  return clamp(hours, DOUBLING.shortest, DOUBLING.longest)
}

export const paceOf = (jar: Pick<Jar, 'slow'>) => jar.slow ? SLOW_PACE : 1

/** When each thing happens to him, if nobody touches him. In the fridge, none of it moves any closer. */
export interface Times { wakesAt: number, doublesAt: number, tooLateForBreadAt: number, sinksAt: number, hungryAt: number, neglectedAt: number }

export function timesOf(jar: Jar, warmth: number): Times {
  const pace = paceOf(jar)
  const after = (time: number) => Math.round(jar.fedAt + time * pace)
  const doubling = hoursToDouble(jar, warmth) * HOUR
  return {
    wakesAt: after(TIMES.sleepy),
    doublesAt: after(doubling),
    tooLateForBreadAt: after(doubling + TIMES.bestForBread),
    sinksAt: after(doubling + TIMES.staysDoubled),
    hungryAt: after(TIMES.hungry),
    neglectedAt: after(TIMES.neglected),
  }
}

/**
 * The time it is for him. In the fridge it stands still, for up to eight weeks. A phone whose clock has been put back to
 * before he was fed is as if he has only just been fed: it can never make him sulk.
 */
export function timeForHim(jar: Jar, now: number): number {
  const time = jar.fridgeSince === undefined ? now : Math.max(jar.fridgeSince, now - LONGEST_IN_THE_FRIDGE)
  return Math.max(time, jar.fedAt)
}

const between = (from: number, to: number, share: number) => from + (to - from) * clamp(share, 0, 1)

/** Slow to start, then quicker, the way it goes. */
const rise = (share: number) => share ** 1.6

/** What he is doing at any moment. Nothing runs in the background: it is worked out from when he was last fed. */
export function stateAt(jar: Jar, now: number, warmth: number): State {
  const time = timeForHim(jar, now)
  const times = timesOf(jar, warmth)

  if (time >= times.neglectedAt)
    return { mood: 'neglected', level: LEVELS.neglected }
  if (jar.feedsOwed > 0)
    return { mood: 'neglected', level: LEVELS.forgiving }
  if (time >= times.hungryAt)
    return { mood: 'hungry', level: LEVELS.hungry }
  if (jar.halfTaken)
    return { mood: 'settled', level: LEVELS.half }
  if (time < times.doublesAt) {
    const level = between(LEVELS.fed, LEVELS.line, rise((time - jar.fedAt) / (times.doublesAt - jar.fedAt)))
    return { mood: time < times.wakesAt ? 'justFed' : 'rising', level }
  }
  if (time < times.sinksAt)
    return { mood: 'doubled', level: LEVELS.doubled }
  return { mood: 'settled', level: between(LEVELS.line, LEVELS.sunk, (time - times.sinksAt) / (TIMES.sinking * paceOf(jar))) }
}

/** How warm the kitchen was when he was fed. It doesn't change under him at midnight. */
export const kitchenOf = (jar: Jar) => warmthOn(jar.fedOn)

export const stateNow = (jar: Jar, now: number): State => stateAt(jar, now, kitchenOf(jar))

/** From 0, just fed, to 1, doubled. For the bar under the jar. */
export function progressNow(jar: Jar, now: number): number {
  const { doublesAt } = timesOf(jar, kitchenOf(jar))
  return clamp((timeForHim(jar, now) - jar.fedAt) / (doublesAt - jar.fedAt), 0, 1)
}

export type FeedProblem = 'inTheFridge' | 'tooSoon'

/**
 * Why he can't be fed, or null. He has an hour to get through what he has just had. If the phone's clock says he was
 * fed in the future it has been put back, so he can be fed, which puts it right.
 */
export function feedProblem(jar: Jar, now: number): FeedProblem | null {
  if (jar.fridgeSince !== undefined)
    return 'inTheFridge'
  return now >= jar.fedAt - CLOCKS_AGREE_WITHIN && now < timesOf(jar, kitchenOf(jar)).wakesAt ? 'tooSoon' : null
}

/** Feeds until he is himself again, counting the next one. 0 when he isn't sulking. */
export function feedsToForgive(jar: Jar, now: number): number {
  return timeForHim(jar, now) >= timesOf(jar, kitchenOf(jar)).neglectedAt ? FEEDS_TO_FORGIVE : jar.feedsOwed
}

/** How many whole days he has been sulking for, when the next feed is the one that ends it. Null at any other time. */
export function daysNeglected(jar: Jar, now: number): number | null {
  const { neglectedAt } = timesOf(jar, kitchenOf(jar))
  const time = timeForHim(jar, now)
  return jar.feedsOwed === 0 && time >= neglectedAt ? Math.floor((time - neglectedAt) / DAY) : null
}
