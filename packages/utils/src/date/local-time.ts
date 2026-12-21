// Local time with no dependence on the device or server time zone. Every answer is worked out from an instant (epoch
// milliseconds) and a clock, so a daily game's day starts at local midnight in winter and in summer alike, on a
// phone in any zone and on the server. `LocalClock` covers fixed rules (the UK and EU); for users anywhere, the
// `zoned*` helpers use the IANA zone through `Intl`.

const MINUTE = 60_000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

/**
 * A local clock: its offset from UTC in standard time and in summer time, and when summer time applies. `eu` is the
 * UK and EU rule: an hour on from 01:00 UTC on the last Sunday in March to 01:00 UTC on the last Sunday in October.
 * `none` keeps the standard offset all year.
 */
export interface LocalClock {
  standardOffsetMinutes: number
  summerOffsetMinutes: number
  summerTime: 'eu' | 'none'
}

/** UK time: GMT in winter, BST (UTC+1) in summer. */
export const UK_CLOCK: LocalClock = { standardOffsetMinutes: 0, summerOffsetMinutes: 60, summerTime: 'eu' }

/** 01:00 UTC on the last Sunday of a month: when EU and UK clocks change. */
function lastSundayAtOne(year: number, month: number): number {
  const lastDay = new Date(Date.UTC(year, month + 1, 0))
  return Date.UTC(year, month, lastDay.getUTCDate() - lastDay.getUTCDay(), 1)
}

/** Whether summer time is in force at an instant. */
export function isSummerTime(at: number, clock: LocalClock): boolean {
  if (clock.summerTime === 'none')
    return false
  const year = new Date(at).getUTCFullYear()
  return at >= lastSundayAtOne(year, 2) && at < lastSundayAtOne(year, 9)
}

/** Minutes the local clock is ahead of UTC at an instant. */
export function offsetAt(at: number, clock: LocalClock): number {
  return isSummerTime(at, clock) ? clock.summerOffsetMinutes : clock.standardOffsetMinutes
}

/** The local calendar day of an instant, numbered from 1 January 1970 (a Thursday). */
export function localDay(at: number, clock: LocalClock): number {
  return Math.floor((at + offsetAt(at, clock) * MINUTE) / DAY)
}

/**
 * The instant a local time happens: `hour`:`minute` on local day `day`. Summer time is judged at that local time, so
 * the hour the clocks go forward or back (01:00 to 02:00 UTC on a Sunday) is the only one that can be off.
 */
export function localInstant(day: number, hour: number, minute: number, clock: LocalClock): number {
  const wall = day * DAY + hour * HOUR + minute * MINUTE
  const guess = wall - clock.standardOffsetMinutes * MINUTE
  return wall - offsetAt(guess, clock) * MINUTE
}

/** Minutes since local midnight at an instant, 0 to 1439. */
export function localMinutes(at: number, clock: LocalClock): number {
  const local = at + offsetAt(at, clock) * MINUTE
  return Math.floor((((local % DAY) + DAY) % DAY) / MINUTE)
}

const pad = (value: number, width = 2) => String(value).padStart(width, '0')

/** 'YYYY-MM-DD' for a day number (days since 1 January 1970). */
export function dayNumberToKey(day: number): string {
  const date = new Date(day * DAY)
  return `${pad(date.getUTCFullYear(), 4)}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`
}

/** The day number (days since 1 January 1970) of a 'YYYY-MM-DD' key. Throws on anything else. */
export function dayKeyToNumber(dayKey: string): number {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dayKey)
  if (!match)
    throw new RangeError(`Not a day key (YYYY-MM-DD): ${dayKey}`)
  const ms = Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
  if (dayNumberToKey(ms / DAY) !== dayKey)
    throw new RangeError(`Not a real date: ${dayKey}`)
  return ms / DAY
}

/** Whether a string is a real 'YYYY-MM-DD' date. */
export function isDayKey(value: unknown): value is string {
  if (typeof value !== 'string')
    return false
  try {
    dayKeyToNumber(value)
    return true
  }
  catch {
    return false
  }
}

/** The local date of an instant, as 'YYYY-MM-DD'. */
export function dayKey(at: number, clock: LocalClock): string {
  return dayNumberToKey(localDay(at, clock))
}

/** The instant a local day starts (local midnight). */
export function dayStart(key: string, clock: LocalClock): number {
  return localInstant(dayKeyToNumber(key), 0, 0, clock)
}

/** The instant a local day ends: the next day's midnight (exclusive). 23 or 25 hours after the start on a clock change. */
export function dayEnd(key: string, clock: LocalClock): number {
  return localInstant(dayKeyToNumber(key) + 1, 0, 0, clock)
}

/** The day `n` days after (or before, for negative `n`) a 'YYYY-MM-DD' day. */
export function addDays(key: string, n: number): string {
  return dayNumberToKey(dayKeyToNumber(key) + n)
}

/** Day of the week of a 'YYYY-MM-DD' day: 0 Monday to 6 Sunday. */
export function weekday(key: string): number {
  // Day 0 (1 January 1970) was a Thursday, which is 3 counting from Monday.
  return (((dayKeyToNumber(key) + 3) % 7) + 7) % 7
}

/** The week an instant falls in, named by its Monday ('YYYY-MM-DD'). Weeks run Monday 00:00 to Sunday 24:00 local. */
export function weekKey(at: number, clock: LocalClock): string {
  const key = dayKey(at, clock)
  return addDays(key, -weekday(key))
}

// IANA time zones, for users anywhere. `Intl` knows each zone's rules; an unknown zone falls back to UTC.

const formatters = new Map<string, Intl.DateTimeFormat>()

function formatterFor(timeZone: string): Intl.DateTimeFormat {
  let formatter = formatters.get(timeZone)
  if (!formatter) {
    const zone = isValidTimeZone(timeZone) ? timeZone : 'UTC'
    formatter = new Intl.DateTimeFormat('en-GB', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
    formatters.set(timeZone, formatter)
  }
  return formatter
}

/** Whether `Intl` knows this IANA time zone (e.g. 'Europe/London', 'America/New_York'). */
export function isValidTimeZone(timeZone: unknown): timeZone is string {
  if (typeof timeZone !== 'string' || timeZone.length === 0 || timeZone.length > 100)
    return false
  try {
    return Intl.DateTimeFormat('en-GB', { timeZone }).resolvedOptions().timeZone.length > 0
  }
  catch {
    return false
  }
}

function zonedParts(at: number, timeZone: string) {
  const parts: Record<string, string> = {}
  for (const part of formatterFor(timeZone).formatToParts(new Date(at)))
    parts[part.type] = part.value
  return { year: Number(parts.year), month: Number(parts.month), day: Number(parts.day), hour: Number(parts.hour) % 24, minute: Number(parts.minute) }
}

/** Minutes since local midnight at an instant in an IANA time zone (UTC when the zone is unknown). */
export function zonedMinutes(at: number, timeZone: string): number {
  const { hour, minute } = zonedParts(at, timeZone)
  return hour * 60 + minute
}

/** The local date of an instant in an IANA time zone, as 'YYYY-MM-DD' (UTC when the zone is unknown). */
export function zonedDayKey(at: number, timeZone: string): string {
  const { year, month, day } = zonedParts(at, timeZone)
  return `${pad(year, 4)}-${pad(month)}-${pad(day)}`
}
