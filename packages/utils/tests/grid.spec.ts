import { describe, expect, it } from 'vitest'
import { bounds, firstFit, fits, fitsAt, isConnected, normalise, placeAt, rotate, takenBy } from '../src/grid/shapes'

const L = [[0, 0], [0, 1], [0, 2], [1, 2]] as const

describe('grid shapes', () => {
  it('normalises and measures a shape', () => {
    expect(normalise([[3, 4], [4, 4]])).toEqual([[0, 0], [1, 0]])
    expect(bounds(L)).toEqual({ width: 2, height: 3 })
  })

  it('turns a shape a quarter clockwise, and back again after four', () => {
    expect(rotate(L)).toEqual([[2, 0], [1, 0], [0, 0], [0, 1]])
    expect(bounds(rotate(L))).toEqual({ width: 3, height: 2 })
    expect(new Set(rotate(L, 4).map(String))).toEqual(new Set(L.map(String)))
    expect(new Set(rotate(L, -1).map(String))).toEqual(new Set(rotate(L, 3).map(String)))
  })

  it('fits a shape only inside the grid and off the taken squares', () => {
    const grid = { width: 3, height: 3 }
    const taken = takenBy([[[2, 2]]])
    expect(fits(placeAt(L, 0, 0), grid, taken)).toBe(true)
    expect(fits(placeAt(L, 1, 0), grid, taken)).toBe(false)
    expect(fits(placeAt(L, 2, 0), grid, taken)).toBe(false)
  })

  it('finds the lowest place first, and nothing when it is full', () => {
    const grid = { width: 3, height: 3 }
    expect(firstFit([[0, 0], [1, 0]], grid, new Set())).toEqual({ x: 0, y: 2 })
    expect(fitsAt([[0, 0], [1, 0], [2, 0]], grid, takenBy([[[1, 2]]]))).toEqual([{ x: 0, y: 1 }, { x: 0, y: 0 }])
    expect(firstFit(L, { width: 1, height: 3 }, new Set())).toBeNull()
  })

  it('knows a shape in one piece from one in two', () => {
    expect(isConnected(L)).toBe(true)
    expect(isConnected([[0, 0], [2, 0]])).toBe(false)
  })
})
