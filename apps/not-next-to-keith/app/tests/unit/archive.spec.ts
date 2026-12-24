import { describe, expect, it } from 'vitest'
import { monthOf, monthPage, nextMonth } from '@/features/archive/months'
import { findWedding } from '@/lib/weddings'

describe('the calendar', () => {
  // 1 December 2026 is a Tuesday, so the first row starts with one empty square.
  it('starts a month under the right day', () => {
    const december = monthPage('2026-12')
    expect(december.blanks).toBe(1)
    expect(december.days).toHaveLength(31)
    expect(december.days[0]).toBe('2026-12-01')
  })

  // Turning the page has to work over the new year and in February.
  it('turns to the month before and after', () => {
    expect(nextMonth('2026-12', 1)).toBe('2027-01')
    expect(nextMonth('2027-01', -1)).toBe('2026-12')
    expect(monthPage('2027-02').days).toHaveLength(28)
    expect(monthOf('2027-02-14')).toBe('2027-02')
  })
})

describe('finding a wedding', () => {
  // Every address in the game leads to the right pile.
  it('finds dailies, archive weddings and the first two', async () => {
    expect((await findWedding('2026-12-24'))?.couple).toEqual(['priya', 'tom'])
    expect((await findWedding('hotel-20'))?.seats).toBe(10)
    expect((await findWedding('first'))?.guests).toContain('keith')
  })

  // If nobody makes a file for a later year, there is still a wedding every day, kept under that day's date.
  it('reuses the archive after the last daily runs out', async () => {
    const later = await findWedding('2031-03-01')
    expect(later?.id).toBe('2031-03-01')
  })

  // A mistyped address says so rather than breaking.
  it('finds nothing for a made-up name', async () => {
    expect(await findWedding('keiths-house')).toBeUndefined()
  })
})
