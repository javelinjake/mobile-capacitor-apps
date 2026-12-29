import { PLATE_M, STUD_M } from '@ld/brick-car-core'
import * as THREE from 'three'
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js'

/** What a surface is made of. `body` takes the piece's own colour; the rest are the same on every car. */
export type Slot = 'body' | 'glass' | 'metal' | 'dark' | 'lamp' | 'tail' | 'fire' | 'light'

/** A bit of a part's picture: triangles in the part's own frame, from its lowest corner, in metres. */
export interface Piece {
  slot: Slot
  position: Float32Array
  normal: Float32Array
}

export const S = STUD_M
export const P = PLATE_M
/** Real bricks have softened edges, and it is the light catching them that makes a brick look like one. */
export const BEVEL = 0.0035
/** A hair of space round every piece, so the join between two of the same colour can be seen. */
export const GAP = 0.0004
const CREASE = 0.6

/** Turns a three.js geometry into a plain piece, smoothing curves and keeping real edges sharp. */
export function toPiece(slot: Slot, geometry: THREE.BufferGeometry, smooth = true): Piece {
  const flat = geometry.index ? geometry.toNonIndexed() : geometry
  const done = smooth ? toCreasedNormals(flat, CREASE) : flat
  const piece = { slot, position: Float32Array.from(done.getAttribute('position').array), normal: Float32Array.from(done.getAttribute('normal').array) }
  geometry.dispose()
  flat.dispose()
  done.dispose()
  return piece
}

/** A box with softened edges. The bevels share the faces' normals, so they shade like a rounded edge for 44 triangles. */
export function bevelBox(slot: Slot, min: readonly [number, number, number], max: readonly [number, number, number], bevel = BEVEL): Piece {
  const half = [0, 1, 2].map(axis => (max[axis]! - min[axis]!) / 2)
  const centre = [0, 1, 2].map(axis => (max[axis]! + min[axis]!) / 2)
  const b = Math.min(bevel, ...half.map(value => value * 0.45))
  const position: number[] = []
  const normal: number[] = []
  /** A corner of the box as seen by the face on `axis`: out to the face, and in by the bevel the other two ways. */
  const vertex = (signs: readonly number[], axis: number) => {
    for (let i = 0; i < 3; i++) {
      position.push(centre[i]! + signs[i]! * (half[i]! - (i === axis ? 0 : b)))
      normal.push(i === axis ? signs[i]! : 0)
    }
  }
  const triangle = (list: Array<readonly [readonly number[], number]>, outward: readonly number[]) => {
    const at = position.length
    for (const [signs, axis] of list)
      vertex(signs, axis)
    const [ax, ay, az, bx, by, bz, cx, cy, cz] = position.slice(at) as [number, number, number, number, number, number, number, number, number]
    const facing = new THREE.Vector3(bx - ax, by - ay, bz - az).cross(new THREE.Vector3(cx - ax, cy - ay, cz - az)).dot(new THREE.Vector3(...(outward as [number, number, number])))
    if (facing < 0) {
      for (const array of [position, normal]) {
        const second = array.slice(at + 3, at + 6)
        array.splice(at + 3, 3, ...array.slice(at + 6, at + 9))
        array.splice(at + 6, 3, ...second)
      }
    }
  }
  const with3 = (a: number, va: number, c: number, vc: number, d: number, vd: number) => {
    const signs = [0, 0, 0]
    signs[a] = va
    signs[c] = vc
    signs[d] = vd
    return signs
  }
  for (let axis = 0; axis < 3; axis++) {
    const [u, v] = [(axis + 1) % 3, (axis + 2) % 3] as const
    for (const side of [-1, 1]) {
      const at = (su: number, sv: number) => [with3(axis, side, u, su, v, sv), axis] as const
      const out = with3(axis, side, u, 0, v, 0)
      triangle([at(-1, -1), at(1, -1), at(1, 1)], out)
      triangle([at(-1, -1), at(1, 1), at(-1, 1)], out)
      // The bevel between this face and the next one round, once per pair.
      for (const other of [-1, 1]) {
        const a = (sv: number, on: number) => [with3(axis, side, u, other, v, sv), on] as const
        const edge = with3(axis, side, u, other, v, 0)
        triangle([a(-1, axis), a(1, axis), a(1, u)], edge)
        triangle([a(-1, axis), a(1, u), a(-1, u)], edge)
      }
    }
  }
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const signs = [sx, sy, sz]
        triangle([[signs, 0], [signs, 1], [signs, 2]], signs)
      }
    }
  }
  return { slot, position: new Float32Array(position), normal: new Float32Array(normal) }
}

/** A box given in studs and plates, inset by the gap. */
export function cellBox(slot: Slot, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, bevel = BEVEL): Piece {
  return bevelBox(slot, [x0 * S + GAP, y0 * P + GAP, z0 * S + GAP], [x1 * S - GAP, y1 * P - GAP, z1 * S - GAP], bevel)
}

type Point = readonly [number, number]

