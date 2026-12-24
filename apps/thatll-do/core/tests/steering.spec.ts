import { describe, expect, it } from 'vitest'
import { dragTo, makeField, pushOf, wantFor } from '../src'

const MIDDLE = { x: 100, y: 100 }

describe('steering by dragging', () => {
  it('runs harder the further it is dragged, up to 46', () => {
    expect(dragTo(MIDDLE, { x: 123, y: 100 }).push).toEqual({ x: 0.5, y: 0 })
    expect(dragTo(MIDDLE, { x: 146, y: 100 }).push).toEqual({ x: 1, y: 0 })
    expect(dragTo(MIDDLE, { x: 101, y: 100 }).push).toEqual({ x: 0, y: 0 })
  })

  it('pulls the middle along behind a finger that goes further, so turning round is a short swipe', () => {
    const far = dragTo(MIDDLE, { x: 300, y: 100 })
    expect(far.push).toEqual({ x: 1, y: 0 })
    expect(far.middle).toEqual({ x: 254, y: 100 })
    expect(dragTo(far.middle, { x: 231, y: 100 }).push.x).toBe(-0.5)
  })

  it('is no quicker on a diagonal with two keys down', () => {
    const push = pushOf(1, 1)
    expect(Math.hypot(push.x, push.y)).toBeCloseTo(1)
    expect(pushOf(0.3, 0)).toEqual({ x: 0.3, y: 0 })
  })

  it('looks further ahead in a bigger field, where the dog runs faster', () => {
    const dog = { x: 50, y: 300 }
    expect(wantFor({ x: 1, y: 0 }, dog, makeField(10)).x).toBe(86)
    expect(wantFor({ x: 1, y: 0 }, dog, makeField(300)).x).toBeGreaterThan(98)
  })
})
