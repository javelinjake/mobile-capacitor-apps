import type { BigDayWords } from './types'
import { madeForADay } from '../../rules/big-day-set-ups'
import { fete } from './fete'
import { longTable } from './long-table'
import { marrowShow } from './marrow-show'
import { mendingMorning } from './mending-morning'
import { regatta } from './regatta'

export { bearWords, cushionWords, waves as feteWaves, hooplaWords } from './fete-stalls'
export * from './marrow-table'
export { mendingThings, type ThingWords } from './mending-morning-things'
export { chipsWords, offWords, type Racer as RegattaRacer, regattaWords, slipWords } from './regatta-race'
export type { BigDayEnd, BigDayThingWords, BigDayWords, Says } from './types'

/** What everybody says about each big day, by its id in `rules/big-days.json`. One file a day. */
export const bigDayWords: Record<string, BigDayWords> = {
  // May
  'mending-morning': mendingMorning,
  // June
  'long-table': longTable,
  // July
  'fete': fete,
  // August
  'regatta': regatta,
  // September
  'marrow-show': marrowShow,
  // October
  // November
  // December
  // January
  // February
  // March
  // April
}

/** What is said about something you print for a big day, and which day it is for. Null for anything else. */
export function forADay(item: string): { day: string, carry: string, about: string } | null {
  const day = madeForADay(item)?.day
  return day ? { day, ...bigDayWords[day]!.prints[item]! } : null
}
