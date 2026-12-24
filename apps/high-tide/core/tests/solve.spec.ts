import { describe, expect, it } from 'vitest'
import { beachById, runTide } from '../src'
import { howForgiving, solve, withoutSpares } from '../src/solve/solve'

const FIRST = beachById('first-paddle')!
const WALL = { dig: false, x1: 160, y1: 392, x2: 230, y2: 392 }
/** Away at the back, where no water ever gets to it. */
const POINTLESS = { dig: true, x1: 40, y1: 585, x2: 60, y2: 585 }

describe('the solver', () => {
  it('finds that one wall is enough on the first beach', () => {
    const answer = solve(FIRST, { seeds: 20, nudges: 40 })!

    expect(answer.best).toBe(1)
    expect(answer.solution.scoops).toHaveLength(1)
    expect(runTide(FIRST, answer.solution.scoops).left).toBeGreaterThanOrEqual(50)
  })

  it('finds the same answer every time', () => {
    expect(solve(FIRST, { seeds: 5, nudges: 10 })).toEqual(solve(FIRST, { seeds: 5, nudges: 10 }))
  })

  it('says so when a beach cannot be saved with the scoops it gives', () => {
    expect(solve({ ...FIRST, waves: [6, 6, 6], scoops: 1 }, { seeds: 3, nudges: 3 })).toBeUndefined()
  })

  it('takes out a scoop that does nothing, and keeps one that does', () => {
    const scoops = [POINTLESS, WALL, POINTLESS]
    const { left } = runTide(FIRST, scoops)
    const answer = withoutSpares(FIRST, { best: 3, solution: { scoops, left }, forgiving: howForgiving(FIRST, scoops) })

    expect(answer.best).toBe(1)
    expect(answer.solution.scoops).toEqual([WALL])
  })
})
