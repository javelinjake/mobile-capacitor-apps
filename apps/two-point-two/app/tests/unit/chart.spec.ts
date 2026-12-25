import { describe, expect, it } from 'vitest'
import { CHART, nearestDot, plotTimes } from '@/features/times/chart'

describe('the chart of your times', () => {
  it('goes down as the times do, with the target under everything slower than it', () => {
    const { dots, runs, targetY } = plotTimes([3400, 2900, 2500], 2200)
    const heights = dots.map(({ y }) => y!)
    expect(heights).toEqual([...heights].sort((a, b) => a - b))
    expect(targetY).toBe(CHART.bottom)
    expect(runs).toHaveLength(1)
  })

  it('breaks the line at a lost wheel, and gives a go on its own a dot', () => {
    const { dots, runs } = plotTimes([3400, 3000, null, 2900, null, 2500, 2400], 2200)
    expect(runs).toHaveLength(2)
    expect(dots.map(({ isAlone }) => isAlone)).toEqual([false, false, false, true, false, false, false])
  })

  it('does not let one very bad go flatten the others', () => {
    const { dots } = plotTimes([40_000, 3000, 2600], 2200)
    expect(dots[0]!.y).toBe(CHART.top)
    expect(dots[2]!.y! - dots[1]!.y!).toBeGreaterThan(8)
  })

  it('copes with one go, and with nothing but lost wheels', () => {
    expect(plotTimes([2187], 2200).dots).toHaveLength(1)
    const lost = plotTimes([null, null], 2200)
    expect(lost.runs).toEqual([])
    expect(lost.targetY).toBe(CHART.bottom)
  })

  it('finds the go under a finger', () => {
    const { dots } = plotTimes([3400, 3000, 2900], 2200)
    expect([0, 0.52, 1].map(across => nearestDot(dots, across))).toEqual([0, 1, 2])
  })
})
