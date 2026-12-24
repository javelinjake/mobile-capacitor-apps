import { addDays, weekday } from '@ld/utils/date/local-time'

/**
 * The game's clocks, kept out of components. There is no server, so the phone's own date decides which grid is today's,
 * which is what the player expects: a new one at their midnight.
 */

/** Days the playtest tools have skipped ahead. Always 0 for players. */
let daysAhead = 0

export function skipDays(days: number) {
  daysAhead += days
}

function twoDigits(value: number): string {
  return String(value).padStart(2, '0')
}

/** The phone's own date at a moment, as 'YYYY-MM-DD'. */
export function dayAt(at: number): string {
  const date = new Date(at)
  const day = `${date.getFullYear()}-${twoDigits(date.getMonth() + 1)}-${twoDigits(date.getDate())}`
  return addDays(day, daysAhead)
}

export function today(): string {
  return dayAt(Date.now())
}

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

/** "Thu". */
export function weekdayName(date: string): string {
  return WEEKDAYS[weekday(date)]!
}

/** "24 December". */
export function dateName(date: string): string {
  const [, month, day] = date.split('-').map(Number) as [number, number, number]
  return `${day} ${MONTHS[month - 1]}`
}
