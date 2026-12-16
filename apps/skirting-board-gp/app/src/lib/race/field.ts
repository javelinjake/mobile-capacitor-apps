import type { Floor, Route, TrackDimensions } from '@ld/skirting-board-gp-core'
import type { CarPose } from './cars'
import { offsetPoint, pointAt } from '@ld/skirting-board-gp-core'

/** What the race is drawn from: the last settled state, and when it was settled on the render clock. */
export interface FieldSnapshot {
  /** Each car's progress round the lap in work units; negative while queued in the pit lane. */
  phases: readonly number[]
  /** Each car's work a millisecond. */
  rates: readonly number[]
  lapWork: number
  /** Render-clock time of the settlement, so cars move on smoothly between settlements. */
  at: number
}

/** Bank on the tightest bend, in radians (5°), scaled down for gentler ones. */
const MAX_BANK = (5 * Math.PI) / 180

export interface PitLane {
  /** Lateral offset of the pit row from the centreline, at the start line. */
  offset: number
  /** Gap between queued cars, along the route. */
  spacing: number
}

/**
 * Picks the side of the start line with floor to spare for queued cars: the one whose row of four stays on a floor
 * and furthest from any other stretch of road.
 */
export function pitLaneFor(route: Route, floors: readonly Floor[], track: TrackDimensions): PitLane {
  const offset = track.halfWidth + track.rail.width + track.car.width / 2 + 0.06
  const spacing = track.car.length + 0.06
  const clearance = (side: number) => {
    let worst = Number.POSITIVE_INFINITY
    for (let queued = 1; queued <= 4; queued++) {
      const spot = offsetPoint(pointAt(route, -queued * spacing), side * offset)
      if (!floors.some(floor => spot.x > floor.x0 + 0.1 && spot.x < floor.x1 - 0.1 && spot.z > floor.z0 + 0.1 && spot.z < floor.z1 - 0.1))
        return Number.NEGATIVE_INFINITY
      for (let s = 0; s < route.length; s += 0.05) {
        const point = pointAt(route, s)
        worst = Math.min(worst, Math.hypot(point.x - spot.x, point.z - spot.z))
      }
    }
    return worst
  }
  return { offset: clearance(1) >= clearance(-1) ? offset : -offset, spacing }
}

/**
 * Where each car is drawn at render time `now`: its settled progress carried on at its rate, as a fraction of the lap
 * placed on the route. The prediction never pays anything; the next settlement replaces it. Even slots run in one
 * lane and odd slots (slower) in the other, so faster cars pass without touching. Queued cars wait in a row beside the
 * start line, nearest first.
 */
export function fieldPoses(snapshot: FieldSnapshot, now: number, route: Route, track: TrackDimensions, pit: PitLane): CarPose[] {
  const elapsed = Math.max(0, now - snapshot.at)
  let queued = 0
  return snapshot.phases.map((settled, slot) => {
    const phase = settled + elapsed * snapshot.rates[slot]!
    if (phase < 0) {
      queued++
      const spot = pointAt(route, -queued * pit.spacing)
      const place = offsetPoint(spot, pit.offset)
      return { x: place.x, y: spot.y, z: place.z, heading: spot.heading, pitch: 0, bank: 0, travelled: 0 }
    }
    const lapFraction = (phase % snapshot.lapWork) / snapshot.lapWork
    const distance = lapFraction * route.length
    const point = pointAt(route, distance)
    const lane = slot % 2 === 0 ? -track.laneOffset : track.laneOffset
    const place = offsetPoint(point, lane)
    const bank = Math.max(-MAX_BANK, Math.min(MAX_BANK, point.curvature * track.minRadius * MAX_BANK))
    return {
      x: place.x,
      y: point.y,
      z: place.z,
      heading: point.heading,
      pitch: Math.atan(point.grade),
      bank,
      travelled: (phase / snapshot.lapWork) * route.length,
    }
  })
}
