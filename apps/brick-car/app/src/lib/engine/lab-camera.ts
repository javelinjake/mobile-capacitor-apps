import type { EnduranceSpec } from '@ld/brick-car-core'
import * as THREE from 'three'

/**
 * The crash lab is watched, not driven: a camera on a stand beside the wall, or beside the spot cars are dropped on,
 * that turns to follow the car in.
 */
export class LabCamera {
  private readonly look = new THREE.Vector3()
  private ready = false

  constructor(private readonly camera: THREE.PerspectiveCamera, private readonly spec: EnduranceSpec, private readonly radius: number) {}

  snap() {
    this.ready = false
  }

  update(dt: number, car: THREE.Vector3) {
    const [x, y, z] = this.spec.target
    const back = 1.6 + this.radius * 2.6
    const wall = this.spec.test === 'wall'
    this.camera.position.set(x + back, y + 0.45 + this.radius * 0.7, z - (wall ? 0.6 + this.radius * 2.4 : back * 0.5))
    if (this.camera.fov !== 52) {
      this.camera.fov = 52
      this.camera.updateProjectionMatrix()
    }
    // Towards the car, but never so far round that the place it is going to hit is out of the picture.
    const wanted = wall ? new THREE.Vector3(x, y + 0.3, Math.max(car.z, z - 2.4 - this.radius * 2)) : new THREE.Vector3(x, Math.max(0.3, car.y * 0.8), car.z)
    if (this.ready)
      this.look.lerp(wanted, 1 - Math.exp(-dt * 10))
    else
      this.look.copy(wanted)
    this.ready = true
    this.camera.lookAt(this.look)
  }
}
