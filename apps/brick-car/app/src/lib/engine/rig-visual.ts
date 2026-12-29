import type { CarDocument, CompiledVehicle, DefinitionLookup } from '@ld/brick-car-core'
import type { RigState } from '@/lib/sim/car-rig'
import { getDefinition, vehicleAssembly } from '@ld/brick-car-core'
import * as THREE from 'three'
import { carBody } from './part-geometry'
import { buildWheel } from './wheel-mesh'

interface Moving {
  root: THREE.Group
  from: { position: THREE.Vector3, rotation: THREE.Quaternion }
  to: { position: THREE.Vector3, rotation: THREE.Quaternion }
  dispose: () => void
}

function moving(root: THREE.Group, dispose: () => void): Moving {
  return { root, from: { position: new THREE.Vector3(), rotation: new THREE.Quaternion() }, to: { position: new THREE.Vector3(), rotation: new THREE.Quaternion() }, dispose }
}

function aim(thing: Moving, position: readonly number[], rotation: readonly number[]) {
  thing.from.position.copy(thing.to.position)
  thing.from.rotation.copy(thing.to.rotation)
  thing.to.position.set(position[0]!, position[1]!, position[2]!)
  thing.to.rotation.set(rotation[0]!, rotation[1]!, rotation[2]!, rotation[3]!)
}

function between(thing: Moving, alpha: number) {
  thing.root.position.lerpVectors(thing.from.position, thing.to.position, alpha)
  thing.root.quaternion.slerpQuaternions(thing.from.rotation, thing.to.rotation, alpha)
}

/**
 * A car as it is drawn while driving: one body, a steering, spinning, bouncing wheel at each wheel mount, and any
 * clumps that have been knocked off. Bodies are built in lattice coordinates and turned into the vehicle frame (x left,
 * y up, z forward, origin at the centre of mass) by one matrix, so the drawing and the physics can never disagree
 * about where parts are. Every position it is given is of the car as it was built, broken or not.
 */
export class RigVisual {
  readonly group = new THREE.Group()
  /** Where the car (the part of it that still drives) is drawn now. */
  readonly root = new THREE.Group()
  private readonly main: Moving
  private readonly members: ReadonlySet<string>
  private readonly toVehicle: THREE.Matrix4
  private body: ReturnType<typeof carBody> | null = null
  private clumps: Moving[] = []
  private broken = ''
  private readonly wheels: Array<{ steer: THREE.Group, spin: THREE.Group, from: THREE.Vector3, to: THREE.Vector3 }>

  constructor(private readonly car: CarDocument, readonly vehicle: CompiledVehicle, private readonly lookup: DefinitionLookup = getDefinition) {
    const [fx, fz] = vehicle.forward
    // Lattice (X, Y, Z) to vehicle (left, up, forward), then move the centre of mass to the origin.
    const turn = new THREE.Matrix4().makeBasis(new THREE.Vector3(fz, 0, fx), new THREE.Vector3(0, 1, 0), new THREE.Vector3(-fx, 0, fz))
    const middle = new THREE.Vector3(...vehicle.centreOfMass).applyMatrix4(turn)
    this.toVehicle = new THREE.Matrix4().makeTranslation(-middle.x, -middle.y, -middle.z).multiply(turn)
    this.members = new Set(vehicleAssembly(car, lookup)?.instanceIds ?? [])
    this.main = moving(this.root, () => {})
    this.group.add(this.root)
    this.wheels = vehicle.wheels.map((wheel) => {
      const parts = this.wheelOf(wheel.instanceId)!
      parts.steer.position.set(...wheel.position)
      this.root.add(parts.steer)
      return { ...parts, from: new THREE.Vector3(...wheel.position), to: new THREE.Vector3(...wheel.position) }
    })
    this.build([])
  }

  private wheelOf(id: string) {
    const wheel = this.vehicle.wheels.find(other => other.instanceId === id)
    return wheel ? buildWheel(wheel, this.car.instances.find(instance => instance.id === id)?.colour ?? 'yellow') : null
  }

  private bodyOf(ids: ReadonlySet<string>) {
    const body = carBody(this.car.instances.filter(instance => ids.has(instance.id)), this.lookup)
    body.group.matrixAutoUpdate = false
    body.group.matrix.copy(this.toVehicle)
    return body
  }

  /** Draw the car with these clumps off it. Done again only when that changes. */
  private build(clumps: ReadonlyArray<readonly string[]>) {
    this.body?.dispose()
    this.body?.group.removeFromParent()
    for (const clump of this.clumps) {
      clump.root.removeFromParent()
      clump.dispose()
    }
    const off = new Set(clumps.flat())
    this.body = this.bodyOf(new Set([...this.members].filter(id => !off.has(id))))
    this.root.add(this.body.group)
    this.wheels.forEach((parts, index) => {
      parts.steer.visible = !off.has(this.vehicle.wheels[index]!.instanceId)
    })
    this.clumps = clumps.map((ids) => {
      const root = new THREE.Group()
      const body = this.bodyOf(new Set(ids))
      root.add(body.group)
      for (const id of ids) {
        const wheel = this.wheelOf(id)
        if (!wheel)
          continue
        wheel.steer.position.set(...this.vehicle.wheels.find(other => other.instanceId === id)!.position)
        root.add(wheel.steer)
      }
      this.group.add(root)
      return moving(root, body.dispose)
    })
  }

  /** Call after each physics tick with the new state. */
  push(state: RigState) {
    const broken = state.clumps.map(clump => clump.ids[0]).join()
    if (broken !== this.broken) {
      this.broken = broken
      const kept = new Map(this.clumps.map((clump, index) => [index, clump.to] as const))
      this.build(state.clumps.map(clump => clump.ids))
      // Pieces that were off already carry on; new ones start where the car was.
      this.clumps.forEach((clump, index) => {
        const { position, rotation } = kept.get(index) ?? this.main.to
        clump.to.position.copy(position)
        clump.to.rotation.copy(rotation)
      })
    }
    aim(this.main, state.position, state.rotation)
    state.clumps.forEach((clump, index) => aim(this.clumps[index]!, clump.position, clump.rotation))
    state.wheels.forEach((wheel, index) => {
      const parts = this.wheels[index]
      if (!parts || !wheel)
        return
      parts.from.copy(parts.to)
      parts.to.set(...wheel.local)
      parts.steer.rotation.y = wheel.steerAngle
      parts.spin.rotation.x = wheel.spin
    })
  }

  /** Place the car between the last two physics states. `alpha` is how far (0 to 1) the frame is between them. */
  draw(alpha: number) {
    between(this.main, alpha)
    for (const clump of this.clumps)
      between(clump, alpha)
    for (const { steer, from, to } of this.wheels)
      steer.position.lerpVectors(from, to, alpha)
  }

  dispose() {
    this.body?.dispose()
    for (const clump of this.clumps)
      clump.dispose()
  }
}
