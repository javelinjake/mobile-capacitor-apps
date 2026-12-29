import type { BufferGeometry } from 'three'
import { BufferAttribute, CapsuleGeometry, ConeGeometry, CylinderGeometry, IcosahedronGeometry, SphereGeometry } from 'three'
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

/** The bits of a person that move on their own. The vertex shader in crowd.ts swings each about its own joint. */
export const PART = { body: 0, head: 1, legLeft: 2, legRight: 3, armLeft: 4, armRight: 5, poncho: 6, hood: 7, hat: 8 } as const
/** What each bit is painted with: one of the person's own colours, or the same on everybody. */
export const PAINT = { coat: 0, skin: 1, hair: 2, wellies: 3, trousers: 4, white: 5, dark: 6, hat: 7 } as const

function bit(shape: BufferGeometry, part: number, paint: number, x: number, y: number, z: number): BufferGeometry {
  const geometry = shape.index ? shape.toNonIndexed() : shape
  geometry.translate(x, y, z)
  geometry.deleteAttribute('uv')
  const count = geometry.getAttribute('position').count
  geometry.setAttribute('aPart', new BufferAttribute(new Float32Array(count).fill(part), 1))
  geometry.setAttribute('aPaint', new BufferAttribute(new Float32Array(count).fill(paint), 1))
  return geometry
}

/**
 * One little person about one unit tall, facing down the field: big head, round body, wellies. Everybody on the field is
 * this shape, drawn in one go; what they are wearing and doing comes with each of them.
 */
export function personShape(): BufferGeometry {
  const leg = (side: number, part: number) => [
    bit(new CylinderGeometry(0.062, 0.068, 0.2, 6, 1, true), part, PAINT.trousers, side * 0.085, 0.3, 0),
    bit(new CylinderGeometry(0.082, 0.078, 0.19, 7, 1, true), part, PAINT.wellies, side * 0.085, 0.125, 0),
    bit(new SphereGeometry(0.085, 6, 4).scale(1, 0.62, 1.5), part, PAINT.wellies, side * 0.085, 0.045, 0.035),
  ]
  const arm = (side: number, part: number) => [
    bit(new CapsuleGeometry(0.052, 0.2, 1, 5), part, PAINT.coat, side * 0.215, 0.6, 0),
    bit(new SphereGeometry(0.058, 5, 4), part, PAINT.skin, side * 0.215, 0.44, 0),
  ]
  const eye = (side: number) => [
    bit(new SphereGeometry(0.036, 5, 3), PART.head, PAINT.white, side * 0.066, 0.965, 0.138),
    bit(new SphereGeometry(0.02, 4, 3), PART.head, PAINT.dark, side * 0.064, 0.965, 0.166),
  ]
  const shapes = [
    ...leg(-1, PART.legLeft),
    ...leg(1, PART.legRight),
    bit(new CapsuleGeometry(0.155, 0.17, 2, 9), PART.body, PAINT.coat, 0, 0.575, 0),
    ...arm(-1, PART.armLeft),
    ...arm(1, PART.armRight),
    bit(new SphereGeometry(0.168, 10, 7), PART.head, PAINT.skin, 0, 0.945, 0),
    bit(new SphereGeometry(0.19, 10, 5, 0, Math.PI * 2, 0, Math.PI * 0.55).rotateX(-0.5), PART.head, PAINT.hair, 0, 0.962, -0.016),
    ...eye(-1),
    ...eye(1),
    // What goes on when it rains: a cape down to the knees and a pointed hood.
    bit(new ConeGeometry(0.29, 0.5, 9, 1, true), PART.poncho, PAINT.coat, 0, 0.56, 0),
    bit(new SphereGeometry(0.212, 9, 5, 0, Math.PI * 2, 0, Math.PI * 0.62).rotateX(-0.72), PART.hood, PAINT.coat, 0, 0.955, -0.02),
    // A straw hat for the people who burn, and a bucket hat for the ones who would anyway.
    bit(new CylinderGeometry(0.135, 0.178, 0.17, 8), PART.hat, PAINT.hat, 0, 1.13, -0.015),
    bit(new CylinderGeometry(0.275, 0.285, 0.026, 10), PART.hat, PAINT.hat, 0, 1.065, -0.01),
  ]
  const merged = mergeGeometries(shapes)!
  for (const shape of shapes)
    shape.dispose()
  // Corners that are the same are worked out once, not six times, for two hundred people.
  return mergeVertices(merged)
}

/** The scribble that hangs over somebody who has had enough. */
export function cloudShape(): BufferGeometry {
  const puffs = [[0, 0, 0, 0.13], [0.13, 0.02, 0.01, 0.1], [-0.13, 0.01, 0, 0.095], [0.05, 0.08, -0.01, 0.1], [-0.06, 0.07, 0.01, 0.09]] as const
  const merged = mergeGeometries(puffs.map(([x, y, z, r]) => new IcosahedronGeometry(r, 1).translate(x, y, z)))!
  return merged
}
