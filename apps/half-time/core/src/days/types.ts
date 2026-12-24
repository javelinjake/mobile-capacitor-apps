import type { Targets } from '../grid/score'
import type { GridDay } from '../grid/types'

/** The picture on a day's card. The app draws each one. */
export const PICTURES = ['house', 'telly', 'cup', 'windmill', 'sun', 'pudding', 'snowflake', 'plug', 'crown', 'storm', 'clock', 'firework'] as const
export type Picture = typeof PICTURES[number]

/** What the day says to the player before it starts. Always the same three facts: what, when, and what the wind does. */
export interface DayWords {
  /** Two short lines under the name. */
  line: [string, string]
  /** "Tonight’s forecast". */
  forecast: string
  /** "Your evening", over the report's chart. */
  report: string
  /** What the report calls the day in a sentence: "evening". */
  partOfDay: string
  /** The wind, in a few words: "Eases off by half-time". */
  wind: string
  /** The habit this day breaks. Shown the first time it is opened. */
  lesson: string
}

/** How seconds of play turn into the time on the clock. */
export interface DayClock {
  /** Minutes after midnight when the day opens. */
  opensAt: number
  /** Minutes on the clock for each second of play. */
  minutesASecond: number
  /** The night the clocks go back: at this second, take off this many minutes. */
  goesBack?: { at: number, minutes: number }
}

export interface Day extends GridDay {
  id: string
  name: string
  picture: Picture
  clock: DayClock
  targets: Targets
  words: DayWords
  /** Whether it can be played without the purchase. */
  isFree: boolean
}
