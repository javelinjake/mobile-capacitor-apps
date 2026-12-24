import type { Route, RoutePoint, TrackDimensions } from '@ld/skirting-board-gp-core'
import { offsetPoint, pointAt, SECTOR_FRACTIONS } from '@ld/skirting-board-gp-core'
import * as THREE from 'three'
import { PALETTE } from './palette'
import { Sketch } from './sketch'

/** Spacing of the samples the road is built from, in metres. */
const STEP = 0.02
/** The road sits this far above the floor so they never fight for the same pixels. */
const LIFT = 0.004

type Strip = (point: RoutePoint) => [THREE.Vector3, THREE.Vector3]

/** A ribbon of quads between two edges that follow the route, as one geometry with flat normals. */
function ribbon(samples: RoutePoint[], edges: Strip, keep: (point: RoutePoint) => boolean = () => true): THREE.BufferGeometry | null {
  const positions: number[] = []
  for (let index = 0; index < samples.length - 1; index++) {
    const a = samples[index]!
    const b = samples[index + 1]!
    if (!keep(a) && !keep(b))
      continue
    const [a0, a1] = edges(a)
    const [b0, b1] = edges(b)
    positions.push(...a0.toArray(), ...b1.toArray(), ...b0.toArray(), ...a0.toArray(), ...a1.toArray(), ...b1.toArray())
  }
  if (positions.length === 0)
    return null
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.computeVertexNormals()
  return geometry
}

function at(point: RoutePoint, offset: number, y: number) {
  const side = offsetPoint(point, offset)
  return new THREE.Vector3(side.x, y, side.z)
}

function label(text: string): THREE.Sprite {
  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 64
  const context = canvas.getContext('2d')!
  context.fillStyle = PALETTE.sector
  context.font = 'italic 700 52px "Barlow Condensed", system-ui, sans-serif'
  context.textAlign = 'center'
  context.textBaseline = 'middle'
  context.fillText(text, 64, 34)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, depthWrite: false }))
  sprite.scale.set(0.28, 0.14, 1)
  return sprite
}

/** Whether a place on the plan is on another route's road: where two ways round share the road, neither has a rail. */
function onRoad(route: Route, track: TrackDimensions): (x: number, z: number) => boolean {
  const points = Array.from({ length: Math.ceil(route.length / 0.03) }, (_, index) => pointAt(route, index * 0.03))
  const reach = (track.halfWidth * 0.98) ** 2
  return (x, z) => points.some(point => (point.x - x) ** 2 + (point.z - z) ** 2 < reach)
}

/**
 * Draws a route: road, rails, centre dashes, bridge decks and supports, the start gantry and sector marks. `other` is
 * the circuit's second way round, if it has one; `branch` draws only that way's road and rails.
 */
export function drawTrack(route: Route, track: TrackDimensions, other?: Route, branch = false): THREE.Group {
  const count = Math.ceil(route.length / STEP)
  const samples = Array.from({ length: count + 1 }, (_, index) => pointAt(route, index * route.length / count))
  const { halfWidth, rail, deck } = track
  const outer = halfWidth + rail.width
  const raised = (point: RoutePoint) => point.y > 0.002
  const shared = other ? onRoad(other, track) : null
  /** Whether the rail on `side` is there: not where the other way round comes in. */
  const railed = (side: number) => (point: RoutePoint) => {
    if (!shared)
      return true
    const place = offsetPoint(point, side * (halfWidth + rail.width / 2))
    return !shared(place.x, place.z)
  }
  const sketch = new Sketch()
  const add = (geometry: THREE.BufferGeometry | null, colour: string) => {
    if (geometry)
      sketch.add(geometry, colour, false)
  }

  add(ribbon(samples, point => [at(point, -halfWidth, point.y + LIFT), at(point, halfWidth, point.y + LIFT)]), PALETTE.road)
  for (const side of [-1, 1]) {
    const inner = side * halfWidth
    const out = side * outer
    add(ribbon(samples, point => [at(point, inner, point.y + LIFT + rail.height), at(point, out, point.y + LIFT + rail.height)], railed(side)), PALETTE.rail)
    add(ribbon(samples, point => [at(point, inner, point.y + LIFT), at(point, inner, point.y + LIFT + rail.height)], railed(side)), PALETTE.rail)
    add(ribbon(samples, point => [at(point, out, point.y + LIFT + rail.height), at(point, out, raised(point) ? point.y - deck : 0)], railed(side)), PALETTE.rail)
    // A raised deck's side, below the rail.
    add(ribbon(samples, point => [at(point, side * halfWidth * 0.98, point.y - deck), at(point, out, point.y - deck)], raised), PALETTE.support)
  }

  // Centre dashes.
  const dashes: number[] = []
  for (let s = 0.05; s < route.length - 0.06; s += 0.14) {
    const a = pointAt(route, s)
    const b = pointAt(route, s + 0.07)
    for (const [p, q] of [[a, b]] as const) {
      const p0 = at(p, -0.005, p.y + LIFT + 0.001)
      const p1 = at(p, 0.005, p.y + LIFT + 0.001)
      const q0 = at(q, -0.005, q.y + LIFT + 0.001)
      const q1 = at(q, 0.005, q.y + LIFT + 0.001)
      dashes.push(...p0.toArray(), ...q1.toArray(), ...q0.toArray(), ...p0.toArray(), ...p1.toArray(), ...q1.toArray())
    }
  }
  const dashGeometry = new THREE.BufferGeometry()
  dashGeometry.setAttribute('position', new THREE.Float32BufferAttribute(dashes, 3))
  dashGeometry.computeVertexNormals()
  add(dashGeometry, PALETTE.dash)

  // Supports under raised track, in pairs: toy-track pillars, outlined so the bridge reads as raised.
  for (let s = 0; s < route.length; s += 0.2) {
    const point = pointAt(route, s)
    if (point.y < 0.05)
      continue
    for (const side of [-halfWidth, halfWidth]) {
      const foot = offsetPoint(point, side)
      sketch.box(foot.x - 0.02, 0, foot.z - 0.02, foot.x + 0.02, point.y - deck, foot.z + 0.02, PALETTE.support)
    }
  }

  if (!branch)
    chequers(sketch, route, track)
  const group = new THREE.Group()
  const material = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })
  group.add(sketch.build(material, new THREE.LineBasicMaterial({ color: PALETTE.edge })))

  if (branch)
    return group
  SECTOR_FRACTIONS.slice(0, -1).forEach((fraction, index) => {
    const point = pointAt(route, fraction * route.length)
    const mark = label(`S${index + 1}`)
    const place = offsetPoint(point, outer + 0.14)
    mark.position.set(place.x, point.y + 0.06, place.z)
    group.add(mark)
    const stripes = new Sketch()
    for (let stripe = 0; stripe < 3; stripe++) {
      const s = fraction * route.length + stripe * 0.035
      const a = pointAt(route, s)
      const b = pointAt(route, s + 0.018)
      const geometry = new THREE.BufferGeometry()
      const p0 = at(a, halfWidth * 0.55, a.y + LIFT + 0.002)
      const p1 = at(a, halfWidth * 0.95, a.y + LIFT + 0.002)
      const q0 = at(b, halfWidth * 0.55, b.y + LIFT + 0.002)
      const q1 = at(b, halfWidth * 0.95, b.y + LIFT + 0.002)
      geometry.setAttribute('position', new THREE.Float32BufferAttribute([...p0.toArray(), ...q1.toArray(), ...q0.toArray(), ...p0.toArray(), ...p1.toArray(), ...q1.toArray()], 3))
      geometry.computeVertexNormals()
      stripes.add(geometry, PALETTE.sector, false)
    }
    group.add(stripes.build(material, new THREE.LineBasicMaterial()))
  })
  return group
}

