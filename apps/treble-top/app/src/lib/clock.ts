import { addDays, weekday } from '@ld/utils/date/local-time'

/**
 * The game's clocks, kept out of components. The game is played with no signal, so the phone's own date decides which
 * run is tonight's, which is what the player expects: a new one at their midnight. The server takes a score for any date
 * that it is somewhere in the world.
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

const HOUR = 3_600_000

/** "6 hours left", until the phone's own midnight. */
export function timeLeft(at: number): string {
  const midnight = new Date(at)
  midnight.setHours(24, 0, 0, 0)
  const hours = Math.floor((midnight.getTime() - at) / HOUR)
  if (hours < 1)
    return 'Less than an hour left'
  return hours === 1 ? '1 hour left' : `${hours} hours left`
}

const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

/** "Thursday 24 December". */
export function dateName(date: string): string {
  const [, month, day] = date.split('-').map(Number) as [number, number, number]
  return `${WEEKDAYS[weekday(date)]} ${day} ${MONTHS[month - 1]}`
}
