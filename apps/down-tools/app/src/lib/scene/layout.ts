import type { CrewId } from '@ld/down-tools-core'

/**
 * Where everything stands, in the scene's own units: a course of ground is 0.35 tall, and he is about one and a half.
 * x is across, y is up (the lawn is 0) and z is towards the viewer (the ground is cut away at 0). `art/above.py` and
 * `art/bits.py` are made to the same numbers.
 */
export const COURSE = 0.35

export interface Shaft { left: number, right: number, back: number }

export const SHAFT: Shaft = { left: -1.4, right: 1.4, back: -2.8 }
export const DAVES: Shaft = { left: 1.7, right: 2.8, back: -1.5 }

/** Where each of the crew works. `turn` is in radians: 0 looks at the viewer. */
export const SPOTS: Record<CrewId, { x: number, z: number, turn: number }> = {
  mole: { x: -0.5, z: -0.35, turn: 0 },
  dogs: { x: 1.06, z: -0.36, turn: -0.75 },
  nan: { x: -1.02, z: -0.5, turn: 0.45 },
  vac: { x: 0.1, z: -0.5, turn: 0 },
  kev: { x: -0.98, z: -1.42, turn: 0.35 },
  digger: { x: 0.92, z: -1.55, turn: -0.62 },
  pile: { x: 1.08, z: -2.4, turn: -0.25 },
  auger: { x: -1.06, z: -2.35, turn: 0.2 },
  laser: { x: 0.52, z: -2.2, turn: 0 },
  maureen: { x: 0, z: -2.5, turn: 0 },
}

/** Where he works when nobody has tapped anywhere. */
export const HIS_SPOT = { x: 0.05, z: -1.0 }
/** As far as he goes to dig where you tap. */
export const HIS_REACH = { left: -0.75, right: 0.75, near: -0.62, far: -1.5 }

/** The rope with the bucket on. */
export const LIFT = { x: -1.05, z: -0.95, wheel: 2.06 }

/** A lantern on the back wall every this many courses, left and right in turn. */
export const LANTERN_EVERY = 7
export const LANTERN_X = 1.02
/** Pit props every this many. */
export const PROPS_EVERY = 9

/** The gap in the back wall that a place is seen through: half its width, and its height. */
export const GAP = { half: 1.12, high: 2.05 }

/** The top of a course, where its surface is before it is dug. */
export function topOf(course: number): number {
  return -course * COURSE
}