/** The start line across the road, and the gantry over it with a chequered banner. */
function chequers(sketch: Sketch, route: Route, track: TrackDimensions) {
  const point = pointAt(route, 0)
  const columns = 8
  const size = (2 * track.halfWidth) / columns
  for (let row = 0; row < 2; row++) {
    for (let column = 0; column < columns; column++) {
      const a = pointAt(route, row * size)
      const b = pointAt(route, (row + 1) * size)
      const left = -track.halfWidth + column * size
      const geometry = new THREE.BufferGeometry()
      const p0 = at(a, left, a.y + LIFT + 0.002)
      const p1 = at(a, left + size, a.y + LIFT + 0.002)
      const q0 = at(b, left, b.y + LIFT + 0.002)
      const q1 = at(b, left + size, b.y + LIFT + 0.002)
      geometry.setAttribute('position', new THREE.Float32BufferAttribute([...p0.toArray(), ...q1.toArray(), ...q0.toArray(), ...p0.toArray(), ...p1.toArray(), ...q1.toArray()], 3))
      geometry.computeVertexNormals()
      sketch.add(geometry, (row + column) % 2 ? PALETTE.chequerDark : PALETTE.chequer, false)
    }
  }
  // Gantry: two posts beyond the rails and a banner between them, drawn across the road's heading.
  const reach = track.halfWidth + track.rail.width + 0.03
  const height = 0.3
  const across = new THREE.Vector3(-Math.sin(point.heading), 0, Math.cos(point.heading))
  const along = new THREE.Vector3(Math.cos(point.heading), 0, Math.sin(point.heading))
  const base = new THREE.Vector3(point.x, point.y, point.z)
  const quad = (centre: THREE.Vector3, u: THREE.Vector3, v: THREE.Vector3, du: number, dv: number, colour: string) => {
    const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => centre.clone().addScaledVector(u, a! * du).addScaledVector(v, b! * dv))
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.Float32BufferAttribute([0, 1, 2, 0, 2, 3, 0, 2, 1, 0, 3, 2].flatMap(index => corners[index]!.toArray()), 3))
    geometry.computeVertexNormals()
    sketch.add(geometry, colour, false)
  }
  for (const side of [-1, 1]) {
    const foot = base.clone().addScaledVector(across, side * reach)
    sketch.box(foot.x - 0.012, foot.y, foot.z - 0.012, foot.x + 0.012, foot.y + height, foot.z + 0.012, PALETTE.edgeDim)
  }
  const up = new THREE.Vector3(0, 1, 0)
  const cells = 10
  const cell = (2 * reach) / cells
  for (let row = 0; row < 2; row++) {
    for (let column = 0; column < cells; column++) {
      const centre = base.clone()
        .addScaledVector(across, -reach + (column + 0.5) * cell)
        .addScaledVector(up, height - 0.012 - row * cell)
        .addScaledVector(along, 0.001)
      quad(centre, across, up, cell / 2, cell / 2, (row + column) % 2 ? PALETTE.chequerDark : PALETTE.chequer)
    }
  }
}
