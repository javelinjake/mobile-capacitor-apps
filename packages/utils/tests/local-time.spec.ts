import { describe, expect, it } from 'vitest'
import { addDays, dayEnd, dayKey, dayKeyToNumber, dayStart, isDayKey, isSummerTime, isValidTimeZone, localInstant, localMinutes, offsetAt, UK_CLOCK, weekday, weekKey, zonedDayKey, zonedMinutes } from '../src/date/local-time'

const HOUR = 3_600_000
const utc = (iso: string) => Date.parse(`${iso}Z`)

describe('the UK clock', () => {
  // 2026: clocks go forward 01:00 UTC on Sunday 29 March, back 01:00 UTC on Sunday 25 October.
  it('changes at 01:00 UTC on the last Sunday of March and October', () => {
    expect(isSummerTime(utc('2026-03-29T00:59:59'), UK_CLOCK)).toBe(false)
    expect(isSummerTime(utc('2026-03-29T01:00:00'), UK_CLOCK)).toBe(true)
    expect(isSummerTime(utc('2026-10-25T00:59:59'), UK_CLOCK)).toBe(true)
    expect(isSummerTime(utc('2026-10-25T01:00:00'), UK_CLOCK)).toBe(false)
    expect(offsetAt(utc('2026-07-01T12:00:00'), UK_CLOCK)).toBe(60)
    expect(offsetAt(utc('2026-12-01T12:00:00'), UK_CLOCK)).toBe(0)
  })

  it('keeps no summer time on a clock without it', () => {
    expect(offsetAt(utc('2026-07-01T12:00:00'), { standardOffsetMinutes: 330, summerOffsetMinutes: 330, summerTime: 'none' })).toBe(330)
  })

  it('names the local day, which starts at local midnight in summer and winter', () => {
    expect(dayKey(utc('2026-07-01T22:59:00'), UK_CLOCK)).toBe('2026-07-01')
    expect(dayKey(utc('2026-07-01T23:00:00'), UK_CLOCK)).toBe('2026-07-02')
    expect(dayKey(utc('2026-12-01T23:59:00'), UK_CLOCK)).toBe('2026-12-01')
    expect(dayKey(utc('2026-12-02T00:00:00'), UK_CLOCK)).toBe('2026-12-02')
    expect(dayStart('2026-07-02', UK_CLOCK)).toBe(utc('2026-07-01T23:00:00'))
    expect(dayStart('2026-12-02', UK_CLOCK)).toBe(utc('2026-12-02T00:00:00'))
  })

  it('has a 23-hour day in spring and a 25-hour day in autumn', () => {
    expect(dayEnd('2026-03-29', UK_CLOCK) - dayStart('2026-03-29', UK_CLOCK)).toBe(23 * HOUR)
    expect(dayEnd('2026-10-25', UK_CLOCK) - dayStart('2026-10-25', UK_CLOCK)).toBe(25 * HOUR)
    expect(dayEnd('2026-06-10', UK_CLOCK) - dayStart('2026-06-10', UK_CLOCK)).toBe(24 * HOUR)
    expect(dayEnd('2026-03-28', UK_CLOCK)).toBe(dayStart('2026-03-29', UK_CLOCK))
  })

  it('reads the local time of day across both changes', () => {
    expect(localMinutes(utc('2026-03-29T00:30:00'), UK_CLOCK)).toBe(30)
    expect(localMinutes(utc('2026-03-29T01:30:00'), UK_CLOCK)).toBe(2 * 60 + 30)
    expect(localMinutes(utc('2026-10-25T00:30:00'), UK_CLOCK)).toBe(60 + 30)
    expect(localMinutes(utc('2026-10-25T01:30:00'), UK_CLOCK)).toBe(60 + 30)
    expect(localMinutes(utc('2026-07-01T19:00:00'), UK_CLOCK)).toBe(20 * 60)
  })

  it('turns a local kick-off into the same wall time in summer and winter', () => {
    const summer = localInstant(dayKeyToNumber('2026-07-01'), 20, 0, UK_CLOCK)
    const winter = localInstant(dayKeyToNumber('2026-12-01'), 20, 0, UK_CLOCK)
    expect(summer).toBe(utc('2026-07-01T19:00:00'))
    expect(winter).toBe(utc('2026-12-01T20:00:00'))
  })

  it('runs weeks Monday to Sunday, named by the Monday', () => {
    expect(weekday('2026-11-30')).toBe(0) // Monday
    expect(weekday('2026-12-06')).toBe(6) // Sunday
    expect(weekKey(utc('2026-12-06T23:59:00'), UK_CLOCK)).toBe('2026-11-30')
    expect(weekKey(utc('2026-12-07T00:00:00'), UK_CLOCK)).toBe('2026-12-07')
    // Sunday 23:30 BST is Sunday 22:30 UTC: still that week.
    expect(weekKey(utc('2026-07-05T22:30:00'), UK_CLOCK)).toBe('2026-06-29')
    expect(weekKey(utc('2026-07-05T23:30:00'), UK_CLOCK)).toBe('2026-07-06')
  })

  it('adds days across months, years and leap days', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29')
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28')
    expect(isDayKey('2026-02-30')).toBe(false)
    expect(isDayKey('2026-2-3')).toBe(false)
    expect(isDayKey('2026-02-28')).toBe(true)
    expect(() => dayStart('nope', UK_CLOCK)).toThrow()
  })
})

describe('iANA time zones', () => {
  it('matches the UK clock for Europe/London', () => {
    for (const iso of ['2026-03-29T00:30:00', '2026-03-29T01:30:00', '2026-10-25T00:30:00', '2026-10-25T01:30:00', '2026-07-01T23:15:00']) {
      expect(zonedMinutes(utc(iso), 'Europe/London'), iso).toBe(localMinutes(utc(iso), UK_CLOCK))
      expect(zonedDayKey(utc(iso), 'Europe/London'), iso).toBe(dayKey(utc(iso), UK_CLOCK))
    }
  })

  it('works anywhere', () => {
    expect(zonedMinutes(utc('2026-07-01T12:00:00'), 'America/New_York')).toBe(8 * 60)
    expect(zonedDayKey(utc('2026-07-01T02:00:00'), 'America/New_York')).toBe('2026-06-30')
    expect(zonedMinutes(utc('2026-07-01T12:00:00'), 'Asia/Kolkata')).toBe(17 * 60 + 30)
    expect(zonedDayKey(utc('2026-12-31T20:00:00'), 'Pacific/Auckland')).toBe('2027-01-01')
  })

  it('falls back to UTC for a zone Intl does not know', () => {
    expect(isValidTimeZone('Europe/London')).toBe(true)
    expect(isValidTimeZone('Mars/Olympus')).toBe(false)
    expect(isValidTimeZone('')).toBe(false)
    expect(zonedMinutes(utc('2026-07-01T12:34:00'), 'Mars/Olympus')).toBe(12 * 60 + 34)
    expect(zonedDayKey(utc('2026-07-01T23:59:00'), 'Mars/Olympus')).toBe('2026-07-01')
  })
})
