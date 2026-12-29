import { afterEach, describe, expect, it } from 'vitest'
import { dateName, dayAt, skipDays, timeLeft } from '@/lib/clock'

const at = (hour: number, minute = 0) => new Date(2026, 11, 27, hour, minute).getTime()
/** How far the playtest tools have moved the date on. */
const daysSkipped = () => Math.round((Date.parse(dayAt(at(12))) - Date.parse('2026-12-27')) / 86_400_000)

afterEach(() => skipDays(-daysSkipped()))

describe('a Sunday', () => {
  it('is the phone’s own date, right up to its midnight', () => {
    expect(dayAt(at(0))).toBe('2026-12-27')
    expect(dayAt(at(23, 59))).toBe('2026-12-27')
    expect(dayAt(at(24))).toBe('2026-12-28')
  })

  it('says how long is left of it', () => {
    expect(timeLeft(at(18))).toBe('6 hours left')
    expect(timeLeft(at(18, 1))).toBe('5 hours left')
    expect(timeLeft(at(22, 30))).toBe('1 hour left')
    expect(timeLeft(at(23, 1))).toBe('Less than an hour left')
  })

  it('names the date', () => {
    expect(dateName('2027-01-03')).toBe('3 January')
  })

  it('moves on when the playtest tools skip a day', () => {
    skipDays(7)
    expect(dayAt(at(12))).toBe('2027-01-03')
  })
})
