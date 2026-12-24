import type { BodyId, TrackDimensions } from '@ld/skirting-board-gp-core'
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

/** A side view, nose to +x: `x` in halves of the car's length, `y` in metres from the road. */
type Side = readonly (readonly [number, number])[]

interface Shape {
  hull: Side
  cabin: Side | null
  /** The painted top the number sits on: its middle, its length in halves of the car's, and its height. */
  top: { x: number, length: number, y: number }
  /** Painted extras as boxes: `x0, x1` in halves of the length, `z0, z1` in halves of the width. */
  extras?: readonly { x: readonly [number, number], y: readonly [number, number], z: readonly [number, number] }[]
}

/** The shapes the player's own car can take. All fit the same space on the road, so none is quicker or gets stuck. */
const SHAPES: Record<BodyId, Shape> = {
  racer: {
    hull: [[-1, 0.014], [1, 0.014], [1, 0.034], [0.55, 0.046], [-0.7, 0.05], [-1, 0.046]],
    cabin: [[-0.55, 0.046], [0.3, 0.046], [0.05, 0.081], [-0.45, 0.081]],
    top: { x: -0.2, length: 0.42, y: 0.083 },
  },
  hatch: {
    hull: [[-1, 0.014], [1, 0.014], [1, 0.042], [0.5, 0.052], [-1, 0.054]],
    cabin: [[-0.98, 0.05], [0.42, 0.05], [0.16, 0.081], [-0.82, 0.081]],
    top: { x: -0.33, length: 0.84, y: 0.083 },
  },
  roadster: {
    hull: [[-1, 0.014], [1, 0.014], [1, 0.032], [0.6, 0.05], [0.1, 0.054], [-0.62, 0.056], [-1, 0.044]],
    cabin: [[-0.02, 0.05], [0.12, 0.05], [0.0, 0.074], [-0.05, 0.074]],
    top: { x: 0.45, length: 0.4, y: 0.053 },
    extras: [{ x: [-0.52, -0.3], y: [0.05, 0.076], z: [-0.6, -0.1] }, { x: [-0.52, -0.3], y: [0.05, 0.076], z: [0.1, 0.6] }],
  },
  pickup: {
    hull: [[-1, 0.016], [1, 0.016], [1, 0.044], [0.55, 0.052], [-1, 0.05]],
    cabin: [[-0.12, 0.048], [0.5, 0.048], [0.32, 0.081], [-0.12, 0.081]],
    top: { x: 0.1, length: 0.42, y: 0.083 },
    extras: [{ x: [-1, -0.14], y: [0.05, 0.063], z: [-0.98, -0.84] }, { x: [-1, -0.14], y: [0.05, 0.063], z: [0.84, 0.98] }, { x: [-1, -0.94], y: [0.05, 0.063], z: [-0.98, 0.98] }],
  },
  wedge: {
    hull: [[-1, 0.012], [1, 0.012], [1, 0.02], [-0.1, 0.052], [-1, 0.05]],
    cabin: [[-0.45, 0.046], [0.25, 0.04], [-0.1, 0.07], [-0.4, 0.07]],
    top: { x: -0.25, length: 0.28, y: 0.072 },
    extras: [{ x: [-1, -0.82], y: [0.076, 0.08], z: [-1, 1] }, { x: [-0.95, -0.88], y: [0.048, 0.077], z: [-0.8, -0.7] }, { x: [-0.95, -0.88], y: [0.048, 0.077], z: [0.7, 0.8] }],
  },
  float: {
    hull: [[-1, 0.018], [1, 0.018], [1, 0.036], [-1, 0.036]],
    cabin: [[0.42, 0.034], [0.98, 0.034], [0.9, 0.079], [0.42, 0.079]],
    top: { x: 0, length: 1.9, y: 0.083 },
    extras: [
      { x: [-0.95, 0.3], y: [0.036, 0.056], z: [-0.86, 0.86] },
      { x: [-0.98, -0.92], y: [0.036, 0.081], z: [-0.9, -0.8] },
      { x: [-0.98, -0.92], y: [0.036, 0.081], z: [0.8, 0.9] },
    ],
  },
  engine: {
    hull: [[-1, 0.014], [1, 0.014], [1, 0.058], [-1, 0.066]],
    cabin: [[0.3, 0.056], [0.99, 0.056], [0.9, 0.081], [0.3, 0.081]],
    top: { x: 0.6, length: 0.56, y: 0.083 },
    extras: [
      { x: [-0.98, 0.5], y: [0.082, 0.087], z: [-0.5, -0.38] },
      { x: [-0.98, 0.5], y: [0.082, 0.087], z: [-0.04, 0.08] },
      ...[-0.9, -0.65, -0.4, -0.15, 0.1].map(x => ({ x: [x, x + 0.05] as const, y: [0.082, 0.087] as const, z: [-0.42, 0.02] as const })),
      { x: [-0.9, -0.82], y: [0.066, 0.083], z: [-0.5, 0.08] },
    ],
  },
  camper: {
    hull: [[-1, 0.014], [1, 0.014], [1, 0.046], [0.9, 0.054], [-1, 0.054]],
    cabin: [[-0.95, 0.052], [0.93, 0.052], [0.7, 0.081], [-0.95, 0.081]],
    top: { x: 0.33, length: 0.72, y: 0.083 },
    extras: [
      { x: [-0.93, -0.06], y: [0.08, 0.092], z: [-0.7, 0.7] },
      { x: [0.94, 1], y: [0.014, 0.026], z: [-1, 1] },
    ],
  },
  bus: {
    hull: [[-1, 0.014], [1, 0.014], [1, 0.044], [-1, 0.044]],
    cabin: [[-0.98, 0.042], [0.98, 0.042], [0.98, 0.076], [-0.98, 0.076]],
    top: { x: 0, length: 1.98, y: 0.085 },
    extras: [
      { x: [-1, 1], y: [0.054, 0.062], z: [-0.98, 0.98] },
      { x: [-1, 1], y: [0.074, 0.083], z: [-0.98, 0.98] },
      { x: [-1, -0.8], y: [0.044, 0.083], z: [-0.98, 0.98] },
    ],
  },
  dragster: {
    hull: [[-1, 0.014], [1, 0.012], [1, 0.02], [0.1, 0.034], [-0.35, 0.05], [-1, 0.052]],
    cabin: [[-0.42, 0.048], [-0.02, 0.036], [-0.2, 0.068], [-0.4, 0.068]],
    top: { x: -0.64, length: 0.36, y: 0.055 },
    extras: [
      { x: [-1, -0.8], y: [0.078, 0.083], z: [-1, 1] },
      { x: [-0.94, -0.88], y: [0.05, 0.079], z: [-0.7, -0.6] },
      { x: [-0.94, -0.88], y: [0.05, 0.079], z: [0.6, 0.7] },
      { x: [0.88, 1], y: [0.012, 0.018], z: [-1, 1] },
      { x: [0.06, 0.3], y: [0.026, 0.056], z: [-0.34, 0.34] },
    ],
  },
  bubble: {
    hull: [[-0.96, 0.014], [0.96, 0.014], [1, 0.03], [0.76, 0.05], [-0.76, 0.05], [-1, 0.03]],
    cabin: [[-0.74, 0.048], [0.74, 0.048], [0.56, 0.068], [0.26, 0.082], [-0.26, 0.082], [-0.56, 0.068]],
    top: { x: 0, length: 0.4, y: 0.084 },
  },
  rocket: {
    hull: [[-0.92, 0.018], [0.6, 0.016], [1, 0.036], [0.6, 0.056], [-0.8, 0.062], [-0.92, 0.056]],
    cabin: [[0.02, 0.054], [0.42, 0.052], [0.26, 0.078], [0.08, 0.078]],
    top: { x: -0.36, length: 0.56, y: 0.066 },
    extras: [
      { x: [-1, -0.7], y: [0.06, 0.088], z: [-0.07, 0.07] },
      { x: [-1, -0.62], y: [0.034, 0.04], z: [-1, 1] },
      { x: [-1, -0.92], y: [0.024, 0.05], z: [-0.4, 0.4] },
    ],
  },
  cup: {
    hull: [[-1, 0.014], [1, 0.014], [1, 0.03], [0.92, 0.034], [-0.92, 0.034], [-1, 0.03]],
    cabin: null,
    top: { x: 0, length: 0.94, y: 0.084 },
    extras: [
      { x: [-0.14, 0.14], y: [0.034, 0.048], z: [-0.24, 0.24] },
      { x: [-0.32, 0.32], y: [0.047, 0.057], z: [-0.5, 0.5] },
      { x: [-0.47, 0.47], y: [0.056, 0.083], z: [-0.72, 0.72] },
      ...[-1, 1].flatMap(side => [
        { x: [Math.min(side * 0.47, side * 0.74), Math.max(side * 0.47, side * 0.74)] as const, y: [0.076, 0.081] as const, z: [-0.12, 0.12] as const },
        { x: [Math.min(side * 0.47, side * 0.74), Math.max(side * 0.47, side * 0.74)] as const, y: [0.058, 0.063] as const, z: [-0.12, 0.12] as const },
        { x: [Math.min(side * 0.68, side * 0.74), Math.max(side * 0.68, side * 0.74)] as const, y: [0.058, 0.081] as const, z: [-0.12, 0.12] as const },
      ]),
    ],
  },
}

