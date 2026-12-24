import { describe, expect, it } from 'vitest'
import { BOARD, CHAIR_RADIUS, chairAt, chairNumbers, featurePlace, MIDDLE, nearestChair } from '@/components/table/geometry'

const TABLE_SIZES = [6, 8, 10]

function gapBetween(one: { x: number, y: number }, other: { x: number, y: number }): number {
  return Math.hypot(one.x - other.x, one.y - other.y)
}

describe('the chairs', () => {
  // The couple sit side by side at the top, with everybody else running clockwise from them.
  it.each(TABLE_SIZES)('puts the couple level at the top of a table for %i', (seats) => {
    const [one, other] = [chairAt(0, seats), chairAt(1, seats)]
    expect(one.y).toBeCloseTo(other.y)
    expect(one.x).toBeLessThan(other.x)
    expect(one.y).toBeLessThan(MIDDLE.y)
  })

  // A thumb has to be able to hit one chair and not its neighbour, even with ten of them.
  it.each(TABLE_SIZES)('keeps the chairs apart and on the picture with %i seats', (seats) => {
    for (const chair of chairNumbers(seats)) {
      const at = chairAt(chair, seats)
      expect(gapBetween(at, chairAt((chair + 1) % seats, seats))).toBeGreaterThan(CHAIR_RADIUS * 2)
      expect(at.x).toBeGreaterThan(CHAIR_RADIUS)
      expect(at.x).toBeLessThan(BOARD.width - CHAIR_RADIUS)
      expect(at.y).toBeLessThan(BOARD.height - CHAIR_RADIUS)
    }
  })
})

describe('dropping a guest', () => {
  // Letting go anywhere near a chair is good enough.
  it('lands in the closest chair', () => {
    const { x, y } = chairAt(4, 8)
    expect(nearestChair({ x: x + 15, y: y - 12 }, 8, 48)).toBe(4)
  })

  // A drop in the middle of the table, or right off it, is a change of mind.
  it('lands nowhere when no chair is close', () => {
    expect(nearestChair(MIDDLE, 8, 48)).toBeNull()
    expect(nearestChair({ x: 5, y: 360 }, 8, 48)).toBeNull()
  })

  // The couple's chairs are taken for good.
  it('never lands in the couple’s chairs', () => {
    expect(nearestChair(chairAt(0, 8), 8, 20)).toBeNull()
    expect(nearestChair(chairAt(1, 8), 8, 20)).toBeNull()
  })
})

// The kitchen, the cake and the rest stay on the picture wherever the maker puts them.
it.each(TABLE_SIZES)('keeps the things in the room on the picture with %i seats', (seats) => {
  for (let chair = 2; chair < seats; chair++) {
    for (const chairs of chair + 1 < seats ? [[chair], [chair, chair + 1]] : [[chair]]) {
      const { icon } = featurePlace(chairs, seats)
      expect(icon.x).toBeGreaterThanOrEqual(19)
      expect(icon.x).toBeLessThanOrEqual(BOARD.width - 19)
      expect(icon.y).toBeLessThanOrEqual(BOARD.height - 17)
    }
  }
})
