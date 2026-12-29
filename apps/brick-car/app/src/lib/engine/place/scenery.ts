import type { DecorBox, EnvironmentDefinition, Line, LooseThing, SkinId, StaticBox } from '@ld/brick-car-core'
import type { SkinTextures, TexturedSkin } from './assets'
import type { BodyPose } from '@/lib/sim/world'
import { colourHex } from '@ld/brick-car-core'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { CAR_MATERIALS } from '../materials'
import { STUD_PIECE } from '../shapes'
import { bevelBox } from '../shapes/primitives'

/** Everything in a place that is made here rather than photographed: ramps, tape on the floor and loose toys. */

/** Metres one copy of each picture covers. */
const REPEAT: Record<TexturedSkin, number> = { plywood: 2.4, planks: 2, concrete: 3, mud: 2, grass: 2 }
const TOY_COLOURS = ['#c81d25', '#f2b705', '#1553b7', '#1f8a3b']

/** A brick's colour by name, or any colour as #rrggbb. */
const hexOf = (colour: string) => colour.startsWith('#') ? colour : colourHex(colour)

/** A box whose picture is the right size on every side, whatever shape the box is. */
function texturedBox({ centre, half, rotation }: StaticBox, repeat: number): THREE.BufferGeometry {
  const geometry = new THREE.BoxGeometry(half[0] * 2, half[1] * 2, half[2] * 2)
  const position = geometry.getAttribute('position')
  const normal = geometry.getAttribute('normal')
  const uv = geometry.getAttribute('uv')
  for (let i = 0; i < position.count; i++) {
    const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)]
    const [across, along] = Math.abs(normal.getY(i)) > 0.5 ? [x, z] : Math.abs(normal.getX(i)) > 0.5 ? [y, z] : [x, y]
    // Boards laid end to end carry on from one another instead of all starting the same.
    uv.setXY(i, (across + centre[0]) / repeat, (along + centre[2]) / repeat)
  }
  return moved(geometry, centre, rotation)
}

function moved(geometry: THREE.BufferGeometry, at: readonly number[], rotation?: readonly number[]) {
  const turn = rotation ? new THREE.Quaternion(rotation[0], rotation[1], rotation[2], rotation[3]) : new THREE.Quaternion()
  return geometry.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(at[0], at[1], at[2]), turn, new THREE.Vector3(1, 1, 1)))
}

function painted(piece: { position: Float32Array, normal: Float32Array }, colour: string) {
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(piece.position.slice(), 3))
  geometry.setAttribute('normal', new THREE.BufferAttribute(piece.normal.slice(), 3))
  const { r, g, b } = new THREE.Color(colour)
  const colours = new Float32Array(piece.position.length)
  for (let i = 0; i < colours.length; i += 3)
    colours.set([r, g, b], i)
  geometry.setAttribute('color', new THREE.BufferAttribute(colours, 3))
  return geometry
}

/** Rails and stops built of toy bricks, end to end, studs and all. */
function toyBox({ centre, half, rotation, colour }: StaticBox | DecorBox): THREE.BufferGeometry[] {
  const long = half[2] > half[0] ? 2 : 0
  const length = half[long] * 2
  const bricks = Math.max(1, Math.round(length / 0.8))
  const size = length / bricks
  const out: THREE.BufferGeometry[] = []
  for (let index = 0; index < bricks; index++) {
    const middle = -length / 2 + size * (index + 0.5)
    const low: [number, number, number] = [-half[0], -half[1], -half[2]]
    const high: [number, number, number] = [half[0], half[1], half[2]]
    low[long] = middle - size / 2
    high[long] = middle + size / 2
    const shade = hexOf(colour ?? TOY_COLOURS[index % TOY_COLOURS.length]!)
    out.push(moved(painted(bevelBox('body', low, high, 0.006), shade), centre, rotation))
    const studs = Math.max(1, Math.round(size / 0.2))
    for (let stud = 0; stud < studs; stud++) {
      const at: [number, number, number] = [0, half[1], 0]
      at[long] = middle + (stud + 0.5 - studs / 2) * size / studs
      out.push(moved(painted(STUD_PIECE, shade).translate(...at), centre, rotation))
    }
  }
  return out
}

