import type { Models } from './models'
import * as THREE from 'three'
import { LIFT, topOf } from './layout'
import { PALETTE } from './palette'
import { ease, Kit } from './people'

/** How high it goes before it is out of sight. */
const AWAY = 5.2

/** The bucket: fills at the bottom, goes up on its rope, and comes back empty. What goes up is money. */
export class Lift {
  readonly group = new THREE.Group()
  private readonly bucket = new THREE.Group()
  private readonly heap: THREE.Mesh
  private readonly rope: THREE.Mesh
  /** Where it is in a trip: filling, going up, and coming back. */
  private trip = 0

  constructor(models: Models, material: THREE.Material) {
    const kit = new Kit(models, material)
    this.heap = kit.part('bits', 'heap', [0, 0.17, 0])
    this.bucket.add(kit.part('bits', 'lift_bucket'), this.heap)
    this.rope = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1, 6), new THREE.MeshStandardMaterial({ color: PALETTE.rope, roughness: 0.9 }))
    this.rope.geometry.translate(0, 0.5, 0)
    this.group.add(this.bucket, this.rope)
    this.group.position.set(LIFT.x, 0, LIFT.z)
  }

  setMuck(colour: THREE.Color) {
    const material = this.heap.material as THREE.MeshStandardMaterial
    if (material.userData.own) {
      material.color.copy(colour)
      return
    }
    const own = material.clone()
    own.onBeforeCompile = material.onBeforeCompile
    own.userData.own = true
    own.color.copy(colour)
    this.heap.material = own
  }

  /** Moves it on. Says when a full one sets off. */
  update(seconds: number, now: number, pace: number, course: number): boolean {
    const before = this.trip
    this.trip += seconds * (0.16 + 0.06 * pace)
    const left = before < 0.55 && this.trip >= 0.55
    this.trip %= 1
    const t = this.trip
    const up = t < 0.55 ? 0 : t < 0.76 ? ease((t - 0.55) / 0.21) : 1 - ease((t - 0.76) / 0.24)
    const floor = topOf(course)
    const high = Math.min(AWAY, LIFT.wheel - 0.66 - floor)
    const y = floor + 0.02 + up * high
    this.bucket.position.y = y
    this.bucket.rotation.y = Math.sin(now * 0.9) * 0.3
    this.bucket.rotation.z = Math.sin(now * 2.3) * 0.05 * (up > 0 ? 1 : 0)
    const full = t < 0.55 ? ease(t / 0.55) : t < 0.76 ? 1 : 0
    this.heap.scale.set(0.4, 0.12 + full * 0.4, 0.4)
    this.heap.visible = full > 0.02
    this.rope.position.y = y + 0.62
    this.rope.scale.y = Math.max(0.01, Math.min(LIFT.wheel, floor + AWAY + 3) - y - 0.62)
    return left
  }

  /** Just over the bucket, for what it is worth. */
  where(): THREE.Vector3 {
    return new THREE.Vector3(LIFT.x, this.bucket.position.y + 0.5, LIFT.z)
  }

  dispose() {
    this.rope.geometry.dispose();
    (this.rope.material as THREE.Material).dispose()
  }
}
