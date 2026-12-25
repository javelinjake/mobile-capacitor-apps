import { describe, expect, it } from 'vitest'
import { bestPossible, dailyGo, FIRST_DAILY, goFor, NUMBERS, slowGo } from '../src'

const GOES = Array.from({ length: 4000 }, (_, seed) => goFor(seed))

describe('a go', () => {
  it('is the same for the same starting number', () => {
    expect(goFor(22)).toEqual(goFor(22))
    expect(goFor(22)).not.toEqual(goFor(23))
  })

  it('keeps to the numbers, and uses all of them', () => {
    for (const [name, [least, most]] of [['stopsAfter', NUMBERS.stopsAfter], ['nutOff', NUMBERS.nutOff], ['nutOn', NUMBERS.nutOn]] as const) {
      const all = GOES.map(go => go[name])
      expect(Math.min(...all)).toBeGreaterThanOrEqual(least)
      expect(Math.max(...all)).toBeLessThanOrEqual(most)
      expect(Math.max(...all) - Math.min(...all)).toBeGreaterThan((most - least) * 0.95)
    }
  })

  it('has between 1.27 and 1.45 that nobody can beat', () => {
    const best = GOES.map(bestPossible)

    expect(Math.min(...best)).toBeGreaterThanOrEqual(1270)
    expect(Math.max(...best)).toBeLessThanOrEqual(1450)
  })

  it('takes its time in the slow practice', () => {
    expect(bestPossible(slowGo())).toBeGreaterThan(2 * 1450)
  })
})

describe('the daily stop', () => {
  // Changing any of these changes days people have already played. Make a new DAILY_VERSION instead.
  it('is the same on every phone, for good', () => {
    expect(dailyGo(FIRST_DAILY)).toMatchInlineSnapshot(`
      {
        "jackDown": 100,
        "jackUp": 120,
        "nutOff": 351,
        "nutOn": 550,
        "stopsAfter": 2421,
        "tyre": 150,
      }
    `)
    expect(dailyGo('2027-06-01')).toMatchInlineSnapshot(`
      {
        "jackDown": 100,
        "jackUp": 120,
        "nutOff": 336,
        "nutOn": 466,
        "stopsAfter": 2645,
        "tyre": 150,
      }
    `)
  })

  it('is a different one the next day', () => {
    expect(dailyGo('2026-12-25')).not.toEqual(dailyGo('2026-12-24'))
  })
})
