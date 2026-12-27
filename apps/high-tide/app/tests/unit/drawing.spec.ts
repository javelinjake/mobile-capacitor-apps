import type { Field } from '@/lib/drawing/flat/contours'
import { BEACHES, LONG, SHORE, WIDE } from '@ld/high-tide-core'
import { describe, expect, it } from 'vitest'
import { traceContours } from '@/lib/drawing/flat/contours'
import { cropToCastle, fitBeach, liftFor, toBeach } from '@/lib/drawing/view'

const field = (rows: number[][]): Field => ({ values: rows.flat(), columns: rows[0]!.length, rows: rows.length })

describe('contours', () => {
  it('go once round a hill, between the squares it is on and the ones it is not', () => {
    const loops = traceContours(field([[0, 0, 0], [0, 1, 0], [0, 0, 0]]), 0.5)
    expect(loops).toHaveLength(1)
    expect(loops[0]!.map(({ x, y }) => [x, y]).sort()).toEqual([[10, 15], [15, 10], [15, 20], [20, 15]])
  })

  it('move with the height, not a square at a time', () => {
    const left = (height: number) => Math.min(...traceContours(field([[0, 0, 0], [0, height, 0], [0, 0, 0]]), 0.5)[0]!.map(({ x }) => x))
    expect(left(0.6)).toBeGreaterThan(left(1))
    expect(left(1)).toBeGreaterThan(left(5))
  })

  it('keep two hills apart, and a hole in a third', () => {
    expect(traceContours(field([[1, 0, 1]]), 0.5)).toHaveLength(2)
    const ring = [[1, 1, 1], [1, 0, 1], [1, 1, 1]]
    expect(traceContours(field(ring), 0.5)).toHaveLength(2)
  })

  it('are nothing where the ground is all below, and close round it where it is all above', () => {
    expect(traceContours(field([[0, 0], [0, 0]]), 0.5)).toEqual([])
    expect(traceContours(field([[1, 1], [1, 1]]), 0.5)).toHaveLength(1)
  })
})

describe('fitting the beach to a screen', () => {
  /** The bottom of the castle nearest the back of any beach. */
  const furthest = Math.max(...BEACHES.map(({ castle }) => castle.y + castle.r))
  const phones = [
    { width: 390, height: 844, title: 80, panel: 224 },
    { width: 320, height: 568, title: 70, panel: 200 },
    { width: 430, height: 932, title: 80, panel: 224 },
    { width: 1024, height: 768, title: 80, panel: 224 },
    { width: 768, height: 1024, title: 80, panel: 224 },
  ]

  it.each(phones)('shows every bit of sand between the title and the panel at $width by $height', (room) => {
    const view = fitBeach(room)
    const [top, bottom] = [view.top + SHORE * view.scale, view.top + LONG * view.scale]
    expect(top).toBeGreaterThanOrEqual(room.title - 0.01)
    expect(bottom).toBeCloseTo(room.height - room.panel)
    expect(view.left).toBeGreaterThanOrEqual(-0.01)
    expect(view.left + WIDE * view.scale).toBeLessThanOrEqual(room.width + 0.01)
  })

  it.each([[390, 320], [320, 153], [1024, 290]])('crops a picture %i by %i to the castle, with all of it above the panel', (width, height) => {
    const view = cropToCastle({ width, height, castleBottom: furthest, covered: 28 })
    expect(view.top + furthest * view.scale).toBeLessThan(height - 28)
    expect(view.top + (furthest - 200) * view.scale).toBeGreaterThanOrEqual(0)
    expect(view.left).toBeGreaterThanOrEqual(-0.01)
  })

  it('finds the same place under a finger that it was drawn at', () => {
    const view = fitBeach(phones[3]!)
    const place = toBeach(view, view.left + 200 * view.scale, view.top + 300 * view.scale)
    expect(place.x).toBeCloseTo(200)
    expect(place.y).toBeCloseTo(300)
  })

  it('lifts the furthest castle clear of a tall panel, and nothing that is clear already', () => {
    const view = fitBeach(phones[0]!)
    const lift = liftFor(view, furthest, 330)
    expect(view.top + furthest * view.scale - lift).toBeLessThanOrEqual(844 - 330 + 1)
    expect(liftFor(view, 300, 224)).toBe(0)
  })
})

describe('past the sides of the beach', () => {
  const margin = { sides: 4, above: 1, below: 1 }
  const widest = (past: 'mirror' | 'nothing') => Math.max(...traceContours(field([[1, 0, 1]]), 0.5, { ...margin, past }).flat().map(({ x }) => x))

  it('the sea is the same again in a mirror, and digging stops', () => {
    // Three squares of ten, then the last one again, then its neighbour the other way round.
    expect(traceContours(field([[1, 0, 1]]), 0.5, { ...margin, past: 'mirror' })).toHaveLength(4)
    expect(widest('nothing')).toBeLessThanOrEqual(40)
    expect(widest('mirror')).toBeGreaterThan(50)
  })
})
