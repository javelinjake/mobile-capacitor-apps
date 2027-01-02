import * as THREE from 'three'
import { approach } from './people'

/** What has to fit: how wide and how tall, where he stands. */
const WIDE = 4.55
const TALL = 4.9
const FOV = 30
const PITCH = THREE.MathUtils.degToRad(21)
/** What the camera looks at, from the floor he is on. */
const LOOK = new THREE.Vector3(0.66, 0.5, -0.7)

/** The camera: looks down the cut face into the shaft, and comes down with the floor. */
export class View {
  readonly camera = new THREE.PerspectiveCamera(FOV, 1, 0.5, 60)
  private far = 10
  private floorY = 0
  private shaking = 0
  private punch = 0

  /** Fits the scene to a canvas of this size. */
  fit(width: number, height: number) {
    const { camera } = this
    camera.aspect = width / height
    const half = Math.tan(THREE.MathUtils.degToRad(FOV / 2))
    this.far = Math.max(TALL / 2 / half, WIDE / 2 / half / camera.aspect)
    camera.updateProjectionMatrix()
  }

  jumpTo(floorY: number) {
    this.floorY = floorY
  }

  shake(much: number) {
    this.shaking = Math.max(this.shaking, much)
  }

  push(much: number) {
    this.punch = Math.max(this.punch, much)
  }

  update(seconds: number, now: number, floorY: number, still: boolean) {
    this.floorY = approach(this.floorY, floorY, seconds, 5)
    this.shaking = Math.max(0, this.shaking - seconds * 0.35)
    this.punch = approach(this.punch, 0, seconds, 7)
    const shake = still ? 0 : this.shaking
    const far = this.far * (1 - (still ? 0 : this.punch))
    const x = LOOK.x + Math.sin(now * 61) * shake * 0.3
    const y = this.floorY + LOOK.y + Math.sin(now * 53) * shake * 0.3
    this.camera.position.set(x, y + Math.sin(PITCH) * far, LOOK.z + Math.cos(PITCH) * far)
    this.camera.lookAt(x, y, LOOK.z)
    this.camera.updateMatrixWorld()
  }

  /** Pixels that one unit fills, one unit from the camera. */
  pixels(height: number): number {
    return height / 2 / Math.tan(THREE.MathUtils.degToRad(FOV / 2))
  }
}
