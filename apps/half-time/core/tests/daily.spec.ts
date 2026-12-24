import { addDays } from '@ld/utils/date/local-time'
import { describe, expect, it, vi } from 'vitest'
import { dailyFor, FIRST_DAILY } from '../src/daily'
import { demandAt } from '../src/grid/demand'
import { countLights } from '../src/grid/score'
import { playDay } from '../src/players/play-day'
import { NEVER_TOUCHES, startsEarly } from '../src/players/players'
import { mostItCanMake } from './test-helpers'

const YEAR = Array.from({ length: 365 }, (_, ahead) => addDays(FIRST_DAILY, ahead))

describe('today’s grid', () => {
  // The spec's finish line for this step: a whole year is made and passes, and nobody has had to touch it.
  it('makes a year of days that punish doing nothing and reward a plan', () => {
    for (const date of YEAR) {
      const day = dailyFor(date)
      expect(playDay(day, NEVER_TOUCHES, date).score.blackouts, `${date}, untouched`).toBeGreaterThan(0)
      const plans = [4, 8, 12].map(lead => playDay(day, startsEarly(lead), date))
      expect(plans.some(({ score }) => score.blackouts === 0), `${date}, planned`).toBe(true)
      expect(plans.some(({ lights }) => countLights(lights) === 3), `${date}, all three lights`).toBe(true)
    }
  })

  // Everybody compares notes about the same evening, so every phone has to make the same one.
  it('is the same on every phone', async () => {
    const here = dailyFor('2027-03-14')
    vi.resetModules()
    const elsewhere = await import('../src/daily')
    expect(elsewhere.dailyFor('2027-03-14')).toEqual(here)
  })

  it('is different from yesterday’s', () => {
    expect(new Set(YEAR.map(date => JSON.stringify(dailyFor(date).demand))).size).toBeGreaterThan(360)
  })

  it('never asks for more than the country can make', () => {
    for (const date of YEAR) {
      const day = dailyFor(date)
      for (let second = 0; second <= day.seconds; second++)
        expect(demandAt(day, second), `${date} at ${second}`).toBeLessThan(mostItCanMake(day, second))
    }
  })

  it('knows when it is Christmas', () => {
    expect(dailyFor('2026-12-25').headline).toBe('Christmas dinner, all at once')
  })

  // Every daily can be won, but the steady light must still mean something.
  it('asks for a fair share of the day in the green', () => {
    const asked = YEAR.map(date => dailyFor(date).targets.steady)
    expect(Math.min(...asked)).toBeGreaterThanOrEqual(35)
    expect(Math.max(...asked)).toBeLessThanOrEqual(90)
  })
})
