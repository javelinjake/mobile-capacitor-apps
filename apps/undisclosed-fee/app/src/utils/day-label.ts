import { weekday } from '@ld/utils/date/local-time'

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/**
 * A game day ('2026-12-01') as a player reads it: "Tuesday 1 Dec", or "Tue 1 Dec" where room is short. Worked out
 * from the day key alone, so it never depends on the phone's clock or time zone.
 */
export function dayLabel(day: string, style: 'long' | 'short' = 'long'): string {
  const [, month, date] = day.split('-').map(Number)
  const name = DAYS[weekday(day)]!
  return `${style === 'short' ? name.slice(0, 3) : name} ${date} ${MONTHS[month! - 1]}`
}
