import type { Box } from '../../src/features/game/lib/stadium-stands'
import { describe, expect, it } from 'vitest'
import { cornerBoxes, cornerRows, standDepth, standRows, standStrips } from '../../src/features/game/lib/stadium-stands'

const kit = ['#c0392b', '#c0392b'] as const
const keys = (level: number) => standStrips(level, 40, kit).map(strip => strip.key).sort().join(',')
const area = (boxes: Box[]) => boxes.reduce((sum, box) => sum + box.w * box.h, 0)
const overlaps = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h

describe('stand levels', () => {
  it('draws nothing before the first level', () => {
    expect(standStrips(0, 40, kit)).toEqual([])
  })

  // Even in a one-colour kit, where a row of seats looks like the row next to it.
  it('gives every level its own design', () => {
    const designs = [1, 2, 3, 4, 5, 6, 7].map(keys)
    expect(new Set(designs).size).toBe(7)
  })

  it('makes the main stand (4) and the grand stand (7) deeper than the level before', () => {
    expect(standDepth(4)).toBeGreaterThan(standDepth(3))
    expect(standDepth(7)).toBeGreaterThan(standDepth(6))
    expect(keys(7)).toContain('pylon-a')
  })

  it('keeps every stand inside its seven rows and a roof, and inside its side of the pitch', () => {
    for (const level of [1, 2, 3, 4, 5, 6, 7]) {
      for (const strip of standStrips(level, 40, kit)) {
        expect(strip.d + strip.thick).toBeLessThanOrEqual(8)
        expect(strip.a).toBeGreaterThanOrEqual(0)
        expect(strip.a + strip.len).toBeLessThanOrEqual(40)
      }
    }
  })
})

describe('corners', () => {
  it('builds a corner up to the smaller of the two stands beside it', () => {
    const rows = (level: number) => standRows(level, kit).filter(row => row.key !== 'wall')
    expect(cornerRows(7, 2, kit)).toEqual(rows(2))
    expect(cornerRows(3, 5, kit)).toEqual(rows(3))
    expect(cornerRows(6, 6, kit)).toEqual(rows(6))
  })

  it('leaves the corner empty until both stands have a level', () => {
    expect(cornerRows(0, 7, kit)).toEqual([])
    expect(cornerRows(4, 0, kit)).toEqual([])
  })

  it('draws each band as an L round the pitch corner, outside the pitch and without overlaps', () => {
    for (const corner of [
      { cx: 12, cy: 10, sx: -1, sy: -1 },
      { cx: 52, cy: 38, sx: 1, sy: 1 },
    ] as const) {
      const boxes = cornerRows(7, 7, kit).flatMap(row => cornerBoxes(corner, row))
      for (const [i, box] of boxes.entries()) {
        // Every box lies in the quarter beyond the pitch corner.
        expect(corner.sx > 0 ? box.x >= corner.cx : box.x + box.w <= corner.cx).toBe(true)
        expect(corner.sy > 0 ? box.y >= corner.cy : box.y + box.h <= corner.cy).toBe(true)
        for (const other of boxes.slice(i + 1))
          expect(overlaps(box, other)).toBe(false)
      }
      // A band d out and t thick fills the L between squares of side d and d + t.
      const roof = cornerRows(7, 7, kit).find(row => row.key === 'roof')!
      expect(area(cornerBoxes(corner, roof))).toBeCloseTo((roof.d + roof.thick) ** 2 - roof.d ** 2)
    }
  })
})
