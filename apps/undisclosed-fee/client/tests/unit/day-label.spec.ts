import { describe, expect, it } from 'vitest'
import { dayLabel } from '../../src/utils/day-label'

describe('dayLabel', () => {
  it('names a game day by its weekday, date and month', () => {
    expect(dayLabel('2026-12-01')).toBe('Tuesday 1 Dec')
    expect(dayLabel('2026-12-01', 'short')).toBe('Tue 1 Dec')
    expect(dayLabel('2027-02-28')).toBe('Sunday 28 Feb')
    expect(dayLabel('2024-02-29', 'short')).toBe('Thu 29 Feb')
  })
})
