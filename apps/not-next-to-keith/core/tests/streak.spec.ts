import type { Streak } from '../src'
import { describe, expect, it } from 'vitest'
import { currentStreak, finishDaily } from '../src'

const none: Streak = { streak: 0, bestStreak: 0 }

describe('the streak', () => {
  // Solving before midnight adds one, once. Solving the same one again adds nothing.
  it('goes up by one for today’s wedding, once', () => {
    const once = finishDaily(none, '2026-12-24', '2026-12-24')
    expect(once).toEqual({ streak: 1, bestStreak: 1, lastDaily: '2026-12-24' })
    expect(finishDaily(once, '2026-12-24', '2026-12-24')).toBe(once)
  })

  // The end of a month and the end of a year are where day sums go wrong.
  it('carries on across the new year', () => {
    const newYearsEve = finishDaily(none, '2026-12-31', '2026-12-31')
    const newYearsDay = finishDaily(newYearsEve, '2027-01-01', '2027-01-01')
    expect(newYearsDay.streak).toBe(2)
  })

  // Miss a day and it starts again from one. The best is kept.
  it('starts again after a missed day, and keeps the best', () => {
    const twelve: Streak = { streak: 12, bestStreak: 12, lastDaily: '2026-12-22' }
    expect(currentStreak(twelve, '2026-12-23')).toBe(12)
    expect(currentStreak(twelve, '2026-12-24')).toBe(0)
    expect(finishDaily(twelve, '2026-12-24', '2026-12-24')).toEqual({ streak: 1, bestStreak: 12, lastDaily: '2026-12-24' })
  })

  // A wedding started before midnight and finished after it is yesterday's.
  it('does not count a wedding finished on another day', () => {
    const yesterday: Streak = { streak: 3, bestStreak: 5, lastDaily: '2026-12-23' }
    expect(finishDaily(yesterday, '2026-12-24', '2026-12-25')).toBe(yesterday)
    expect(finishDaily(yesterday, 'hall-07', '2026-12-24')).toBe(yesterday)
  })
})
