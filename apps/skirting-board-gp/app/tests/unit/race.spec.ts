import type { Fit } from '@/lib/race/view'
import { buildRoute, floorsFor, HOUSE, LAYOUTS, pointAt, TRACK } from '@ld/skirting-board-gp-core'
import { describe, expect, it } from 'vitest'
import { fieldPoses, pitLaneFor } from '@/lib/race/field'
import { CameraView, revealMix, ZOOM } from '@/lib/race/view'
import { carClass, carNumber, ROSTER } from '@/lib/roster'

const FIT: Fit = { midX: 0, midY: 0, halfX: 2, halfY: 1, unitsPerPx: 0.01 }

describe('camera view', () => {
  it('keeps the point under the fingers still while pinching', () => {
    const view = new CameraView()
    const offset = { x: 80, y: -40 }
    const before = { x: view.panX + offset.x * FIT.unitsPerPx / view.zoom, y: view.panY - offset.y * FIT.unitsPerPx / view.zoom }
    view.pinch(1.5, offset.x, offset.y, FIT)
    const after = { x: view.panX + offset.x * FIT.unitsPerPx / view.zoom, y: view.panY - offset.y * FIT.unitsPerPx / view.zoom }
    expect(view.zoom).toBeCloseTo(1.5)
    expect(after.x).toBeCloseTo(before.x)
    expect(after.y).toBeCloseTo(before.y)
  })

  it('zooms only between 0.75 and 2.2 times the room fit', () => {
    const view = new CameraView()
    view.pinch(10, 0, 0, FIT)
    expect(view.zoom).toBe(ZOOM.max)
    view.pinch(0.01, 0, 0, FIT)
    expect(view.zoom).toBe(ZOOM.min)
  })

  it('pans with a drag, stays over the track, and a drag ends a follow', () => {
    const view = new CameraView()
    view.startFollowing(3)
    view.drag(-50, 20, FIT)
    expect(view.follow).toBeNull()
    expect(view.panX).toBeCloseTo(0.5)
    expect(view.panY).toBeCloseTo(0.2)
    view.drag(-100_000, -100_000, FIT)
    expect(view.panX).toBe(FIT.halfX)
    expect(view.panY).toBe(-FIT.halfY)
  })

  it('eases to a followed car and back home, or jumps there with reduced motion', () => {
    const view = new CameraView()
    view.startFollowing(0)
    view.aim(1, 0.5)
    expect(view.step(0.016)).toBe(true)
    expect(view.panX).toBeGreaterThan(0)
    expect(view.panX).toBeLessThan(1)
    for (let frame = 0; frame < 200 && view.step(0.016); frame++);
    expect(view.panX).toBe(1)
    expect(view.zoom).toBe(ZOOM.follow)

    view.snap = true
    view.home()
    expect(view.step(0.016)).toBe(false)
    expect([view.zoom, view.panX, view.panY]).toEqual([1, 0, 0])
  })
})

describe('room reveal', () => {
  it('fades the old route, draws the new line, then fills the new track', () => {
    expect(revealMix(0)).toEqual({ old: 1, trace: 0, traceOpacity: 1, track: 0, blend: 0 })
    const middle = revealMix(0.5)
    expect(middle.old).toBe(0)
    expect(middle.trace).toBeGreaterThan(0.5)
    expect(middle.track).toBeGreaterThan(0)
    expect(middle.track).toBeLessThan(0.2)
    expect(revealMix(1)).toEqual({ old: 0, trace: 1, traceOpacity: 0, track: 1, blend: 1 })
    expect(revealMix(7)).toEqual(revealMix(1))
  })
})

describe('field on the track', () => {
  const route = buildRoute(LAYOUTS.bedroom)
  const pit = pitLaneFor(route, floorsFor('bedroom', HOUSE), TRACK)

  it('places each car by its share of the lap, carried on at its rate', () => {
    const snapshot = { phases: [0, 1_800_000], rates: [300, 200], lapWork: 3_600_000, at: 1000 }
    const [first, second] = fieldPoses(snapshot, 1000, route, TRACK, pit)
    const start = pointAt(route, 0)
    const half = pointAt(route, route.length / 2)
    expect(Math.hypot(first!.x - start.x, first!.z - start.z)).toBeCloseTo(TRACK.laneOffset, 3)
    expect(Math.hypot(second!.x - half.x, second!.z - half.z)).toBeCloseTo(TRACK.laneOffset, 3)

    // Six seconds on, the sprinter is half a lap round.
    const later = fieldPoses(snapshot, 7000, route, TRACK, pit)[0]!
    expect(Math.hypot(later.x - half.x, later.z - half.z)).toBeCloseTo(TRACK.laneOffset, 3)
  })

  it('queues cars still in the pit lane beside the start line, off the road', () => {
    const snapshot = { phases: [0, -170_000, -340_000], rates: [300, 200, 300], lapWork: 3_600_000, at: 0 }
    const poses = fieldPoses(snapshot, 0, route, TRACK, pit)
    for (const queued of poses.slice(1)) {
      let nearest = Number.POSITIVE_INFINITY
      for (let s = 0; s < route.length; s += 0.01) {
        const point = pointAt(route, s)
        nearest = Math.min(nearest, Math.hypot(point.x - queued.x, point.z - queued.z))
      }
      expect(nearest).toBeGreaterThan(TRACK.halfWidth + TRACK.rail.width)
    }
    expect(poses[1]).not.toEqual(poses[2])
  })
})

describe('roster', () => {
  it('gives each slot its number for good, sprinters on even slots', () => {
    expect(ROSTER).toHaveLength(20)
    expect(new Set(ROSTER).size).toBe(20)
    expect(carNumber(0)).toBe('04')
    expect(carNumber(1)).toBe('17')
    expect(carClass(0)).toBe('Sprinter')
    expect(carClass(1)).toBe('Cruiser')
  })
})
