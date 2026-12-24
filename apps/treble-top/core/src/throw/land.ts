import type { Point } from '../board/types'
import type { Flick } from './types'
import { THROW } from '../numbers'
import { weightOf } from './flick'

/** What the mats and the landlord do to a dart in the air. 1 leaves a thing as it is. */
export interface Steadiness { wander: number, side: number, up: number }
export const ORDINARY: Steadiness = { wander: 1, side: 1, up: 1 }

/**
 * Where a flick lands. A perfect one is on the sight, give or take a few millimetres. `random` gives numbers from 0 to 1.
 */
export function land(aim: Point, flick: Flick, random: () => number, steadiness: Steadiness = ORDINARY): Point {
  const power = Math.min(THROW.mostPower, Math.max(-THROW.mostPower, weightOf(flick) * THROW.powerCurve))
  // Three rolls added together are mostly near the middle, the way real throws are.
  const wander = () => (random() + random() + random() - 1.5) * THROW.wanderSpread * THROW.wander * steadiness.wander
  const x = flick.angle * THROW.sidePerRadian + flick.bend * THROW.sidePerBend + wander()
  const y = -power * THROW.upPerPower + wander()
  return { x: aim.x + x * steadiness.side, y: aim.y + y * steadiness.up }
}

export function toTheHundredth(point: Point): Point {
  const round = (value: number) => Math.round(value * THROW.roundTo) / THROW.roundTo
  return { x: round(point.x), y: round(point.y) }
}
