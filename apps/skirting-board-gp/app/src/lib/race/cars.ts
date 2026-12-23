import type { BodyId, TrackDimensions } from '@ld/skirting-board-gp-core'
import * as THREE from 'three'
import { buildBody } from './bodies'
import { PALETTE } from './palette'

/** Where one car is this frame, in the world. */
export interface CarPose {
  x: number
  y: number
  z: number
  heading: number
  pitch: number
  bank: number
  /** Distance travelled, for turning the wheels. */
  travelled: number
}

const WHEEL_RADIUS = 0.022
const CELL = 96

/** Which cars a fleet draws: their numbers and colours by slot, and the shape they all share. */
export interface FleetCars {
  numbers: readonly string[]
  /** Repeats when there are more cars than colours. */
  liveries: readonly string[]
  body: BodyId
}

interface Atlas { columns: number, rows: number }

function numberAtlas(numbers: readonly string[], { columns, rows }: Atlas): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = columns * CELL
  canvas.height = rows * CELL
  const context = canvas.getContext('2d')!
  context.textAlign = 'center'
  context.textBaseline = 'middle'
  numbers.forEach((number, index) => {
    const cx = (index % columns + 0.5) * CELL
    const cy = (Math.floor(index / columns) + 0.5) * CELL
    context.fillStyle = PALETTE.roundel
    context.beginPath()
    context.arc(cx, cy, CELL * 0.48, 0, Math.PI * 2)
    context.fill()
    context.fillStyle = PALETTE.roundelText
    context.font = `700 ${CELL * 0.52}px "IBM Plex Mono", ui-monospace, monospace`
    context.fillText(number, cx, cy + CELL * 0.03)
  })
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  return texture
}

/**
 * Toy cars of one shape as instanced parts: body, windows, wheels and a number roundel. A handful of draw calls for the
 * whole field. Cars past the field size are hidden. The team, the player's own car and the race-day rivals are each one
 * of these.
 */
export class Fleet {
  readonly group = new THREE.Group()
  private readonly size: number
  private readonly body: THREE.InstancedMesh
  private readonly glass: THREE.InstancedMesh
  private readonly wheels: THREE.InstancedMesh
  private readonly roundels: THREE.InstancedMesh
  private readonly shadow: THREE.InstancedMesh
  private readonly dummy = new THREE.Object3D()
  private readonly wheel = new THREE.Object3D()
  private readonly carMatrix = new THREE.Matrix4()
  private readonly offsets: [number, number][]

  constructor(track: TrackDimensions, cars: FleetCars) {
    this.size = cars.numbers.length
    const { length, width } = track.car
    const half = length / 2
    const { hull, glass, number } = buildBody(cars.body, track)
    const wheelGeometry = new THREE.CylinderGeometry(WHEEL_RADIUS, WHEEL_RADIUS, 0.018, 10)
    wheelGeometry.rotateX(Math.PI / 2)
    const roundelGeometry = new THREE.CircleGeometry(0.028, 20)
    roundelGeometry.rotateX(-Math.PI / 2)
    roundelGeometry.rotateY(-Math.PI / 2)
    roundelGeometry.translate(number.x, number.y, 0)
    const shadowGeometry = new THREE.PlaneGeometry(length * 1.05, width * 1.1)
    shadowGeometry.rotateX(-Math.PI / 2)
    shadowGeometry.translate(0, 0.006, 0)

    const atlas = { columns: Math.min(5, this.size), rows: Math.ceil(this.size / 5) }
    this.body = new THREE.InstancedMesh(hull, new THREE.MeshLambertMaterial({ color: PALETTE.paintBase }), this.size)
    this.glass = new THREE.InstancedMesh(glass, new THREE.MeshLambertMaterial({ color: PALETTE.glass }), this.size)
    this.wheels = new THREE.InstancedMesh(wheelGeometry, new THREE.MeshLambertMaterial({ color: PALETTE.tyre }), this.size * 4)
    this.shadow = new THREE.InstancedMesh(shadowGeometry, new THREE.MeshBasicMaterial({ color: PALETTE.contactShadow, transparent: true, opacity: 0.35, depthWrite: false }), this.size)
    this.roundels = new THREE.InstancedMesh(roundelGeometry, roundelMaterial(cars.numbers, atlas), this.size)
    const cells = new Float32Array(this.size * 2)
    for (let index = 0; index < this.size; index++) {
      cells[index * 2] = (index % atlas.columns) / atlas.columns
      cells[index * 2 + 1] = 1 - (Math.floor(index / atlas.columns) + 1) / atlas.rows
    }
    roundelGeometry.setAttribute('cell', new THREE.InstancedBufferAttribute(cells, 2))
    this.paint(cars.liveries)
    this.offsets = [[half * 0.62, width / 2 - 0.006], [half * 0.62, -width / 2 + 0.006], [-half * 0.62, width / 2 - 0.006], [-half * 0.62, -width / 2 + 0.006]]
    for (const mesh of [this.body, this.glass, this.wheels, this.roundels, this.shadow]) {
      mesh.count = 0
      mesh.frustumCulled = false
      this.group.add(mesh)
    }
  }

  /** Colours the cars, by slot. Only numbers change, so it is safe at any moment. */
  paint(liveries: readonly string[]) {
    const colour = new THREE.Color()
    for (let slot = 0; slot < this.size; slot++)
      this.body.setColorAt(slot, colour.set(liveries[slot % liveries.length]!))
    this.body.instanceColor!.needsUpdate = true
  }

  /** Places the first `poses.length` cars; the rest are hidden. */
  update(poses: readonly CarPose[]) {
    const count = Math.min(poses.length, this.size)
    const parts = [this.body, this.glass, this.roundels, this.shadow]
    for (let slot = 0; slot < count; slot++) {
      const pose = poses[slot]!
      this.dummy.position.set(pose.x, pose.y, pose.z)
      this.dummy.rotation.set(pose.bank, -pose.heading, pose.pitch, 'YZX')
      this.dummy.updateMatrix()
      this.carMatrix.copy(this.dummy.matrix)
      for (const mesh of parts)
        mesh.setMatrixAt(slot, this.carMatrix)
      const spin = -pose.travelled / WHEEL_RADIUS
      this.offsets.forEach(([along, across], index) => {
        this.wheel.position.set(along, WHEEL_RADIUS, across)
        this.wheel.rotation.set(0, 0, spin)
        this.wheel.updateMatrix()
        this.wheels.setMatrixAt(slot * 4 + index, this.wheel.matrix.premultiply(this.carMatrix))
      })
    }
    for (const mesh of parts) {
      mesh.count = count
      mesh.instanceMatrix.needsUpdate = true
    }
    this.wheels.count = count * 4
    this.wheels.instanceMatrix.needsUpdate = true
  }
}

/** One texture holds every number; each car's own cell is picked in the shader. */
function roundelMaterial(numbers: readonly string[], atlas: Atlas): THREE.MeshBasicMaterial {
  const material = new THREE.MeshBasicMaterial({ map: numberAtlas(numbers, atlas), transparent: true })
  material.onBeforeCompile = (shader) => {
    shader.uniforms.cellScale = { value: new THREE.Vector2(1 / atlas.columns, 1 / atlas.rows) }
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 cell;\nuniform vec2 cellScale;')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\n#ifdef USE_MAP\nvMapUv = vMapUv * cellScale + cell;\n#endif')
  }
  return material
}
