import type { BigDayWords } from './types'
import { madeForADay } from '../../rules/big-day-set-ups'
import { bonfireNight } from './bonfire-night'
import { christmasDinner } from './christmas-dinner'
import { clocksForward } from './clocks-forward'
import { eggHunt } from './egg-hunt'
import { fete } from './fete'
import { lanternWalk } from './lantern-walk'
import { longTable } from './long-table'
import { longestNight } from './longest-night'
import { marrowShow } from './marrow-show'
import { mendingMorning } from './mending-morning'
import { pancakeRace } from './pancake-race'
import { regatta } from './regatta'
import { wakingTheTrees } from './waking-the-trees'

export { asItGoes } from './bonfire-night-show'
export { thanks as bonfireThanks, theirs as bonfireTheirs, capital, fireworks, wishWords } from './bonfire-night-wishes'
export { type Joke, jokes, novelties } from './christmas-dinner-jokes'
export { CARVED, LIST_WAS, listWords, livingWithIt, villageClocks } from './clocks-forward-game'
export * from './clocks-forward-says'
export { eggWords, hardWords, huntWords, seekerWords, whereWords } from './egg-hunt-game'
export { hidingWords } from './egg-hunt-places'
export { bearWords, cushionWords, waves as feteWaves, hooplaWords } from './fete-stalls'
export * from './marrow-table'
export { mendingRemarks } from './mending-morning-remarks'
export { mendingThings, type ThingWords } from './mending-morning-things'
export * from './pancake-race-game'
export { chipsWords, offWords, type Racer as RegattaRacer, regattaWords, slipWords } from './regatta-race'
export type { BigDayEnd, BigDayThingWords, BigDayWords, Says } from './types'
export * from './waking-the-trees-game'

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
  'lantern-walk': lanternWalk,
  // November
  'bonfire-night': bonfireNight,
  // December
  'longest-night': longestNight,
  'christmas-dinner': christmasDinner,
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
