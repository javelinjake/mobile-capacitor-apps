import { describe, expect, it } from 'vitest'
import { bookBands, canPut, KIT, newWeekend, openGates, priceOf, putKit, startWeekend, takeBack, whyNot } from '../src/index'

function building() {
  const w = startWeekend({ seed: 4 })
  bookBands(w, [0, 0, 0])
  return w
}

describe('putting things down', () => {
  it('will not build on the stage, in front of it, at the gate, on top of something, in the river or over the edge', () => {
    const w = building()
    expect(canPut(w, 'bar', 5, 1)).toBe(false)
    expect(canPut(w, 'bar', 5, 5)).toBe(false)
    expect(canPut(w, 'bar', 7, 18)).toBe(false)
    expect(canPut(w, 'bar', 3, 10)).toBe(false)
    expect(canPut(w, 'bar', 14, 12)).toBe(false)
    expect(canPut(w, 'boards', 7, 5)).toBe(true)
    expect(canPut(w, 'bar', 6, 12)).toBe(true)
    const meadow = newWeekend({ seed: 1, field: 2 })
    expect(canPut(meadow, 'loos', 6, 12)).toBe(false)
    expect(canPut(meadow, 'loos', 6, 11)).toBe(false)
    expect(canPut(meadow, 'boards', 2, 12)).toBe(true)
  })

  // Two bars nose to tail would leave nowhere to queue.
  it('keeps the front of everything clear for its line', () => {
    const w = building()
    expect(whyNot(w, 'chips', 3, 11)).toBe('place')
    expect(canPut(w, 'chips', 3, 12)).toBe(true)
    expect(putKit(w, 'slide', 7, 10)).toBe(true)
    expect(canPut(w, 'boards', 7, 13)).toBe(true)
    expect(canPut(w, 'bar', 7, 13)).toBe(false)
    expect(canPut(w, 'loos', 8, 9)).toBe(false)
  })

  it('says when it is the money and not the place', () => {
    const w = building()
    w.money = 100
    expect(whyNot(w, 'bar', 6, 13)).toBe('money')
    expect(whyNot(w, 'bar', 3, 10)).toBe('place')
  })

  // Bought today goes back for all of it. Once the gates are open, it stays.
  it('gives all of the money back until the gates open', () => {
    const w = building()
    const before = w.money
    putKit(w, 'bar', 6, 13)
    putKit(w, 'boards', 7, 8)
    expect(w.money).toBe(before - KIT.bar.cost - priceOf(w, 'boards'))
    expect(takeBack(w, 7, 13)).toBe('bar')
    expect(takeBack(w, 7, 8)).toBe('boards')
    expect(w.money).toBe(before)
    expect(canPut(w, 'bar', 6, 13)).toBe(true)
    // What the farm came with was never yours to sell.
    expect(takeBack(w, 3, 10)).toBeNull()
    putKit(w, 'bar', 6, 13)
    openGates(w)
    expect(takeBack(w, 6, 13)).toBeNull()
  })

  it('charges more for boards every day', () => {
    const w = building()
    expect(([0, 1, 2] as const).map(day => priceOf({ ...w, day }, 'boards'))).toEqual([45, 60, 90])
  })
})
