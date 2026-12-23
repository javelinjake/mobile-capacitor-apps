/** Dates as every screen writes them, on this phone's calendar. */
const medium = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium' })
const short = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' })
const time = new Intl.DateTimeFormat('en-GB', { timeStyle: 'short' })

/** "12 Dec 2026" */
export const dateLabel = (at: number) => medium.format(at)
/** "12 Dec" */
export const dayLabel = (at: number) => short.format(at)
/** "18:05" */
export const timeLabel = (at: number) => time.format(at)

const two = (n: number) => String(n).padStart(2, '0')
/** "2026-12-23", for a spreadsheet or a file name. */
export function isoDay(at: number) {
  const day = new Date(at)
  return `${day.getFullYear()}-${two(day.getMonth() + 1)}-${two(day.getDate())}`
}