function extrude(points: readonly Point[], depth: number, bevel: number, holes: ReadonlyArray<readonly Point[]> = []) {
  const shape = new THREE.Shape(points.map(([u, v]) => new THREE.Vector2(u, v)))
  for (const hole of holes)
    shape.holes.push(new THREE.Path(hole.map(([u, v]) => new THREE.Vector2(u, v))))
  const b = Math.min(bevel, depth * 0.4)
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: Math.max(1e-4, depth - b * 2), bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 1, curveSegments: 6 })
  geometry.translate(0, 0, b)
  return geometry
}

/** A side view (z forward to back, y up, in metres) pushed out across the car from x0 to x1. */
export function acrossPrism(slot: Slot, profile: readonly Point[], x0: number, x1: number, bevel = BEVEL): Piece {
  const geometry = extrude(profile, x1 - x0, bevel)
  geometry.rotateY(-Math.PI / 2)
  geometry.translate(x1, 0, 0)
  return toPiece(slot, geometry)
}

/** A front view (x, y) pushed back from z0 to z1. */
export function alongPrism(slot: Slot, profile: readonly Point[], z0: number, z1: number, bevel = BEVEL): Piece {
  const geometry = extrude(profile, z1 - z0, bevel)
  geometry.translate(0, 0, z0)
  return toPiece(slot, geometry)
}

/** A plan view (x, z) pushed up from y0 to y1. */
export function upPrism(slot: Slot, plan: readonly Point[], y0: number, y1: number, bevel = BEVEL): Piece {
  const geometry = extrude(plan.map(([x, z]) => [x, -z] as const), y1 - y0, bevel)
  geometry.rotateX(-Math.PI / 2)
  geometry.translate(0, y0, 0)
  return toPiece(slot, geometry)
}

export type Axis = 'x' | 'y' | 'z'

/** A turned shape: `outline` is (radius, distance along the axis) from one end to the other. */
export function turned(slot: Slot, outline: readonly Point[], centre: readonly [number, number, number], axis: Axis = 'y', segments = 18): Piece {
  const geometry = new THREE.LatheGeometry(outline.map(([radius, at]) => new THREE.Vector2(Math.max(radius, 1e-5), at)), segments)
  if (axis === 'x')
    geometry.rotateZ(-Math.PI / 2)
  else if (axis === 'z')
    geometry.rotateX(Math.PI / 2)
  geometry.translate(...centre)
  return toPiece(slot, geometry)
}

/** A round bar from one end to the other along an axis, with softened rims. */
export function rod(slot: Slot, radius: number, from: number, to: number, centre: readonly [number, number, number], axis: Axis = 'y', segments = 12): Piece {
  const b = Math.min(BEVEL * 0.8, radius * 0.3, (to - from) * 0.3)
  return turned(slot, [[0, from], [radius - b, from], [radius, from + b], [radius, to - b], [radius - b, to], [0, to]], centre, axis, segments)
}

/** A bent bar through these points. */
export function tube(slot: Slot, points: ReadonlyArray<readonly [number, number, number]>, radius: number, segments = 24): Piece {
  const curve = new THREE.CatmullRomCurve3(points.map(point => new THREE.Vector3(...point)), false, 'catmullrom', 0.12)
  return toPiece(slot, new THREE.TubeGeometry(curve, segments, radius, 7, false))
}

/** A ball, or part of one squashed to fit. */
export function ball(slot: Slot, centre: readonly [number, number, number], radius: readonly [number, number, number], top = false, detail = 16): Piece {
  const geometry = new THREE.SphereGeometry(1, detail, Math.round(detail * 0.7), 0, Math.PI * 2, 0, top ? Math.PI / 2 : Math.PI)
  geometry.scale(...radius)
  geometry.computeVertexNormals()
  geometry.translate(...centre)
  return toPiece(slot, geometry)
}

/** A solid whose front and back are different rectangles: noses, scoops. Each end is [x0, x1, y0, y1, z]. */
export function taper(slot: Slot, front: readonly [number, number, number, number, number], back: readonly [number, number, number, number, number]): Piece {
  const corner = ([x0, x1, y0, y1, z]: typeof front) => [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]] as const
  const f = corner(front)
  const b = corner(back)
  const faces = [[f[0], f[3], f[2], f[1]], [b[0], b[1], b[2], b[3]], [f[0], b[0], b[3], f[3]], [f[1], f[2], b[2], b[1]], [f[3], b[3], b[2], f[2]], [f[0], f[1], b[1], b[0]]]
  const positions = faces.flatMap(([p, q, r, s]) => [p, q, r, p, r, s].flatMap(point => [...point!]))
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.computeVertexNormals()
  return toPiece(slot, geometry, false)
}

/** Points along part of an ellipse, for profiles. Angles in radians from the +u axis. */
export function arc(cu: number, cv: number, ru: number, rv: number, from: number, to: number, steps = 10): Point[] {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const angle = from + (to - from) * i / steps
    return [cu + Math.cos(angle) * ru, cv + Math.sin(angle) * rv] as const
  })
}
