import { addDays } from '@ld/utils/date/local-time'

const DAYS_IN_WEEK = 7

/** 0 for Monday, 6 for Sunday. A date on its own has no time zone, so this reads it as one. */
export function weekday(date: string): number {
  const sundayFirst = new Date(`${date}T00:00:00Z`).getUTCDay()
  return (sundayFirst + DAYS_IN_WEEK - 1) % DAYS_IN_WEEK
}

/** The seven dates of the week a date is in, Monday first. */
export function weekOf(date: string): string[] {
  const monday = addDays(date, -weekday(date))
  return Array.from({ length: DAYS_IN_WEEK }, (_, index) => addDays(monday, index))
}
