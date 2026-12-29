import { lastSunday, nextSunday } from '@ld/flea-market-core'
import { useNow } from '@ld/react-utils'
import { addDays, dayKeyToNumber } from '@ld/utils/date/local-time'

/**
 * The game's clocks, kept out of components. A market day has nothing to do with a real one, so only the Sunday fair asks
 * what day it is. It is played with no signal, so it goes by the phone's own date, and the server takes a go for any
 * Sunday that it still is somewhere in the world.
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

/** Days from now to the next Sunday after today. For the playtest tools. */
export const untilSunday = () => dayKeyToNumber(nextSunday(today())) - dayKeyToNumber(today())

const HOUR = 3_600_000

/** “6 hours left”, until the phone’s own midnight. */
export function timeLeft(at: number): string {
  const midnight = new Date(at)
  midnight.setHours(24, 0, 0, 0)
  const hours = Math.floor((midnight.getTime() - at) / HOUR)
  if (hours < 1)
    return 'Less than an hour left'
  return hours === 1 ? '1 hour left' : `${hours} hours left`
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

/** “27 December”. */
export function dateName(date: string): string {
  const [, month, day] = date.split('-').map(Number) as [number, number, number]
  return `${day} ${MONTHS[month - 1]}`
}

export interface Sundays {
  /** Today if it is a Sunday, or the last one. Its tables are the ones to look at. */
  latest: string
  isOn: boolean
  /** The day after. A go that was still under way at midnight can be finished, and the server still takes it. */
  isDayAfter: boolean
  next: string
  left: string
}

/** The Sunday fair by the phone’s clock. It moves on by itself if a screen is left open past midnight. */
export function useSundays(): Sundays {
  const now = useNow(60_000)
  const date = dayAt(now)
  const latest = lastSunday(date)
  return { latest, isOn: latest === date, isDayAfter: addDays(latest, 1) === date, next: nextSunday(date), left: timeLeft(now) }
}
