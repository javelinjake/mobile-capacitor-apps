import type { BigDayWords } from './types'
import { madeForADay } from '../../rules/big-day-set-ups'
import { clocksForward } from './clocks-forward'
import { eggHunt } from './egg-hunt'
import { longTable } from './long-table'
import { mendingMorning } from './mending-morning'
import { pancakeRace } from './pancake-race'
import { wakingTheTrees } from './waking-the-trees'

export { CARVED, LIST_WAS, listWords, livingWithIt, villageClocks } from './clocks-forward-game'
export * from './clocks-forward-says'
export { eggWords, hardWords, huntWords, seekerWords, whereWords } from './egg-hunt-game'
export { hidingWords } from './egg-hunt-places'
export { mendingThings, type ThingWords } from './mending-morning-things'
export * from './pancake-race-game'
export type { BigDayEnd, BigDayThingWords, BigDayWords, Says } from './types'
export * from './waking-the-trees-game'

/** What everybody says about each big day, by its id in `rules/big-days.json`. One file a day. */
export const bigDayWords: Record<string, BigDayWords> = {
  // May
  'mending-morning': mendingMorning,
  // June
  'long-table': longTable,
  // July
  // August
  // September
  // October
  // November
  // December
  // January
  'waking-the-trees': wakingTheTrees,
  // February
  'pancake-race': pancakeRace,
  // March
  'clocks-forward': clocksForward,
  // April
  'egg-hunt': eggHunt,
}

/** What is said about something you print for a big day, and which day it is for. Null for anything else. */
export function forADay(item: string): { day: string, carry: string, about: string } | null {
  const day = madeForADay(item)?.day
  return day ? { day, ...bigDayWords[day]!.prints[item]! } : null
}