/** Tape or paint on the floor as flat strips, square at the joins so it never gapes on a bend. */
export function tape(line: Line): THREE.BufferGeometry[] {
  const { points, width, closed } = line
  const out: THREE.BufferGeometry[] = []
  const strip = (quads: number[], colour: string) => {
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(quads, 3))
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(quads.map((_, index) => index % 3 === 1 ? 1 : 0), 3))
    const { r, g, b } = new THREE.Color(colour)
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(quads.map((_, index) => [r, g, b][index % 3]!), 3))
    out.push(geometry)
  }
  // Two triangles, facing up.
  const quad = (a: readonly number[], b: readonly number[], c: readonly number[], d: readonly number[]) => [a, b, c, a, c, d].flatMap(([x, z]) => [x!, 0, z!])
  if (line.chequered) {
    const [[ax, az], [bx, bz]] = [points[0]!, points[1]!]
    const length = Math.hypot(bx - ax, bz - az)
    const [ux, uz] = [(bx - ax) / length, (bz - az) / length]
    const across = Math.max(2, Math.round(length / (width / 2)))
    for (const row of [0, 1]) {
      for (let index = 0; index < across; index++) {
        const at = (along: number, side: number) => [ax + ux * along * length / across - uz * (side - 1) * width / 2, az + uz * along * length / across + ux * (side - 1) * width / 2]
        strip(quad(at(index, row), at(index, row + 1), at(index + 1, row + 1), at(index + 1, row)), (index + row) % 2 ? '#16181c' : line.colour)
      }
    }
    return out
  }
  const count = points.length
  const edge = points.map((point, index) => {
    const before = closed ? points[(index - 1 + count) % count]! : points[Math.max(0, index - 1)]!
    const after = closed ? points[(index + 1) % count]! : points[Math.min(count - 1, index + 1)]!
    const length = Math.hypot(after[0] - before[0], after[1] - before[1]) || 1
    const [nx, nz] = [(after[1] - before[1]) / length * width / 2, -(after[0] - before[0]) / length * width / 2]
    return [[point[0] + nx, point[1] + nz], [point[0] - nx, point[1] - nz]] as const
  })
  const quads: number[] = []
  for (let index = 0; index < (closed ? count : count - 1); index++) {
    const [from, to] = [edge[index]!, edge[(index + 1) % count]!]
    quads.push(...quad(from[0], from[1], to[1], to[0]))
  }
  strip(quads, line.colour)
  return out
}

export interface Built {
  group: THREE.Group
  dispose: () => void
}

/** Ramps, rails, markings: a draw call or two for each thing they are made of. */
export function buildScenery(environment: EnvironmentDefinition, skins: ReadonlyMap<TexturedSkin, SkinTextures>): Built {
  const group = new THREE.Group()
  const disposables: Array<{ dispose: () => void }> = []
  const add = (geometries: THREE.BufferGeometry[], material: THREE.Material, shadows: boolean) => {
    if (geometries.length === 0)
      return
    const merged = mergeGeometries(geometries)
    geometries.forEach(geometry => geometry.dispose())
    const mesh = new THREE.Mesh(merged, material)
    mesh.castShadow = shadows
    mesh.receiveShadow = true
    mesh.matrixAutoUpdate = false
    disposables.push(merged)
    group.add(mesh)
    return mesh
  }

  const bySkin = new Map<SkinId, StaticBox[]>()
  for (const box of environment.boxes) {
    const skin = box.skin ?? 'concrete'
    bySkin.set(skin, [...(bySkin.get(skin) ?? []), box])
  }
  for (const [skin, textures] of skins) {
    const boxes = bySkin.get(skin)
    if (!boxes)
      continue
    const material = new THREE.MeshStandardMaterial({ map: textures.map, normalMap: textures.bumps, roughness: skin === 'plywood' ? 0.55 : 0.9 })
    disposables.push(material)
    add(boxes.map(box => texturedBox(box, REPEAT[skin])), material, true)
  }
  add([...(bySkin.get('toy') ?? []), ...environment.decor].flatMap(toyBox), CAR_MATERIALS.plastic, true)

  const paint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })
  disposables.push(paint)
  const lines = add(environment.lines.flatMap(tape), paint, false)
  if (lines) {
    lines.position.y = 0.004
    lines.updateMatrix()
  }
  return { group, dispose: () => disposables.forEach(item => item.dispose()) }
}