function shell(points: Side, half: number, width: number, bevel: number): THREE.BufferGeometry {
  const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x * half, y)))
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: width - 2 * bevel, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel * 0.6, bevelSegments: 1, curveSegments: 1 })
  geometry.translate(0, 0, -(width - 2 * bevel) / 2)
  return geometry
}

function slab(half: number, side: number, { x, y, z }: NonNullable<Shape['extras']>[number]): THREE.BufferGeometry {
  const geometry = new THREE.BoxGeometry((x[1] - x[0]) * half, y[1] - y[0], (z[1] - z[0]) * side)
  geometry.translate((x[0] + x[1]) / 2 * half, (y[0] + y[1]) / 2, (z[0] + z[1]) / 2 * side)
  return geometry.toNonIndexed()
}

export interface BodyParts {
  /** Painted in the car's colour. */
  hull: THREE.BufferGeometry
  glass: THREE.BufferGeometry
  /** Where the number goes: along the car, and up from the road. */
  number: { x: number, y: number }
}

export function buildBody(id: BodyId, track: TrackDimensions): BodyParts {
  const { hull, cabin, top, extras = [] } = SHAPES[id]
  const { length, width } = track.car
  const half = length / 2
  const roof = new THREE.BoxGeometry(top.length * half, 0.006, width * 0.7)
  roof.translate(top.x * half, top.y, 0)
  const painted = [shell(hull, half, width, 0.008), roof.toNonIndexed(), ...extras.map(extra => slab(half, width / 2, extra))]
  return {
    hull: mergeGeometries(painted),
    glass: cabin ? shell(cabin, half, width * 0.84, 0.006) : new THREE.BufferGeometry(),
    number: { x: top.x * half, y: top.y + 0.0045 },
  }
}

/** A body seen from the side, as points in a box 100 wide and 45 high: for the garage's buttons. */
export function bodySide(id: BodyId): { hull: string, cabin: string | null, extras: string[] } {
  const place = ([x, y]: readonly [number, number]) => `${Math.round(500 + x * 480) / 10},${Math.round(420 - y * 4200) / 10}`
  const { hull, cabin, extras = [] } = SHAPES[id]
  return {
    hull: hull.map(place).join(' '),
    cabin: cabin ? cabin.map(place).join(' ') : null,
    extras: extras.map(({ x, y }) => ([[x[0], y[0]], [x[1], y[0]], [x[1], y[1]], [x[0], y[1]]] as const).map(place).join(' ')),
  }
}
