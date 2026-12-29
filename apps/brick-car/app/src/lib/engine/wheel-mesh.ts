import type { WheelSpec } from '@ld/brick-car-core'
import type { Finish } from './materials'
import type { Piece, Slot } from './shapes'
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { CAR_MATERIALS, surfaceOf } from './materials'
import { bevelBox, rod, turned } from './shapes/primitives'

const TYRE = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0 })
const RUBBER = new THREE.Color('#1d1e21')
const RUBBER_RAISED = new THREE.Color('#2a2b2f')
const LETTERING = new THREE.Color('#e9c93a')

type LookSpec = Pick<WheelSpec, 'radius' | 'width'> & Partial<Pick<WheelSpec, 'tyre' | 'rim'>>

/** Turns a piece about the axle. */
function about(piece: Piece, angle: number): Piece {
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)]
  const turn = (from: Float32Array) => {
    const to = new Float32Array(from.length)
    for (let i = 0; i < from.length; i += 3) {
      to[i] = from[i]!
      to[i + 1] = from[i + 1]! * cos - from[i + 2]! * sin
      to[i + 2] = from[i + 1]! * sin + from[i + 2]! * cos
    }
    return to
  }
  return { slot: piece.slot, position: turn(piece.position), normal: turn(piece.normal) }
}

function round(count: number, make: (index: number) => Piece[]) {
  return Array.from({ length: count }, (_, index) => make(index).map(piece => about(piece, (index / count) * Math.PI * 2))).flat()
}

const ORIGIN = [0, 0, 0] as const

/** How much of the wheel is rim, by the kind of tyre: a cart wheel is nearly all rim and a monster tyre nearly all rubber. */
const RIM_SHARE: Record<WheelSpec['tyre'], number> = { small: 0.6, road: 0.66, wide: 0.62, offroad: 0.52, slick: 0.6, thin: 0.9 }

function tyrePieces({ radius: r, tyre = 'road' }: LookSpec, w: number, hub: number): Array<{ piece: Piece, colour: THREE.Color }> {
  const half = w / 2
  const knobbly = tyre === 'offroad'
  const crown = knobbly ? r * 0.93 : r
  const shoulder = tyre === 'thin' ? w * 0.42 : Math.min(w * 0.22, r * 0.2)
  const outline: Array<[number, number]> = [[hub, -half * 0.86], [hub + (crown - hub) * 0.3, -half], [crown - shoulder * 0.7, -half], [crown - shoulder * 0.2, -half + shoulder * 0.45], [crown, -half + shoulder]]
  // Grooves round a road tyre; a slick is plain.
  if (tyre === 'road' || tyre === 'wide' || tyre === 'small') {
    const grooves = w > 0.12 ? 3 : 2
    for (let i = 1; i <= grooves; i++) {
      const at = -half + shoulder + (w - shoulder * 2) * i / (grooves + 1)
      outline.push([crown, at - w * 0.035], [crown * 0.965, at - w * 0.02], [crown * 0.965, at + w * 0.02], [crown, at + w * 0.035])
    }
  }
  outline.push([crown, half - shoulder], [crown - shoulder * 0.2, half - shoulder * 0.45], [crown - shoulder * 0.7, half], [hub + (crown - hub) * 0.3, half], [hub, half * 0.86])
  const pieces = [{ piece: turned('dark', outline, ORIGIN, 'x', 28), colour: RUBBER }]
  if (knobbly) {
    const count = Math.round(r * 85)
    const block = (x0: number, x1: number, wide: number) => bevelBox('dark', [x0, r * 0.86, -r * wide], [x1, r, r * wide], 0.003)
    for (const piece of round(count, i => i % 2 === 0
      ? [block(-half * 1.02, -half * 0.42, 0.075), block(half * 0.05, half * 0.6, 0.06)]
      : [block(half * 0.42, half * 1.02, 0.075), block(-half * 0.6, -half * 0.05, 0.06)]))
      pieces.push({ piece, colour: RUBBER_RAISED })
  }
  if (tyre === 'slick') {
    for (const side of [-1, 1]) {
      const ring: Array<[number, number]> = side > 0
        ? [[crown * 0.86, half * 1.002], [crown * 0.86, half * 1.012], [crown * 0.8, half * 1.012], [crown * 0.8, half * 1.002]]
        : [[crown * 0.8, -half * 1.002], [crown * 0.8, -half * 1.012], [crown * 0.86, -half * 1.012], [crown * 0.86, -half * 1.002]]
      pieces.push({ piece: turned('dark', ring, ORIGIN, 'x', 28), colour: LETTERING })
    }
  }
  return pieces
}