/** The toy bricks a car can knock about, all in one draw call, and any balls. */
export class LooseVisual {
  readonly group = new THREE.Group()
  private readonly bricks: THREE.InstancedMesh | null = null
  private readonly brickAt: number[] = []
  private readonly balls: Array<{ index: number, object: THREE.Object3D }> = []
  private readonly previous: BodyPose[]
  private current: BodyPose[]
  private readonly matrix = new THREE.Matrix4()
  private readonly position = new THREE.Vector3()
  private readonly turn = new THREE.Quaternion()
  private readonly turnTo = new THREE.Quaternion()
  private readonly one = new THREE.Vector3(1, 1, 1)
  private readonly material = new THREE.MeshStandardMaterial({ roughness: 0.27 })

  constructor(things: readonly LooseThing[], ball: (thing: LooseThing) => THREE.Object3D) {
    const start = things.map<BodyPose>(thing => ({ position: [...thing.at], rotation: [0, Math.sin((thing.yaw ?? 0) / 2), 0, Math.cos((thing.yaw ?? 0) / 2)] }))
    this.previous = start
    this.current = start
    const bricks = things.flatMap((thing, index) => thing.kind === 'brick' ? [{ thing, index }] : [])
    if (bricks.length > 0) {
      const [hx, hy, hz] = bricks[0]!.thing.half
      const parts = [bevelBox('body', [-hx, -hy, -hz], [hx, hy, hz], 0.008)]
      const geometries = parts.map(part => painted(part, '#ffffff'))
      for (const x of [-0.75, -0.25, 0.25, 0.75]) {
        for (const z of [-0.5, 0.5])
          geometries.push(painted(STUD_PIECE, '#ffffff').scale(2, 1.6, 2).translate(x * hx, hy, z * hz))
      }
      const geometry = mergeGeometries(geometries)
      geometry.deleteAttribute('color')
      this.bricks = new THREE.InstancedMesh(geometry, this.material, bricks.length)
      this.bricks.castShadow = this.bricks.receiveShadow = true
      this.bricks.frustumCulled = false
      bricks.forEach(({ thing, index }, slot) => {
        this.brickAt.push(index)
        this.bricks!.setColorAt(slot, new THREE.Color(hexOf(thing.colour)))
      })
      this.group.add(this.bricks)
    }
    things.forEach((thing, index) => {
      if (thing.kind !== 'ball')
        return
      const object = ball(thing)
      this.balls.push({ index, object })
      this.group.add(object)
    })
    this.draw(1)
  }

  push(poses: BodyPose[]) {
    if (poses.length !== this.current.length)
      return
    this.previous.splice(0, this.previous.length, ...this.current)
    this.current = poses
  }

  private place(index: number, alpha: number) {
    const [from, to] = [this.previous[index]!, this.current[index]!]
    this.position.set(...from.position).lerp(new THREE.Vector3(...to.position), alpha)
    this.turn.set(...from.rotation).slerp(this.turnTo.set(...to.rotation), alpha)
  }

  draw(alpha: number) {
    if (this.bricks) {
      this.brickAt.forEach((index, slot) => {
        this.place(index, alpha)
        this.bricks!.setMatrixAt(slot, this.matrix.compose(this.position, this.turn, this.one))
      })
      this.bricks.instanceMatrix.needsUpdate = true
    }
    for (const { index, object } of this.balls) {
      this.place(index, alpha)
      object.position.copy(this.position)
      object.quaternion.copy(this.turn)
    }
  }

  dispose() {
    this.bricks?.geometry.dispose()
    this.bricks?.dispose()
    this.material.dispose()
  }
}
