import type { Route, TrackDimensions } from '@ld/skirting-board-gp-core'
import type { CarPose } from './cars'
import { offsetPoint, pointAt } from '@ld/skirting-board-gp-core'

/** What the race is drawn from: the last settled state, and when it was settled on the render clock. */
export interface FieldSnapshot {
  /** Each car's progress round the lap in work units. */
  phases: readonly number[]
  /** Each car's work a millisecond, without turbo. */
  rates: readonly number[]
  lapWork: number
  /** Render-clock time of the settlement, so cars move on smoothly between settlements. */
  at: number
  /** The turbo running at the settlement: how much faster, and for how many milliseconds more. */
  turbo: { speed: number, leftMs: number }
}

/** Bank on the tightest bend, in radians (5°), scaled down for gentler ones. */
const MAX_BANK = (5 * Math.PI) / 180

/** How far a car leans on a bend of this curvature. */
export function bankAt(curvature: number, track: TrackDimensions): number {
  return Math.max(-MAX_BANK, Math.min(MAX_BANK, curvature * track.minRadius * MAX_BANK))
}

/**
 * Where each car is drawn at render time `now`: its settled progress carried on at its rate (and the turbo's, for as
 * long as it lasts, so a car never jumps back when it ends), placed on the route as a fraction of the lap. The
 * prediction never pays anything; the next settlement replaces it. Even slots run in one lane and odd slots (slower)
 * in the other, so faster cars pass without touching.
 */
export function fieldPoses(snapshot: FieldSnapshot, now: number, route: Route, track: TrackDimensions): CarPose[] {
  const elapsed = Math.max(0, now - snapshot.at)
  const { speed, leftMs } = snapshot.turbo
  const work = elapsed + Math.min(elapsed, leftMs) * (speed - 1)
  return snapshot.phases.map((settled, slot) => {
    const phase = settled + work * snapshot.rates[slot]!
    const point = pointAt(route, (phase % snapshot.lapWork) / snapshot.lapWork * route.length)
    const place = offsetPoint(point, slot % 2 === 0 ? -track.laneOffset : track.laneOffset)
    return {
      x: place.x,
      y: point.y,
      z: place.z,
      heading: point.heading,
      pitch: Math.atan(point.grade),
      bank: bankAt(point.curvature, track),
      travelled: (phase / snapshot.lapWork) * route.length,
    }
  })
}
