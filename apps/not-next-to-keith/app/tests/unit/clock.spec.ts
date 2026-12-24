import { afterEach, describe, expect, it, vi } from 'vitest'
import { dateName, dayAt, momentOn, monthName, skipDays, timeInWords, today, untilMidnight, weekdayName } from '@/lib/clock'

const MINUTE = 60_000

afterEach(() => {
  vi.useRealTimers()
})

describe('which day it is', () => {
  // A new wedding arrives at the player's own midnight, not at midnight somewhere else.
  it('changes at midnight on the phone', () => {
    const midnight = new Date(2026, 11, 25).getTime()
    expect(dayAt(midnight - 1)).toBe('2026-12-24')
    expect(dayAt(midnight)).toBe('2026-12-25')
  })

  // The playtest tools skip days without touching the phone's clock.
  it('moves on when the playtest tools skip a day', () => {
    vi.useFakeTimers({ now: new Date(2026, 11, 24, 9) })
    skipDays(1)
    expect(today()).toBe('2026-12-25')
    expect(momentOn('2026-12-25', 0)).toBe(new Date(2026, 11, 24).getTime())
    skipDays(-1)
    expect(today()).toBe('2026-12-24')
  })
})

describe('what it says', () => {
  // The home screen counts down in words.
  it('says how long until the next wedding', () => {
    const midnight = momentOn('2026-12-25', 0)
    expect(untilMidnight(midnight - 506 * MINUTE)).toBe('8 hours 26 minutes')
    expect(untilMidnight(midnight - 61 * MINUTE)).toBe('1 hour 1 minute')
    expect(untilMidnight(midnight - 120 * MINUTE)).toBe('2 hours')
    expect(untilMidnight(midnight - 1000)).toBe('less than a minute')
  })

  // 24 December 2026 is a Thursday, and it is the first wedding anybody plays.
  it('names days and months', () => {
    expect(weekdayName('2026-12-24')).toBe('Thursday')
    expect(dateName('2026-12-24')).toBe('24 December')
    expect(monthName('2027-01')).toBe('January 2027')
  })

  // The reminder is described the way somebody would say it.
  it('says a time of day', () => {
    expect(timeInWords(8 * 60)).toBe('8 in the morning')
    expect(timeInWords(12 * 60)).toBe('12 in the afternoon')
    expect(timeInWords(19 * 60 + 30)).toBe('half past 7 in the evening')
  })
})
