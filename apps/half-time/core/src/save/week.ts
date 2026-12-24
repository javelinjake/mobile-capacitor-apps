import { addDays, weekday } from '@ld/utils/date/local-time'

const DAYS_IN_WEEK = 7

/** The seven dates of the week a date is in, Monday first. */
export function weekOf(date: string): string[] {
  const monday = addDays(date, -weekday(date))
  return Array.from({ length: DAYS_IN_WEEK }, (_, index) => addDays(monday, index))
}
