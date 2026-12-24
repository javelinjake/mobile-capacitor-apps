import type { DailyDay, Day } from '@ld/half-time-core'
import { dailyFor, findDay, FIRST_DAILY } from '@ld/half-time-core'
import { isDayKey } from '@ld/utils/date/local-time'
import { dateName, today } from './clock'

/** A daily grid goes by its date, and one of the twelve by its name. */
export const isDaily = (id: string) => isDayKey(id)

/** The daily grid for a date, or nothing for a date before the dailies began. */
export function findDaily(date: string): DailyDay | undefined {
  return isDayKey(date) && date >= FIRST_DAILY ? dailyFor(date) : undefined
}

/** Any day by its id, or nothing if there is no such day. */
export function findAnyDay(id: string): Day | undefined {
  return isDaily(id) ? findDaily(id) : findDay(id)
}

/** What a day is called on its own screens. A daily grid from another day goes by its date. */
export function titleOf(day: Day): string {
  return isDaily(day.id) && day.id !== today() ? dateName(day.id) : day.name
}
