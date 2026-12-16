import type { TrackDimensions } from '@ld/skirting-board-gp-core'
import * as THREE from 'three'
import { ROSTER } from '../roster'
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

const MAX_CARS = ROSTER.length
const WHEEL_RADIUS = 0.022
const ATLAS = { columns: 5, rows: 4, cell: 96 }

/** A side view of the car, nose to +x, extruded across its width. */
function shell(points: [number, number][], width: number, bevel: number): THREE.BufferGeometry {
  const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)))
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: width - 2 * bevel, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel * 0.6, bevelSegments: 1, curveSegments: 1 })
  geometry.translate(0, 0, -(width - 2 * bevel) / 2)
  return geometry
}

function numberAtlas(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = ATLAS.columns * ATLAS.cell
  canvas.height = ATLAS.rows * ATLAS.cell
  const context = canvas.getContext('2d')!
  context.textAlign = 'center'
  context.textBaseline = 'middle'
  ROSTER.forEach((number, index) => {
    const cx = (index % ATLAS.columns + 0.5) * ATLAS.cell
    const cy = (Math.floor(index / ATLAS.columns) + 0.5) * ATLAS.cell
    context.fillStyle = PALETTE.roundel
    context.beginPath()
    context.arc(cx, cy, ATLAS.cell * 0.48, 0, Math.PI * 2)
    context.fill()
    context.fillStyle = PALETTE.roundelText
    context.font = `700 ${ATLAS.cell * 0.52}px "IBM Plex Mono", ui-monospace, monospace`
    context.fillText(number, cx, cy + ATLAS.cell * 0.03)
  })
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  return texture
}

/**
 * Twenty toy cars as instanced parts: body, cabin, roof, stripe, wheels and a number roundel. A handful of draw calls
 * for the whole field. Cars past the field size are hidden.
 */
export class Fleet {
  readonly group = new THREE.Group()
  private readonly body: THREE.InstancedMesh
  private readonly cabin: THREE.InstancedMesh
  private readonly roof: THREE.InstancedMesh
  private readonly wheels: THREE.InstancedMesh
  private readonly roundels: THREE.InstancedMesh
  private readonly shadow: THREE.InstancedMesh
  private readonly dummy = new THREE.Object3D()
  private readonly wheel = new THREE.Object3D()
  private readonly carMatrix = new THREE.Matrix4()
  private readonly offsets: [number, number][]

