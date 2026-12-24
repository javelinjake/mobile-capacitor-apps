import { dayKeyToNumber, dayNumberToKey } from '@ld/utils/date/local-time'
import { weekdayOf } from '@/lib/clock'

/** '2026-12' from '2026-12-24'. */
export function monthOf(day: string): string {
  return day.slice(0, 7)
}

/** The month before or after. */
export function nextMonth(month: string, by: 1 | -1): string {
  const [year, number] = month.split('-').map(Number) as [number, number]
  const months = year * 12 + (number - 1) + by
  return `${Math.floor(months / 12)}-${String(months % 12 + 1).padStart(2, '0')}`
}

export interface MonthPage {
  /** Empty squares before the 1st, so it falls under the right day. Weeks start on Monday. */
  blanks: number
  days: string[]
}

export function monthPage(month: string): MonthPage {
  const first = `${month}-01`
  const start = dayKeyToNumber(first)
  const end = dayKeyToNumber(`${nextMonth(month, 1)}-01`)
  return {
    blanks: weekdayOf(first),
    days: Array.from({ length: end - start }, (_, index) => dayNumberToKey(start + index)),
  }
}
