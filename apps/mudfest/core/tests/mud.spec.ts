import { describe, expect, it } from 'vitest'
import { churn, footing, GW, MUD, ooze, putKit, squareMud, strawDown, totalMud, tread, weather } from '../src/index'
import { openField } from './helpers'

/** This many people walk straight over a square, each a little to one side of the last. */
function cross(w: ReturnType<typeof openField>, gx: number, gy: number, people: number) {
  for (let i = 0; i < people; i++) {
    for (let step = 0; step < 20; step++)
      tread(w, gx + ((i * 0.37) % 1), gy + (step + 0.5) / 20, MUD.tread / 20)
  }
}

describe('mud', () => {
  // The spec's own sum: 42 pairs of feet when it is soaked, 277 when it is dry.
  it('is half made by 42 people on soaked ground, and by 277 on dry', () => {
    const soaked = openField()
    soaked.wet = 1
    // The squares either side are walked on too, as they would be: a boot is wider than a line.
    for (const gx of [4, 5, 6])
      cross(soaked, gx, 10, 42)
    expect(squareMud(soaked, 5, 10)).toBeGreaterThan(0.42)
    expect(squareMud(soaked, 5, 10)).toBeLessThan(0.56)

    const dry = openField()
    for (const gx of [4, 5, 6])
      cross(dry, gx, 10, 42)
    expect(squareMud(dry, 5, 10)).toBeLessThan(0.12)
    for (const gx of [4, 5, 6])
      cross(dry, gx, 10, 235)
    expect(squareMud(dry, 5, 10)).toBeGreaterThan(0.42)
  })

  it('never makes a board’s ground any muddier', () => {
    const w = openField()
    w.wet = 1
    putKit(w, 'boards', 5, 10)
    cross(w, 5, 10, 200)
    expect(squareMud(w, 5, 10)).toBe(0)
  })

  // Boards help until they are filthy, and then they want scraping.
  it('makes a filthy board nearly as bad as the mud', () => {
    const w = openField()
    putKit(w, 'boards', 5, 10)
    expect(footing(w, 5.5, 10.5)).toBe(0)
    w.muck[10 * GW + 5] = 1
    expect(footing(w, 5.5, 10.5)).toBe(MUD.filthyBoard)
  })

  // A heap sags when it is wet, but none of it goes anywhere else.
  it('slumps without making or losing any', () => {
    const w = openField()
    w.wet = 1
    w.mud[40 * 60 + 30] = 3
    for (let i = 0; i < 100; i++)
      ooze(w, 0.2)
    expect(w.mud[40 * 60 + 30]).toBeLessThan(1.5)
    expect(totalMud(w) * 16).toBeCloseTo(3, 3)
  })

  it('soaks into straw, three quarters of it', () => {
    const w = openField()
    churn(w, 4, 9, 7, 12, 1)
    strawDown(w, 5.5, 10.5)
    expect(squareMud(w, 5, 10)).toBeCloseTo(0.25)
  })

  // Rain on the Long Hill carries mud from a square to the one below it. On the flat it stays put.
  it('runs downhill in the rain, and only on the hill', () => {
    const hill = openField()
    hill.field = 1
    churn(hill, 5, 12, 6, 13, 1)
    const flat = openField()
    churn(flat, 5, 12, 6, 13, 1)
    for (let i = 0; i < 300; i++) {
      weather(hill, true, 0.1)
      weather(flat, true, 0.1)
    }
    expect(squareMud(hill, 5, 13)).toBeGreaterThan(0.1)
    expect(squareMud(flat, 5, 13)).toBe(0)
  })
})
