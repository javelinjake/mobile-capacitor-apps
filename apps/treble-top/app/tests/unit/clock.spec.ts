import { afterEach, describe, expect, it } from 'vitest'
import { dateName, dayAt, skipDays, timeLeft } from '@/lib/clock'

const at = (hour: number, minute = 0) => new Date(2026, 11, 24, hour, minute).getTime()

afterEach(() => skipDays(-daysSkipped()))

/** How far the playtest tools have moved the date on. */
function daysSkipped() {
  return Math.round((Date.parse(dayAt(at(12))) - Date.parse('2026-12-24')) / 86_400_000)
}

describe('tonight', () => {
  it('is the phone’s own date, right up to its midnight', () => {
    expect(dayAt(at(0))).toBe('2026-12-24')
    expect(dayAt(at(23, 59))).toBe('2026-12-24')
    expect(dayAt(at(24))).toBe('2026-12-25')
  })

  it('says how long is left of it', () => {
    expect(timeLeft(at(18))).toBe('6 hours left')
    expect(timeLeft(at(18, 1))).toBe('5 hours left')
    expect(timeLeft(at(22, 30))).toBe('1 hour left')
    expect(timeLeft(at(23, 1))).toBe('Less than an hour left')
  })

  it('names the date', () => {
    expect(dateName('2026-12-24')).toBe('Thursday 24 December')
    expect(dateName('2027-01-03')).toBe('Sunday 3 January')
  })

  it('moves on when the playtest tools skip a day', () => {
    skipDays(8)
    expect(dayAt(at(12))).toBe('2027-01-01')
  })
})
