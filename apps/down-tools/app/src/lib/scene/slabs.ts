import { createRng } from '@ld/utils/random/rng'
import * as THREE from 'three'
import { COURSE, SHAFT } from './layout'

type Point = [x: number, z: number]

/** One piece of the floor: where its middle is, and its outline. */
export interface Slab {
  x: number
  z: number
  outline: Point[]
}

const WIDE = SHAFT.right - SHAFT.left
const DEEP = -SHAFT.back
/** Longest edge in the outline of a piece, so that it can bulge like the walls do. */
const STEP = 0.16
/** How far the top edge of a piece is rounded off. */
const ROUND = 0.018

/** The part of `shape` nearer to `mine` than to `other`. */
function nearer(shape: Point[], mine: Point, other: Point): Point[] {
  const middle: Point = [(mine[0] + other[0]) / 2, (mine[1] + other[1]) / 2]
  const way: Point = [other[0] - mine[0], other[1] - mine[1]]
  const side = ([x, z]: Point) => (x - middle[0]) * way[0] + (z - middle[1]) * way[1]
  return shape.flatMap((from, n) => {
    const to = shape[(n + 1) % shape.length]!
    const [a, b] = [side(from), side(to)]
    const kept: Point[] = a <= 0 ? [from] : []
    if ((a < 0 && b > 0) || (a > 0 && b < 0)) {
      const t = a / (a - b)
      kept.push([from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t])
    }
    return kept
  })
}

function centre(shape: Point[]): Point {
  let area = 0
  let x = 0
  let z = 0
  shape.forEach(([ax, az], n) => {
    const [bx, bz] = shape[(n + 1) % shape.length]!
    const cross = ax * bz - bx * az
    area += cross
    x += (ax + bx) * cross
    z += (az + bz) * cross
  })
  return [x / (3 * area), z / (3 * area)]
}

/** Breaks the floor of the shaft into `count` uneven pieces of much the same size. */
export function breakUp(count: number, seed: number): Slab[] {
  const rng = createRng(seed)
  const all: Point[] = [[SHAFT.left, SHAFT.back], [SHAFT.left, 0], [SHAFT.right, 0], [SHAFT.right, SHAFT.back]]
  let middles: Point[] = Array.from({ length: count }, () => [SHAFT.left + rng.next() * WIDE, SHAFT.back + rng.next() * DEEP])
  let shapes: Point[][] = []
  // Moving each to the middle of what it got, a couple of times, evens them out and leaves them looking broken.
  for (let round = 0; round < 4; round++) {
    shapes = middles.map((mine, n) => middles.reduce((shape, other, m) => m === n ? shape : nearer(shape, mine, other), all))
    if (round < 3)
      middles = shapes.map(centre)
  }
  return shapes.map((outline) => {
    const [x, z] = centre(outline)
    return { x, z, outline }
  })
}

/**
 * The pieces as one shape, a course deep with its top at nought. `aCell` says which piece a corner belongs to and where
 * the middle of that piece is, so the shader can crack it and take it away.
 */
export function slabsGeometry(slabs: readonly Slab[]): THREE.BufferGeometry {
  const places: number[] = []
  const ways: number[] = []
  const cells: number[] = []
  const order: number[] = []

  slabs.forEach((slab, which) => {
    const corner = (x: number, y: number, z: number, way: readonly number[]) => {
      places.push(x, y, z)
      ways.push(way[0]!, way[1]!, way[2]!)
      cells.push(which, slab.x, slab.z)
      return places.length / 3 - 1
    }
    const rim = slab.outline.flatMap((from, n): Point[] => {
      const to = slab.outline[(n + 1) % slab.outline.length]!
      const steps = Math.max(1, Math.ceil(Math.hypot(to[0] - from[0], to[1] - from[1]) / STEP))
      return Array.from({ length: steps }, (_, k) => [from[0] + (to[0] - from[0]) * k / steps, from[1] + (to[1] - from[1]) * k / steps])
    })
    const inset = ([x, z]: Point, by: number): Point => {
      const far = Math.hypot(x - slab.x, z - slab.z) || 1
      return [x + (slab.x - x) / far * by, z + (slab.z - z) / far * by]
    }
    const up = [0, 1, 0] as const
    const ring = (by: (at: Point) => Point) => rim.map((at) => {
      const [x, z] = by(at)
      return corner(x, 0, z, up)
    })
    const middle = corner(slab.x, 0, slab.z, up)
    const inner = ring(([x, z]) => [slab.x + (x - slab.x) * 0.5, slab.z + (z - slab.z) * 0.5])
    const outer = ring(at => inset(at, ROUND))
    rim.forEach((_, n) => {
      const m = (n + 1) % rim.length
      order.push(middle, inner[n]!, inner[m]!)
      order.push(inner[n]!, outer[n]!, outer[m]!, inner[n]!, outer[m]!, inner[m]!)
    })

    // The sides, each with its own corners so that they stay crisp: the rounded edge, then two rows down.
    rim.forEach((from, n) => {
      const to = rim[(n + 1) % rim.length]!
      const long = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1
      const out = [-(to[1] - from[1]) / long, 0, (to[0] - from[0]) / long] as const
      const turned = (x: number, z: number) => x * (from[0] - slab.x) + z * (from[1] - slab.z) < 0 ? -1 : 1
      const sign = turned(out[0], out[2])
      const way = [out[0] * sign, 0, out[2] * sign] as const
      const edge = [way[0] * 0.7, 0.7, way[2] * 0.7] as const
      const rows = [[ROUND, 0, edge], [0, -ROUND, edge], [0, -COURSE / 2, way], [0, -COURSE * 1.05, way]] as const
      const made = rows.map(([by, y, facing]) => {
        const a = inset(from, by)
        const b = inset(to, by)
        return [corner(a[0], y, a[1], facing), corner(b[0], y, b[1], facing)] as const
      })
      for (let row = 0; row + 1 < made.length; row++) {
        const [a, b] = made[row]!
        const [c, d] = made[row + 1]!
        order.push(a, c, b, b, c, d)
      }
    })
  })

  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(places, 3))
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(ways, 3))
  geometry.setAttribute('aCell', new THREE.Float32BufferAttribute(cells, 3))
  geometry.setIndex(facing(places, ways, order))
  return geometry
}

/** Turns round any triangle that is wound the wrong way for the side it is meant to be seen from. */
function facing(places: number[], ways: number[], order: number[]): number[] {
  const at = (from: number[], n: number) => new THREE.Vector3(from[n * 3], from[n * 3 + 1], from[n * 3 + 2])
  const turned: number[] = []
  for (let n = 0; n < order.length; n += 3) {
    const [a, b, c] = [order[n]!, order[n + 1]!, order[n + 2]!]
    const [p, q, r] = [at(places, a), at(places, b), at(places, c)]
    const face = q.sub(p).cross(r.sub(p))
    turned.push(a, ...(face.dot(at(ways, a)) < 0 ? [c, b] : [b, c]))
  }
  return turned
}
