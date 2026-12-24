import { DAYS, findDay } from '@ld/half-time-core'
import { describe, expect, it } from 'vitest'
import { placeLabels } from '@/components/charts/place-labels'
import { demandScale, forecastPath, hertzY, madePath } from '@/components/charts/scale'

const SIZE = { width: 354, height: 88 }

function points(path: string): { x: number, y: number }[] {
  return path.split(/[ML]/).filter(Boolean).map((pair) => {
    const [x, y] = pair.split(' ').map(Number) as [number, number]
    return { x, y }
  })
}

describe('the demand chart', () => {
  it('fits every day inside it, edge to edge', () => {
    for (const day of DAYS) {
      const drawn = points(forecastPath(day, demandScale(day, SIZE)))
      expect(drawn.at(0)!.x).toBe(0)
      expect(drawn.at(-1)!.x).toBe(SIZE.width)
      expect(drawn.every(({ y }) => y >= 0 && y <= SIZE.height)).toBe(true)
    }
  })

  it('keeps far too much power on the chart', () => {
    const scale = demandScale(findDay('cup-final')!, SIZE)
    const [much, none] = points(madePath([99, 0], scale))
    expect(much!.y).toBeGreaterThanOrEqual(0)
    expect(none!.y).toBeLessThanOrEqual(SIZE.height)
  })
})

describe('the frequency chart', () => {
  it('puts 50 in the middle and the blackout line inside the bottom', () => {
    expect(hertzY(50, 96)).toBe(48)
    expect(hertzY(48.8, 96)).toBeLessThan(96 - 3)
    expect(hertzY(40, 96)).toBe(93)
  })
})

describe('the labels under a chart', () => {
  it('go under their moment, inside the chart, and never over each other', () => {
    const placed = placeLabels([
      { second: 45, words: 'Half-time' },
      { second: 105, words: 'Full time' },
      { second: 0, words: '7:00' },
      { second: 120, words: '9:00' },
    ], 120, 318)
    expect(placed.map(({ words }) => words)).toEqual(['7:00', 'Half-time', 'Full time'])
    placed.forEach(({ left, right }, index) => {
      expect(left).toBeGreaterThanOrEqual(0)
      expect(right).toBeLessThanOrEqual(318)
      expect(left).toBeGreaterThan(placed[index - 1]?.right ?? -1)
    })
  })
})
