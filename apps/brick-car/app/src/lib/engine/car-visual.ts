import type { CarDocument, CompiledVehicle, DefinitionLookup } from '@ld/brick-car-core'
import type { VehicleSnapshot } from '@/lib/sim/vehicle-sim'
import { getDefinition } from '@ld/brick-car-core'
import * as THREE from 'three'
import { carBodyGeometry, carMaterial } from './part-geometry'
import { buildWheel } from './wheel-mesh'

/**
 * The car as it is drawn while driving: one body mesh and a steering, spinning, bouncing wheel at each wheel mount.
 * The body is built in lattice coordinates and turned into the vehicle frame (x left, y up, z forward, origin at the
 * centre of mass) by one matrix, so the drawing and the physics body can never disagree about where parts are.
 */
export class CarVisual {
  readonly root = new THREE.Group()
  private readonly wheels: Array<{ steer: THREE.Group, spin: THREE.Group }> = []
  private readonly geometry: THREE.BufferGeometry | null
  private readonly material = carMaterial()
  private readonly previous = { position: new THREE.Vector3(), rotation: new THREE.Quaternion(), locals: [] as THREE.Vector3[] }
  private readonly current = { position: new THREE.Vector3(), rotation: new THREE.Quaternion(), locals: [] as THREE.Vector3[] }
  private readonly tmpQuat = new THREE.Quaternion()

  /** `members` are the instance ids of the connected assembly that drives; loose pieces are not drawn on the car. */
  constructor(car: CarDocument, readonly vehicle: CompiledVehicle, members: ReadonlySet<string>, lookup: DefinitionLookup = getDefinition) {
    const [fx, fz] = vehicle.forward
    // Lattice (X, Y, Z) to vehicle (left, up, forward), then move the centre of mass to the origin.
    const turn = new THREE.Matrix4().set(
      fz,
      0,
      -fx,
      0,
      0,
      1,
      0,
      0,
      fx,
      0,
      fz,
      0,
      0,
      0,
      0,
      1,
    )
    const com = new THREE.Vector3(...vehicle.centreOfMass).applyMatrix4(turn)
    const matrix = new THREE.Matrix4().makeTranslation(-com.x, -com.y, -com.z).multiply(turn)

    const instances = car.instances.filter(instance => members.has(instance.id))
    this.geometry = carBodyGeometry(instances, lookup)
    if (this.geometry) {
      const body = new THREE.Mesh(this.geometry, this.material)
      body.matrixAutoUpdate = false
      body.matrix.copy(matrix)
      body.castShadow = true
      this.root.add(body)
    }

    for (const wheel of vehicle.wheels) {
      const hub = car.instances.find(instance => instance.id === wheel.instanceId)
      const parts = buildWheel(wheel, hub?.colour ?? 'yellow')
      parts.steer.position.set(...wheel.position)
      parts.steer.traverse((object) => {
        object.castShadow = true
      })
      this.root.add(parts.steer)
      this.wheels.push(parts)
      this.previous.locals.push(new THREE.Vector3(...wheel.position))
      this.current.locals.push(new THREE.Vector3(...wheel.position))
    }
  }

  /** Call after each physics tick with the new state. */
  push(snapshot: VehicleSnapshot) {
    this.previous.position.copy(this.current.position)
    this.previous.rotation.copy(this.current.rotation)
    snapshot.wheels.forEach((wheel, index) => {
      this.previous.locals[index]!.copy(this.current.locals[index]!)
      this.current.locals[index]!.set(...wheel.local)
      const parts = this.wheels[index]
      if (parts) {
        parts.steer.rotation.y = wheel.steerAngle
        parts.spin.rotation.x = wheel.spin
      }
    })
    this.current.position.set(...snapshot.position)
    this.current.rotation.set(...snapshot.rotation)
  }

  /** Place the car between the last two physics states. `alpha` is how far (0 to 1) the frame is between them. */
  draw(alpha: number) {
    this.root.position.lerpVectors(this.previous.position, this.current.position, alpha)
    this.tmpQuat.slerpQuaternions(this.previous.rotation, this.current.rotation, alpha)
    this.root.quaternion.copy(this.tmpQuat)
    this.wheels.forEach((parts, index) => {
      if (this.current.locals[index]!.lengthSq() > 0)
        parts.steer.position.lerpVectors(this.previous.locals[index]!, this.current.locals[index]!, alpha)
    })
  }

  /** Jump straight to a state with no blending (after a reset). */
  snap(snapshot: VehicleSnapshot) {
    this.push(snapshot)
    this.push(snapshot)
    this.draw(1)
  }

  dispose() {
    this.geometry?.dispose()
    this.material.dispose()
    this.root.traverse((object) => {
      if (object instanceof THREE.Mesh && object.geometry !== this.geometry)
        object.geometry.dispose()
    })
  }
}
