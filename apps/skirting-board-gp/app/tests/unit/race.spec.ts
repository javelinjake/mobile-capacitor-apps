import { DEFAULT_BALANCE as BALANCE, buildRoute, carRate, LAYOUTS, newSave, pointAt, settle, TRACK } from '@ld/skirting-board-gp-core'
import { describe, expect, it } from 'vitest'
import { fieldPoses } from '@/lib/race/field'
import { blendFit, dropHeight, revealMix } from '@/lib/race/view'
import { carClass, carNumber, ROSTER } from '@/lib/roster'

const LAP = BALANCE.lapWork
const NO_TURBO = { speed: 3, leftMs: 0 }

describe('a new track', () => {
  it('draws its line, then is laid at once: nothing is ever faded', () => {
    expect(revealMix(0)).toEqual({ trace: 0, laid: false, blend: 0 })
    expect(revealMix(0.5)).toMatchObject({ laid: false })
    expect(revealMix(0.5).trace).toBeGreaterThan(0.5)
    expect(revealMix(1)).toEqual({ trace: 1, laid: true, blend: 1 })
    expect(revealMix(7)).toEqual(revealMix(1))
  })

  it('moves the view from the old track to the new', () => {
    const from = { midX: 0, midY: 0, unitsPerPx: 0.01 }
    const to = { midX: 2, midY: -1, unitsPerPx: 0.03 }
    expect(blendFit(from, to, 0)).toEqual(from)
    expect(blendFit(from, to, 1)).toEqual(to)
    expect(blendFit(from, to, 0.5).unitsPerPx).toBeCloseTo(0.02)
  })

  it('drops a new car onto the road and leaves it there', () => {
    expect(dropHeight(0)).toBeCloseTo(0.6)
    expect(dropHeight(100)).toBeLessThan(0.6)
    for (let ms = 0; ms < 420; ms += 10)
      expect(dropHeight(ms)).toBeGreaterThanOrEqual(0)
    expect(dropHeight(420)).toBe(0)
  })
})

describe('field on the track', () => {
  const route = buildRoute(LAYOUTS.bedroom)

  it('places each car by its share of the lap, carried on at its rate', () => {
    const snapshot = { phases: [0, LAP / 2], rates: [450, 300], lapWork: LAP, at: 1000, turbo: NO_TURBO }
    const [first, second] = fieldPoses(snapshot, 1000, route, TRACK)
    const start = pointAt(route, 0)
    const half = pointAt(route, route.length / 2)
    expect(Math.hypot(first!.x - start.x, first!.z - start.z)).toBeCloseTo(TRACK.laneOffset, 3)
    expect(Math.hypot(second!.x - half.x, second!.z - half.z)).toBeCloseTo(TRACK.laneOffset, 3)
    // Four seconds on, the first car is half a lap round.
    const later = fieldPoses(snapshot, 5000, route, TRACK)[0]!
    expect(Math.hypot(later.x - half.x, later.z - half.z)).toBeCloseTo(TRACK.laneOffset, 3)
  })

  it('draws cars exactly where the rules will put them, through a turbo and out the other side', () => {
    const before = { ...newSave(BALANCE, 1).economy, turbo: { charge: 0, leftMs: 300 } }
    const snapshot = (economy: typeof before, at: number) => ({
      phases: economy.phase,
      rates: economy.phase.map((_, slot) => carRate(economy, BALANCE, slot)),
      lapWork: LAP,
      at,
      turbo: { speed: BALANCE.turbo.speed, leftMs: economy.turbo.leftMs },
    })
    const predicted = fieldPoses(snapshot(before, 0), 1000, route, TRACK)[0]!
    const settled = fieldPoses(snapshot(settle(before, BALANCE, 1000).state, 1000), 1000, route, TRACK)[0]!
    expect(predicted.x).toBeCloseTo(settled.x, 6)
    expect(predicted.z).toBeCloseTo(settled.z, 6)
  })
})

describe('roster', () => {
  it('gives each slot its number for good, sprinters on even slots', () => {
    expect(ROSTER).toHaveLength(20)
    expect(new Set(ROSTER).size).toBe(20)
    expect(carNumber(0)).toBe('04')
    expect(carClass(0)).toBe('Sprinter')
    expect(carClass(1)).toBe('Cruiser')
  })
})