function rimPieces({ tyre = 'road', rim = 'spokes' }: LookSpec, w: number, hub: number): Piece[] {
  const half = w / 2
  const face = half * 0.8
  const ring = (slot: Slot, inner: number) => turned(slot, [[inner, -face], [hub * 1.01, -half * 0.9], [hub * 1.01, half * 0.9], [inner, face], [inner, -face]], ORIGIN, 'x', 28)
  const pieces: Piece[] = [ring('body', hub * (tyre === 'thin' ? 0.9 : 0.84)), rod('metal', hub * 0.2, -half * 0.92, half * 0.92, ORIGIN, 'x', 12)]
  const spoke = (inner: number, outer: number, wide: number, thick: number) => bevelBox('body', [-thick, inner, -wide], [thick, outer, wide], 0.002)
  if (rim === 'wire') {
    pieces.push(...round(12, () => [spoke(hub * 0.1, hub * 0.93, hub * 0.035, half * 0.25)]), rod('body', hub * 0.3, -half * 0.7, half * 0.7, ORIGIN, 'x', 14))
    return pieces
  }
  if (rim === 'spokes') {
    pieces.push(rod('dark', hub * 0.86, -face * 0.45, face * 0.45, ORIGIN, 'x', 20), rod('body', hub * 0.32, -face, face, ORIGIN, 'x', 16), ...round(5, () => [spoke(hub * 0.2, hub * 0.9, hub * 0.13, face * 0.94)]))
    return pieces
  }
  if (rim === 'dish') {
    pieces.push(turned('body', [[0, -face * 0.35], [hub * 0.4, -face * 0.45], [hub * 0.86, -face * 0.9], [hub * 0.86, face * 0.9], [hub * 0.4, face * 0.45], [0, face * 0.35]], ORIGIN, 'x', 28))
    for (const side of [-1, 1])
      pieces.push(...round(6, () => [bevelBox('dark', [side * face * 0.5 - half * 0.16, hub * 0.48, -hub * 0.09], [side * face * 0.5 + half * 0.16, hub * 0.66, hub * 0.09], 0.001)]), rod('metal', hub * 0.26, side > 0 ? 0 : -face * 0.75, side > 0 ? face * 0.75 : 0, ORIGIN, 'x', 6))
    return pieces
  }
  pieces.push(rod('body', hub * 0.88, -face * 0.8, face * 0.8, ORIGIN, 'x', 24), ...round(6, () => [bevelBox('dark', [-face * 0.83, hub * 0.5, -hub * 0.08], [face * 0.83, hub * 0.68, hub * 0.08], 0.001)]))
  return pieces
}

interface WheelLook {
  tyre: THREE.BufferGeometry
  rim: Array<{ finish: Finish, geometry: THREE.BufferGeometry }>
}

const looks = new Map<string, WheelLook>()

function geometryOf(piece: Piece, colour: THREE.Color) {
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(piece.position, 3))
  geometry.setAttribute('normal', new THREE.BufferAttribute(piece.normal, 3))
  const colours = new Float32Array(piece.position.length)
  for (let i = 0; i < colours.length; i += 3)
    colour.toArray(colours, i)
  geometry.setAttribute('color', new THREE.BufferAttribute(colours, 3))
  return geometry
}

/** A wheel's picture, drawn once for each kind and colour and shared by every wheel like it. */
function lookOf(wheel: LookSpec, colour: string): WheelLook {
  const key = [wheel.radius, wheel.width, wheel.tyre, wheel.rim, colour].join('|')
  let look = looks.get(key)
  if (!look) {
    const width = Math.max(wheel.width, 0.04) * 0.94
    const hub = wheel.radius * RIM_SHARE[wheel.tyre ?? 'road']
    const byFinish = new Map<Finish, THREE.BufferGeometry[]>()
    for (const piece of rimPieces(wheel, width, hub)) {
      const surface = surfaceOf(piece.slot, colour)
      // A wheel painted a see-through colour would have no rim to look at, so it is drawn solid.
      const finish = surface.finish === 'glass' ? 'plastic' : surface.finish
      byFinish.set(finish, [...(byFinish.get(finish) ?? []), geometryOf(piece, surface.colour)])
    }
    look = {
      tyre: mergeGeometries(tyrePieces(wheel, width, hub).map(({ piece, colour: shade }) => geometryOf(piece, shade))),
      rim: [...byFinish].map(([finish, list]) => ({ finish, geometry: mergeGeometries(list) })),
    }
    looks.set(key, look)
  }
  return look
}

/** A wheel that can steer and spin. Axle along local x. Its geometry is shared, so nothing needs disposing. */
export function buildWheel(wheel: LookSpec, hubColour: string): { steer: THREE.Group, spin: THREE.Group } {
  const steer = new THREE.Group()
  const spin = new THREE.Group()
  steer.add(spin)
  const look = lookOf(wheel, hubColour)
  spin.add(new THREE.Mesh(look.tyre, TYRE), ...look.rim.map(({ finish, geometry }) => new THREE.Mesh(geometry, CAR_MATERIALS[finish])))
  spin.traverse((object) => {
    object.castShadow = true
    object.receiveShadow = true
  })
  return { steer, spin }
}
