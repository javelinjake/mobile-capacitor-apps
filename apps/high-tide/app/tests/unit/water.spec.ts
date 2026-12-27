import type { Beach, Scoop, Tide } from '@ld/high-tide-core'
import { ACROSS, beachById, BEACHES, DOWN, SEA, startTide, stepTide } from '@ld/high-tide-core'
import { describe, expect, it } from 'vitest'
import { Foam } from '@/lib/drawing/real/foam'
import { crestsAt, MOST_CRESTS } from '@/lib/drawing/real/swell'
import { nothingShown, showWater } from '@/lib/drawing/shown-water'

const beach = beachById('first-paddle')!
const WALL: Scoop = { dig: false, x1: 160, y1: 392, x2: 230, y2: 392 }
const LAND = SEA * ACROSS

/** Every step of a tide, one after another. */
function* wholeTide(plan: Beach, scoops: readonly Scoop[] = []): Generator<Tide> {
  const tide = startTide(plan, scoops)
  yield tide
  while (!tide.isOver) {
    stepTide(tide)
    yield tide
  }
}

describe('the water that is shown', () => {
  it('is never on a wall it is not over, and never under one it is', () => {
    const shown = nothingShown()
    let over = 0
    for (const tide of wholeTide(beach, [WALL])) {
      const { depth } = showWater(tide, shown)
      for (let square = LAND + 3 * ACROSS; square < depth.length; square++) {
        if (tide.sand[square]! < 0.3)
          continue
        if (tide.water[square]! > 0.01) {
          over++
          expect(depth[square]).toBeCloseTo(tide.water[square]!)
        }
        else {
          expect(depth[square]).toBeLessThan(0)
        }
      }
    }
    // The last two waves do get over this one, or the test would show nothing.
    expect(over).toBeGreaterThan(20)
  })

  it('comes part of the way up a wall: as far as the water beside it stands', () => {
    const tide = startTide(beach, [])
    const wall = (SEA + 20) * ACROSS + 19
    tide.sand[wall] = 1
    tide.water[wall - 1] = 0.4
    const { solid, depth } = showWater(tide, nothingShown())
    const level = tide.ground[wall - 1]! + tide.sand[wall - 1]! + 0.4
    expect(solid[wall]! + depth[wall]!).toBeCloseTo(level)
    expect(depth[wall]).toBeLessThan(-0.5)
  })

  it('never lets the sea sink away from the sand between waves', () => {
    const shown = nothingShown()
    for (const tide of wholeTide(beach)) {
      const { depth } = showWater(tide, shown)
      for (let column = 0; column < ACROSS; column++)
        expect(depth[(SEA - 1) * ACROSS + column]).toBeGreaterThan(0)
    }
  })

  it('leaves the rules alone', () => {
    const tide = startTide(beach, [WALL])
    for (let step = 0; step < 200; step++)
      stepTide(tide)
    const before = [...tide.water, ...tide.sand, ...tide.ground]
    showWater(tide, nothingShown())
    new Foam().follow(tide)
    expect([...tide.water, ...tide.sand, ...tide.ground]).toEqual(before)
  })
})

describe('froth', () => {
  it('is made by waves, is never more than all of a square, and is gone when the tide starts again', () => {
    const foam = new Foam()
    let [least, most] = [0, 0]
    for (const tide of wholeTide(beachById('three-rocks')!)) {
      foam.follow(tide)
      least = Math.min(least, ...foam.amount)
      most = Math.max(most, ...foam.amount)
    }
    expect(least).toBe(0)
    expect(most).toBeGreaterThan(0.2)
    expect(most).toBeLessThanOrEqual(1)
    foam.follow(startTide(beach, []))
    expect(foam.amount.every(amount => amount === 0)).toBe(true)
  })
})

describe('the waves out at sea', () => {
  it('are not there before the tide is, and there are never too many to draw', () => {
    for (const plan of BEACHES) {
      expect(crestsAt(plan, 0).every(({ size }) => size === 0)).toBe(true)
      for (let step = 0; step < 1200; step += 20)
        expect(crestsAt(plan, step).length).toBeLessThanOrEqual(MOST_CRESTS)
    }
  })

  it('come towards the sand, and get there', () => {
    const nearest = (step: number) => Math.max(...crestsAt(beach, step).map(({ y }) => y), Number.NEGATIVE_INFINITY)
    expect(nearest(60)).toBeGreaterThan(nearest(40))
    const furthest = Math.max(...Array.from({ length: 200 }, (_, step) => nearest(step)))
    expect(furthest).toBeGreaterThan(SEA * 10 - 10)
    expect(furthest).toBeLessThan(DOWN * 10)
  })
})
