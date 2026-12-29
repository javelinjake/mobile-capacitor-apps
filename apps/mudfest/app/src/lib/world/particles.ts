import { Color, DynamicDrawUsage, IcosahedronGeometry, InstancedMesh, Matrix4, MeshStandardMaterial, Quaternion, Vector3 } from 'three'
import { PALETTE } from './palette'

const MOST = 520

interface Bit {
  x: number
  y: number
  z: number
  vx: number
  vy: number
  vz: number
  size: number
  life: number
  lasts: number
  falls: number
  drag: number
  spin: number
}

export interface Burst {
  count: number
  colours: readonly number[]
  /** How fast they leave, outwards and up. */
  out: number
  up: number
  size: number
  lasts?: number
  falls?: number
  drag?: number
  /** Sends them more one way than another. */
  towards?: readonly [number, number]
  spread?: number
}

/** Mud in the air, coins, confetti, steam: all of it small lumps that are thrown up and come down. */
export class Particles {
  readonly mesh: InstancedMesh
  private readonly bits: (Bit | null)[] = Array.from({ length: MOST }, () => null)
  private next = 0
  private readonly colour = new Color()
  private readonly matrix = new Matrix4()
  private readonly turn = new Quaternion()
  private readonly axis = new Vector3(0.6, 0.7, 0.4).normalize()
  private readonly at = new Vector3()
  private readonly scale = new Vector3()
  private alive = 0
  private roll = 1

  constructor() {
    const material = new MeshStandardMaterial({ roughness: 0.35 })
    this.mesh = new InstancedMesh(new IcosahedronGeometry(1, 1), material, MOST)
    this.mesh.instanceMatrix.setUsage(DynamicDrawUsage)
    this.mesh.frustumCulled = false
    this.mesh.count = 0
    for (let i = 0; i < MOST; i++)
      this.mesh.setColorAt(i, this.colour.set(PALETTE.mud))
  }

  /** Quick and unrepeatable, and nothing the rules ever see. */
  private random() {
    this.roll = (Math.imul(this.roll, 1664525) + 1013904223) >>> 0
    return this.roll / 0x100000000
  }

  burst(x: number, y: number, z: number, { count, colours, out, up, size, lasts = 1.1, falls = 9, drag = 0, towards = [0, 0], spread = 0.12 }: Burst) {
    for (let i = 0; i < count; i++) {
      const angle = this.random() * Math.PI * 2
      const push = Math.sqrt(this.random()) * out
      const slot = this.next
      this.next = (this.next + 1) % MOST
      this.bits[slot] = {
        x: x + (this.random() - 0.5) * spread * 2,
        y,
        z: z + (this.random() - 0.5) * spread * 2,
        vx: Math.cos(angle) * push + towards[0],
        vy: up * (0.55 + this.random() * 0.7),
        vz: Math.sin(angle) * push + towards[1],
        size: size * (0.5 + this.random() * 0.9),
        life: 0,
        lasts: lasts * (0.7 + this.random() * 0.6),
        falls,
        drag,
        spin: this.random() * 9,
      }
      this.mesh.setColorAt(slot, this.colour.set(colours[Math.floor(this.random() * colours.length)]!))
    }
    if (this.mesh.instanceColor)
      this.mesh.instanceColor.needsUpdate = true
  }

  mud(x: number, y: number, z: number, amount: number, towards?: readonly [number, number]) {
    this.burst(x, y, z, { count: Math.round(5 + amount * 13), colours: [PALETTE.mud, PALETTE.mudLight, PALETTE.mudDark], out: 0.7 + amount * 0.7, up: 1.7 + amount * 1.4, size: 0.055 + amount * 0.018, ...(towards ? { towards } : {}) })
  }

  update(dt: number, floor: (x: number, z: number) => number) {
    this.alive = 0
    for (let i = 0; i < MOST; i++) {
      const bit = this.bits[i]
      if (bit) {
        bit.life += dt
        bit.vy -= bit.falls * dt
        const slow = Math.max(0, 1 - bit.drag * dt)
        bit.vx *= slow
        bit.vz *= slow
        bit.vy *= slow
        bit.x += bit.vx * dt
        bit.y += bit.vy * dt
        bit.z += bit.vz * dt
        const ground = floor(bit.x, bit.z) + 0.02
        if (bit.falls > 0 && bit.y < ground && bit.vy < 0) {
          // It lands, and sits there a moment before the ground has it back.
          bit.y = ground
          bit.vx = 0
          bit.vz = 0
          bit.vy = 0
          bit.life = Math.max(bit.life, bit.lasts * 0.7)
        }
        if (bit.life >= bit.lasts)
          this.bits[i] = null
      }
      const now = this.bits[i]
      if (now) {
        this.alive = i + 1
        const age = now.life / now.lasts
        const size = now.size * (now.falls > 0 ? Math.min(1, (1 - age) * 2.6) : Math.sin(Math.min(1, age * 1.05) * Math.PI) * (0.6 + age))
        this.turn.setFromAxisAngle(this.axis, now.spin + now.life * 7)
        this.matrix.compose(this.at.set(now.x, now.y, now.z), this.turn, this.scale.setScalar(Math.max(0.0001, size)))
      }
      else {
        this.matrix.makeScale(0, 0, 0)
      }
      this.mesh.setMatrixAt(i, this.matrix)
    }
    this.mesh.count = this.alive
    this.mesh.instanceMatrix.needsUpdate = true
  }

  clear() {
    this.bits.fill(null)
  }

  dispose() {
    this.mesh.geometry.dispose()
    ;(this.mesh.material as MeshStandardMaterial).dispose()
    this.mesh.dispose()
  }
}
