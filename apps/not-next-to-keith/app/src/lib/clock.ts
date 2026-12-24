/**
 * The game's clocks, kept out of components. There is no server, so the phone's own date decides which wedding is
 * today's, which is what the player expects: a new one at their midnight.
 */
import { addDays, dayKeyToNumber } from '@ld/utils/date/local-time'

const HOUR = 60 * 60 * 1000
const MINUTE = 60 * 1000

/** Days the playtest tools have skipped ahead. Always 0 for players. */
let daysAhead = 0

export function skipDays(days: number) {
  daysAhead += days
}

export function phoneNow(): number {
  return Date.now()
}

/** Counts up steadily, whatever happens to the phone's date. For timing. */
export function steadyNow(): number {
  return performance.now()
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
  return dayAt(phoneNow())
}

/** A time on a day by the phone's clock, in epoch milliseconds. */
export function momentOn(day: string, minutesAfterMidnight: number): number {
  const [year, month, date] = addDays(day, -daysAhead).split('-').map(Number) as [number, number, number]
  return new Date(year, month - 1, date, 0, minutesAfterMidnight).getTime()
}

function plural(count: number, one: string): string {
  return `${count} ${one}${count === 1 ? '' : 's'}`
}

/** "8 hours 26 minutes" until midnight, or "less than a minute". */
export function untilMidnight(at: number): string {
  const left = momentOn(addDays(dayAt(at), 1), 0) - at
  const hours = Math.floor(left / HOUR)
  const minutes = Math.floor((left % HOUR) / MINUTE)
  if (hours === 0 && minutes === 0)
    return 'less than a minute'
  return [hours > 0 ? plural(hours, 'hour') : '', minutes > 0 ? plural(minutes, 'minute') : ''].filter(Boolean).join(' ')
}

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

/** 0 is Monday. */
export function weekdayOf(day: string): number {
  return (dayKeyToNumber(day) + 3) % 7
}

/** "Thursday". */
export function weekdayName(day: string): string {
  return DAYS[weekdayOf(day)]!
}

/** "24 December". */
export function dateName(day: string): string {
  const [, month, date] = day.split('-').map(Number) as [number, number, number]
  return `${date} ${MONTHS[month - 1]}`
}

/** "December 2026", from a month like '2026-12'. */
export function monthName(month: string): string {
  const [year, number] = month.split('-').map(Number) as [number, number]
  return `${MONTHS[number - 1]} ${year}`
}

/** "8 in the morning", "half past 7 in the evening", from minutes after midnight. */
export function timeInWords(minutes: number): string {
  const hour = Math.floor(minutes / 60)
  const past = minutes % 60
  const onClock = hour % 12 === 0 ? 12 : hour % 12
  const partOfDay = hour < 12 ? 'in the morning' : hour < 18 ? 'in the afternoon' : 'in the evening'
  return `${past === 30 ? 'half past ' : ''}${onClock} ${partOfDay}`
}
