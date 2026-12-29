import type { Habits } from '../scripts/robot'
import { describe, expect, it } from 'vitest'
import { BEST, NOTHING, robotDay, robotWeekend } from '../scripts/robot'
import { packWeekend, starsOf, startWeekend } from '../src/index'

const stars = (habits: Habits, seed = 1) => starsOf(robotWeekend(seed, habits).weekend)

function friday() {
  const w = startWeekend({ seed: 5 })
  robotDay(w, BEST)
  return packWeekend(w)
}

describe('what robots make of it', () => {
  // The same seed and the same taps are the same day, down to the last bit of mud.
  it('is the same every time', () => {
    expect(friday()).toBe(friday())
  })

  it('is nothing for doing nothing', () => {
    expect(stars(NOTHING)).toBe(0)
  })

  // What this game is for: dealing with the mud, one way or another, has to be worth it.
  it('is a bad weekend for anybody who ignores the mud', () => {
    const ignoresIt = { ...BEST, boards: false, slides: 0, tractor: false, pulls: false, straw: false }
    expect(stars(BEST) - stars(ignoresIt)).toBeGreaterThanOrEqual(3)
  })
})
