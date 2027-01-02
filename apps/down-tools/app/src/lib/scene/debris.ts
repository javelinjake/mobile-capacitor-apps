import type { Models } from './models'
import { createRng } from '@ld/utils/random/rng'
import * as THREE from 'three'

const GRAVITY = 9
/** Most bits in the air at once, of each shape, and most puffs of dust. */
const EACH = 34
const PUFFS = 90

type Shape = 'clod0' | 'clod1' | 'clod2' | 'stone0' | 'stone1' | 'crystals0' | 'coin'
const SHAPES: readonly Shape[] = ['clod0', 'clod1', 'clod2', 'stone0', 'stone1', 'crystals0', 'coin']

interface Bit {
  at: THREE.Vector3
  going: THREE.Vector3
  turn: THREE.Euler
  spin: THREE.Vector3
  size: number
  /** Seconds left. */
  left: number
  floor: number
}

const HIDDEN = new THREE.Matrix4().makeScale(0, 0, 0)

/** What flies up when the ground is hit: lumps, stones, coins, sparks and dust. A fixed number, reused for ever. */
export class Debris {
  readonly group = new THREE.Group()
  private readonly kinds: Record<Shape, { mesh: THREE.InstancedMesh, bits: (Bit | null)[], next: number }>
  private readonly rng = createRng(11)
  private readonly puffs: { at: THREE.Vector3, going: THREE.Vector3, colour: THREE.Color, size: number, life: number, left: number, bright: number }[] = []
  private readonly cloud: THREE.Points
  private nextPuff = 0

