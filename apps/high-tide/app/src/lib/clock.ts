import { addDays, weekday } from '@ld/utils/date/local-time'

/**
 * The game's clocks, kept out of components. There is no server, so the phone's own date decides which beach is today's,
 * which is what the player expects: a new one at their midnight.
 */

/** Days the playtest tools have skipped ahead. Always 0 for players. */
let daysAhead = 0

export function skipDays(days: number) {
  daysAhead += days
}

const twoDigits = (value: number) => String(value).padStart(2, '0')

/** The phone's own date at a moment, as 'YYYY-MM-DD'. */
export function dayAt(at: number): string {
  const date = new Date(at)
  const day = `${date.getFullYear()}-${twoDigits(date.getMonth() + 1)}-${twoDigits(date.getDate())}`
  return addDays(day, daysAhead)
}

export const phoneNow = () => Date.now()
export const today = () => dayAt(phoneNow())

/** The moment a day's clock says this many minutes past midnight, on this phone. */
export function momentOn(day: string, minutes: number): number {
  const [year, month, date] = addDays(day, -daysAhead).split('-').map(Number) as [number, number, number]
  return new Date(year, month - 1, date, 0, minutes).getTime()
}

/** Whole hours until the phone's midnight, and never less than one. */
export function hoursLeft(at: number): number {
  const midnight = new Date(at)
  midnight.setHours(24, 0, 0, 0)
  return Math.max(1, Math.floor((midnight.getTime() - at) / 3_600_000))
}

const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

/** "24 December". */
export function dateName(date: string): string {
  const [, month, day] = date.split('-').map(Number) as [number, number, number]
  return `${day} ${MONTHS[month - 1]}`
}

/** "Thursday 24 December". */
export const longDateName = (date: string) => `${WEEKDAYS[weekday(date)]} ${dateName(date)}`
