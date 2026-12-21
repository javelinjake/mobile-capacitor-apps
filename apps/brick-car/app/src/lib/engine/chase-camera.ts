import * as THREE from 'three'

export type CameraMode = 'chase' | 'close' | 'high' | 'side'

const PRESETS: Record<CameraMode, { distance: number, distanceScale: number, height: number, heightScale: number, lead: number, fov: number, side: number }> = {
  chase: { distance: 0.45, distanceScale: 2.3, height: 0.2, heightScale: 0.9, lead: 0.5, fov: 58, side: 0 },
  close: { distance: 0.25, distanceScale: 1.55, height: 0.1, heightScale: 0.55, lead: 0.7, fov: 66, side: 0 },
  high: { distance: 0.5, distanceScale: 2.0, height: 0.5, heightScale: 2.3, lead: 0.4, fov: 55, side: 0 },
  side: { distance: 0.3, distanceScale: 2.4, height: 0.1, heightScale: 0.7, lead: 0.2, fov: 56, side: 0.9 },
}

/**
 * Follows the car from behind. It follows a smoothed heading, not the car's own, so a spin or a flip does not whip the
 * view round, and it sizes itself to the car so a tall wing or a long chassis stays in frame. Steering is always
 * relative to the car, whichever view is used.
 */
export class ChaseCamera {
  mode: CameraMode = 'chase'
  locked = false
  private heading = 0
  private readonly position = new THREE.Vector3()
  private readonly target = new THREE.Vector3()
  private ready = false
  /** Given where the camera wants to be, how much of the way from the car it may go before scenery is in the way (0 to 1). */
  occlude: ((from: THREE.Vector3, to: THREE.Vector3) => number) | null = null
  /** Fraction of the wanted distance the camera got last frame: below 1 means scenery pushed it in. */
  clearance = 1

  constructor(readonly camera: THREE.PerspectiveCamera, private readonly carRadius: number) {}

  setMode(mode: CameraMode) {
    this.mode = mode
    this.camera.fov = PRESETS[mode].fov
    this.camera.updateProjectionMatrix()
  }

  snap() {
    this.ready = false
  }

  update(dt: number, carPosition: THREE.Vector3, carForward: THREE.Vector3, speed: number) {
    const preset = PRESETS[this.mode]
    const forwardAngle = Math.atan2(carForward.x, carForward.z)
    if (!this.ready)
      this.heading = forwardAngle
    else if (!this.locked)
      this.heading += Math.atan2(Math.sin(forwardAngle - this.heading), Math.cos(forwardAngle - this.heading)) * (1 - Math.exp(-dt * 3.5))

    const distance = preset.distance + preset.distanceScale * this.carRadius + Math.min(speed, 6) * 0.025
    const height = preset.height + preset.heightScale * this.carRadius
    const dx = Math.sin(this.heading)
    const dz = Math.cos(this.heading)
    const wanted = new THREE.Vector3(carPosition.x - dx * distance + dz * distance * preset.side, carPosition.y + height, carPosition.z - dz * distance - dx * distance * preset.side)
    const look = new THREE.Vector3(carPosition.x + dx * preset.lead * this.carRadius * 2, carPosition.y + this.carRadius * 0.15, carPosition.z + dz * preset.lead * this.carRadius * 2)

    // Scenery in the way pulls the camera in towards the car, never through the wall.
    if (this.occlude) {
      const free = Math.min(1, Math.max(0.2, this.occlude(look, wanted)))
      this.clearance = free
      wanted.lerpVectors(look, wanted, free)
    }

    if (!this.ready) {
      this.position.copy(wanted)
      this.target.copy(look)
      this.ready = true
    }
    else {
      const k = 1 - Math.exp(-dt * 9)
      this.position.lerp(wanted, k)
      this.target.lerp(look, 1 - Math.exp(-dt * 12))
    }
    this.camera.position.copy(this.position)
    this.camera.lookAt(this.target)
  }
}
