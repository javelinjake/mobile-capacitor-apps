import { addDays, weekday } from '@ld/utils/date/local-time'

/**
 * The game's clocks, kept out of components. There is no server, so the phone's own date decides which stop is today's,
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

/** When this run of the app began, for leaving adverts alone at the start of one. */
export const openedAt = phoneNow()

/** Milliseconds since the page opened, with parts of one: the same clock as a frame's and a touch's. It cannot be put back. */
export const frameNow = () => performance.now()

/** A touch further than this from now was stamped by some other clock. */
const BELIEVABLE = 1000

/**
 * When a finger did something, by the touch's own timestamp. The screen may not have noticed until the next frame, up to
 * 16 thousandths later, and on a slow phone much later than that. A stamp that makes no sense is swapped for now.
 */
export function touchTime(event: Pick<Event, 'timeStamp'>, now = frameNow()): number {
  return event.timeStamp <= now && now - event.timeStamp < BELIEVABLE ? event.timeStamp : now
}

const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

/** "24 December". */
export function dateName(date: string): string {
  const [, month, day] = date.split('-').map(Number) as [number, number, number]
  return `${day} ${MONTHS[month - 1]}`
}

export const weekdayName = (date: string) => WEEKDAYS[weekday(date)]!
/** "Thursday 24 December". */
export const longDateName = (date: string) => `${weekdayName(date)} ${dateName(date)}`

/** "Thursday’s stop" for this week, and the date for one further back. */
export const stopName = (date: string, now: string) => date > addDays(now, -7) ? `${weekdayName(date)}’s stop` : `The ${dateName(date)} stop`
