import { describe, expect, it } from 'vitest'
import { goalRows, markerPosition } from '../src/goal-layout'

describe('goal layout', () => {
  it('rests the ball below the middle of the goal until a spot is chosen', () => {
    expect(markerPosition(null, 2, 3)).toEqual({ left: 50, top: 112 })
    expect(markerPosition(9, 2, 3)).toEqual({ left: 50, top: 112 })
  })

  it('puts a marker in the middle of its spot', () => {
    expect(markerPosition(0, 2, 3)).toEqual({ left: expect.closeTo(16.67, 1), top: 25 })
    expect(markerPosition(4, 2, 3)).toEqual({ left: 50, top: 75 })
    expect(markerPosition(2, 1, 3)).toEqual({ left: expect.closeTo(83.33, 1), top: 50 })
  })

  it('shows two rows for a normal kick and one for sudden death or a keeper', () => {
    expect(goalRows(true)).toBe(2)
    expect(goalRows(false)).toBe(1)
  })
})
