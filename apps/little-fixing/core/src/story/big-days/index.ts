import type { BigDayWords } from './types'
import { madeForADay } from '../../rules/big-day-set-ups'
import { bonfireNight } from './bonfire-night'
import { christmasDinner } from './christmas-dinner'
import { lanternWalk } from './lantern-walk'
import { longTable } from './long-table'
import { longestNight } from './longest-night'
import { mendingMorning } from './mending-morning'

export { asItGoes } from './bonfire-night-show'
export { thanks as bonfireThanks, theirs as bonfireTheirs, capital, fireworks, wishWords } from './bonfire-night-wishes'
export { type Joke, jokes, novelties } from './christmas-dinner-jokes'
export { mendingRemarks } from './mending-morning-remarks'
export { mendingThings, type ThingWords } from './mending-morning-things'
export type { BigDayEnd, BigDayThingWords, BigDayWords, Says } from './types'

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
  'lantern-walk': lanternWalk,
  // November
  'bonfire-night': bonfireNight,
  // December
  'longest-night': longestNight,
  'christmas-dinner': christmasDinner,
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