  constructor(models: Models, material: THREE.Material) {
    this.kinds = Object.fromEntries(SHAPES.map((shape) => {
      const mesh = new THREE.InstancedMesh(models.get('bits', shape), material, EACH)
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
      mesh.frustumCulled = false
      mesh.castShadow = true
      for (let n = 0; n < EACH; n++) {
        mesh.setMatrixAt(n, HIDDEN)
        mesh.setColorAt(n, new THREE.Color(1, 1, 1))
      }
      this.group.add(mesh)
      return [shape, { mesh, bits: Array.from({ length: EACH }, () => null), next: 0 }] as const
    })) as unknown as typeof this.kinds

    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(PUFFS * 3), 3))
    geometry.setAttribute('aColour', new THREE.Float32BufferAttribute(new Float32Array(PUFFS * 4), 4))
    geometry.setAttribute('aSize', new THREE.Float32BufferAttribute(new Float32Array(PUFFS * 2), 2))
    for (let n = 0; n < PUFFS; n++)
      this.puffs.push({ at: new THREE.Vector3(), going: new THREE.Vector3(), colour: new THREE.Color(), size: 0, life: 1, left: 0, bright: 0 })
    this.cloud = new THREE.Points(geometry, new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { uScale: { value: 1 } },
      vertexShader: `
        attribute vec4 aColour; attribute vec2 aSize; uniform float uScale; varying vec4 vColour; varying float vBright;
        void main() {
          vColour = aColour; vBright = aSize.y;
          vec4 seen = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * seen;
          gl_PointSize = aSize.x * uScale / max(0.1, -seen.z);
        }`,
      fragmentShader: `
        varying vec4 vColour; varying float vBright;
        void main() {
          float far = length(gl_PointCoord - 0.5) * 2.0;
          float soft = mix(smoothstep(1.0, 0.15, far), smoothstep(1.0, 0.0, far) * smoothstep(1.0, 0.0, far), vBright);
          gl_FragColor = vec4(vColour.rgb, vColour.a * soft);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }))
    this.cloud.frustumCulled = false
    this.cloud.renderOrder = 5
    this.group.add(this.cloud)
  }

  /** Pixels a thing one unit across fills at a distance of one. */
  setScale(pixels: number) {
    (this.cloud.material as THREE.ShaderMaterial).uniforms.uScale!.value = pixels
  }

  throwUp(shape: Shape, at: THREE.Vector3, { count = 1, colour, size = 1, speed = 1, floor }: { count?: number, colour?: THREE.Color, size?: number, speed?: number, floor: number }) {
    const kind = this.kinds[shape]
    const { rng } = this
    for (let n = 0; n < count; n++) {
      const slot = kind.next
      kind.next = (kind.next + 1) % EACH
      const way = rng.next() * Math.PI * 2
      const out = (0.3 + rng.next() * 0.9) * speed
      kind.bits[slot] = {
        at: at.clone().add(new THREE.Vector3((rng.next() - 0.5) * 0.3, 0.02, (rng.next() - 0.5) * 0.3)),
        going: new THREE.Vector3(Math.cos(way) * out, (1.7 + rng.next() * 1.5) * speed, Math.sin(way) * out * 0.7 + 0.25),
        turn: new THREE.Euler(rng.next() * 6, rng.next() * 6, rng.next() * 6),
        spin: new THREE.Vector3(rng.next() - 0.5, rng.next() - 0.5, rng.next() - 0.5).multiplyScalar(16),
        size: size * (0.7 + rng.next() * 0.6),
        left: 0.75 + rng.next() * 0.35,
        floor,
      }
      if (colour)
        kind.mesh.setColorAt(slot, colour)
      if (colour && kind.mesh.instanceColor)
        kind.mesh.instanceColor.needsUpdate = true
    }
  }

  puff(at: THREE.Vector3, colour: THREE.Color, { count = 3, size = 0.5, seconds = 0.8, rise = 0.5, spread = 0.5, bright = 0 }: { count?: number, size?: number, seconds?: number, rise?: number, spread?: number, bright?: number } = {}) {
    const { rng } = this
    for (let n = 0; n < count; n++) {
      const puff = this.puffs[this.nextPuff]!
      this.nextPuff = (this.nextPuff + 1) % PUFFS
      puff.at.copy(at).add(new THREE.Vector3((rng.next() - 0.5) * spread * 0.6, rng.next() * 0.1, (rng.next() - 0.5) * spread * 0.6))
      puff.going.set((rng.next() - 0.5) * spread * 1.6, rise * (0.4 + rng.next()), (rng.next() - 0.5) * spread + 0.1)
      puff.colour.copy(colour)
      puff.size = size * (0.6 + rng.next() * 0.8)
      puff.life = puff.left = seconds * (0.7 + rng.next() * 0.6)
      puff.bright = bright
    }
  }

  private readonly pose = new THREE.Object3D()

  update(seconds: number) {
    for (const shape of SHAPES) {
      const { mesh, bits } = this.kinds[shape]
      let moved = false
      bits.forEach((bit, slot) => {
        if (!bit)
          return
        moved = true
        bit.left -= seconds
        if (bit.left <= 0) {
          bits[slot] = null
          mesh.setMatrixAt(slot, HIDDEN)
          return
        }
        bit.going.y -= GRAVITY * seconds
        bit.at.addScaledVector(bit.going, seconds)
        if (bit.at.y < bit.floor + 0.03 && bit.going.y < 0) {
          bit.at.y = bit.floor + 0.03
          bit.going.multiplyScalar(0.4)
          bit.going.y *= -0.8
          bit.spin.multiplyScalar(0.4)
        }
        bit.turn.set(bit.turn.x + bit.spin.x * seconds, bit.turn.y + bit.spin.y * seconds, bit.turn.z + bit.spin.z * seconds)
        this.pose.position.copy(bit.at)
        this.pose.rotation.copy(bit.turn)
        this.pose.scale.setScalar(bit.size * Math.min(1, bit.left * 5))
        this.pose.updateMatrix()
        mesh.setMatrixAt(slot, this.pose.matrix)
      })
      if (moved)
        mesh.instanceMatrix.needsUpdate = true
      mesh.visible = moved
    }
    const { position, aColour, aSize } = this.cloud.geometry.attributes as Record<'position' | 'aColour' | 'aSize', THREE.BufferAttribute>
    this.puffs.forEach((puff, n) => {
      puff.left = Math.max(0, puff.left - seconds)
      const age = 1 - puff.left / puff.life
      puff.going.multiplyScalar(Math.exp(-seconds * 2.2))
      puff.at.addScaledVector(puff.going, seconds)
      position.setXYZ(n, puff.at.x, puff.at.y, puff.at.z)
      const gain = 1 + puff.bright * 3
      aColour.setXYZW(n, puff.colour.r * gain, puff.colour.g * gain, puff.colour.b * gain, puff.left > 0 ? (1 - age) * (puff.bright ? 1 : 0.5) : 0)
      aSize.setXY(n, puff.size * (puff.bright ? 1 - age * 0.6 : 0.4 + age), puff.bright)
    })
    position.needsUpdate = aColour.needsUpdate = aSize.needsUpdate = true
  }

  dispose() {
    for (const { mesh } of Object.values(this.kinds))
      mesh.dispose()
    this.cloud.geometry.dispose();
    (this.cloud.material as THREE.Material).dispose()
  }
}