  constructor(track: TrackDimensions) {
    const { length, width, height } = track.car
    const half = length / 2
    const bodyGeometry = shell([[-half, 0.014], [half, 0.014], [half, 0.034], [half * 0.55, 0.046], [-half * 0.7, 0.05], [-half, 0.046]], width, 0.008)
    const cabinGeometry = shell([[-half * 0.55, 0.046], [half * 0.3, 0.046], [half * 0.05, height - 0.004], [-half * 0.45, height - 0.004]], width * 0.84, 0.006)
    const roofGeometry = new THREE.BoxGeometry(half * 0.42, 0.006, width * 0.7)
    roofGeometry.translate(-half * 0.2, height - 0.002, 0)
    const wheelGeometry = new THREE.CylinderGeometry(WHEEL_RADIUS, WHEEL_RADIUS, 0.018, 10)
    wheelGeometry.rotateX(Math.PI / 2)
    const roundelGeometry = new THREE.CircleGeometry(0.028, 20)
    roundelGeometry.rotateX(-Math.PI / 2)
    roundelGeometry.rotateY(-Math.PI / 2)
    roundelGeometry.translate(-half * 0.2, height + 0.0015, 0)
    const shadowGeometry = new THREE.PlaneGeometry(length * 1.05, width * 1.1)
    shadowGeometry.rotateX(-Math.PI / 2)
    shadowGeometry.translate(0, 0.006, 0)

    const paint = new THREE.MeshLambertMaterial({ color: PALETTE.paintBase })
    this.body = new THREE.InstancedMesh(bodyGeometry, paint, MAX_CARS)
    this.cabin = new THREE.InstancedMesh(cabinGeometry, new THREE.MeshLambertMaterial({ color: PALETTE.glass }), MAX_CARS)
    this.roof = new THREE.InstancedMesh(roofGeometry, paint, MAX_CARS)
    this.wheels = new THREE.InstancedMesh(wheelGeometry, new THREE.MeshLambertMaterial({ color: PALETTE.tyre }), MAX_CARS * 4)
    this.shadow = new THREE.InstancedMesh(shadowGeometry, new THREE.MeshBasicMaterial({ color: PALETTE.contactShadow, transparent: true, opacity: 0.35, depthWrite: false }), MAX_CARS)
    this.roundels = new THREE.InstancedMesh(roundelGeometry, this.roundelMaterial(), MAX_CARS)
    const cells = new Float32Array(MAX_CARS * 2)
    ROSTER.forEach((_, index) => {
      cells[index * 2] = (index % ATLAS.columns) / ATLAS.columns
      cells[index * 2 + 1] = 1 - (Math.floor(index / ATLAS.columns) + 1) / ATLAS.rows
    })
    roundelGeometry.setAttribute('cell', new THREE.InstancedBufferAttribute(cells, 2))

    const colour = new THREE.Color()
    for (let slot = 0; slot < MAX_CARS; slot++) {
      colour.set(PALETTE.liveries[slot % PALETTE.liveries.length]!)
      this.body.setColorAt(slot, colour)
      this.roof.setColorAt(slot, colour)
    }
    this.offsets = [[half * 0.62, width / 2 - 0.006], [half * 0.62, -width / 2 + 0.006], [-half * 0.62, width / 2 - 0.006], [-half * 0.62, -width / 2 + 0.006]]
    for (const mesh of [this.body, this.cabin, this.roof, this.wheels, this.roundels, this.shadow]) {
      mesh.count = 0
      mesh.frustumCulled = false
      this.group.add(mesh)
    }
  }

  private roundelMaterial(): THREE.MeshBasicMaterial {
    const material = new THREE.MeshBasicMaterial({ map: numberAtlas(), transparent: true })
    material.onBeforeCompile = (shader) => {
      shader.uniforms.cellScale = { value: new THREE.Vector2(1 / ATLAS.columns, 1 / ATLAS.rows) }
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec2 cell;\nuniform vec2 cellScale;')
        .replace('#include <uv_vertex>', '#include <uv_vertex>\n#ifdef USE_MAP\nvMapUv = vMapUv * cellScale + cell;\n#endif')
    }
    return material
  }

  /** Places the first `poses.length` cars; the rest are hidden. */
  update(poses: readonly CarPose[]) {
    const count = Math.min(poses.length, MAX_CARS)
    for (let slot = 0; slot < count; slot++) {
      const pose = poses[slot]!
      this.dummy.position.set(pose.x, pose.y, pose.z)
      this.dummy.rotation.set(pose.bank, -pose.heading, pose.pitch, 'YZX')
      this.dummy.updateMatrix()
      this.carMatrix.copy(this.dummy.matrix)
      for (const mesh of [this.body, this.cabin, this.roof, this.roundels, this.shadow])
        mesh.setMatrixAt(slot, this.carMatrix)
      const spin = -pose.travelled / WHEEL_RADIUS
      this.offsets.forEach(([along, across], index) => {
        this.wheel.position.set(along, WHEEL_RADIUS, across)
        this.wheel.rotation.set(0, 0, spin)
        this.wheel.updateMatrix()
        this.wheels.setMatrixAt(slot * 4 + index, this.wheel.matrix.premultiply(this.carMatrix))
      })
    }
    for (const mesh of [this.body, this.cabin, this.roof, this.roundels, this.shadow]) {
      mesh.count = count
      mesh.instanceMatrix.needsUpdate = true
    }
    this.wheels.count = count * 4
    this.wheels.instanceMatrix.needsUpdate = true
  }

  /** The slot under a ray (a tap), or null. */
  pick(raycaster: THREE.Raycaster): number | null {
    const hit = raycaster.intersectObjects([this.body, this.cabin, this.roof], false)[0]
    return hit?.instanceId ?? null
  }
}
