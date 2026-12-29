import type { RigidBody } from '@dimforge/rapier3d-compat'
import type { CarDocument, CompiledVehicle, Knock, PhysicsConfiguration, Vec3 } from '@ld/brick-car-core'
import type { V3 } from './vec'
import type { Pose, VehicleOptions, VehicleSnapshot, WheelState } from './vehicle-sim'
import type { BodyPose, SimWorld } from './world'
import { breakCar, compileVehicle, getDefinition, IMPACT_V1, STRENGTH_V1, vehicleAssembly } from '@ld/brick-car-core'
import { add, cross, dot, length, normalize, rotate, rotateInverse, scale, sub } from './vec'
import { VehicleSim } from './vehicle-sim'
import { poseOf } from './world'

/** A clump of pieces that has come off, still joined to itself. Its pose is of the whole car's own frame. */
export interface LooseClump extends BodyPose {
  ids: string[]
}

/** Everything needed to draw a car, broken or not. All of it is in the frame of the car as it was built. */
export interface RigState extends BodyPose {
  /** One for each wheel the car was built with. Null once it has come off. */
  wheels: Array<WheelState | null>
  clumps: LooseClump[]
}

export interface Breakage {
  /** The pieces that came off, in clumps. */
  clumps: string[][]
  /** How hard the knock was, m/s. */
  strength: number
  /** Where it was hit, in the world. */
  point: V3
}

interface Clump {
  ids: string[]
  body: RigidBody
  /** The clump's own middle, in the frame of the car as built. */
  offset: V3
}

/**
 * A car that can break. It drives as one solid body; when it is hit hard enough the rules say which pieces let go, and
 * they become bodies of their own while the car carries on with what is left. Every position it reports is of the car
 * as it was built, so nothing that draws or records it has to know that its middle has moved.
 */
export class CarRig {
  sim: VehicleSim
  /** Called with every knock, whether or not it broke anything. */
  onKnock: ((strength: number, point: V3) => void) | null = null
  onBreak: ((breakage: Breakage) => void) | null = null
  /** False for a run that must not lose pieces. */
  breakable = true
  /** Every knock counts this many times over. Only for show: the last throw in the crash lab. */
  frailty = 1
  readonly vehicle: CompiledVehicle
  readonly members: readonly string[]
  private attached: Set<string>
  private offset: V3 = [0, 0, 0]
  private clumps: Clump[] = []
  private options: VehicleOptions
  private spawn: Pose
  private before: V3 = [0, 0, 0]
  private crash: { change: V3, ticks: number, point: V3, from: V3 } | null = null
  private airTicks = 0
  private falling: V3 = [0, 0, 0]
  private quiet = 0
  private lastStrength = 0

  constructor(private readonly world: SimWorld, private readonly car: CarDocument, vehicle: CompiledVehicle, private readonly config: PhysicsConfiguration, spawn: Pose, options: VehicleOptions) {
    this.vehicle = vehicle
    this.members = vehicleAssembly(car, getDefinition)?.instanceIds ?? []
    this.attached = new Set(this.members)
    this.options = options
    this.spawn = spawn
    this.sim = new VehicleSim(world, vehicle, config, spawn, options)
  }

  get command() {
    return this.sim.command
  }

  set command(command) {
    this.sim.command = command
  }

  /** The share of the car's pieces still on it, 0 to 1. */
  get kept() {
    return this.members.length === 0 ? 1 : this.attached.size / this.members.length
  }

  get isWhole() {
    return this.clumps.length === 0
  }

  setOptions(options: Partial<VehicleOptions>) {
    this.options = { ...this.options, ...options }
    this.sim.setOptions(options)
  }

  snapshot(): VehicleSnapshot {
    return this.sim.snapshot()
  }

  /** Where the car as built would be: the frame everything is drawn in. */
  state(): RigState {
    const snapshot = this.sim.snapshot()
    const { rotation } = snapshot
    const wheels = this.vehicle.wheels.map((wheel) => {
      const index = this.sim.vehicle.wheels.findIndex(other => other.instanceId === wheel.instanceId)
      const state = snapshot.wheels[index]
      return state ? { ...state, local: add(state.local, this.offset) } : this.attached.has(wheel.instanceId) ? resting(wheel.position) : null
    })
    return {
      position: sub(snapshot.position, rotate(rotation, this.offset)),
      rotation,
      wheels,
      clumps: this.clumps.map(({ ids, body, offset }) => {
        const pose = poseOf(body)
        return { ids, position: sub(pose.position, rotate(pose.rotation, offset)), rotation: pose.rotation }
      }),
    }
  }

  /** Before the world steps. */
  applyForces(dt: number) {
    this.falling = this.velocity()
    this.sim.applyForces(dt)
    this.before = this.velocity()
  }

  /** After the world has stepped: read the car back, and see whether anything hit it. */
  refresh(dt: number) {
    this.sim.refreshSnapshot()
    this.quiet = Math.max(0, this.quiet - dt)
    if (this.quiet === 0)
      this.lastStrength = 0
    this.feelCrash(dt)
    this.feelLanding()
  }

  private velocity(): V3 {
    const v = this.sim.body.linvel()
    return [v.x, v.y, v.z]
  }

  /** What touching something did to the car's speed this tick: everything the wheels, the air and gravity did not. */
  private feelCrash(dt: number) {
    const now = this.velocity()
    const change = sub(now, add(this.before, [0, -this.config.gravity * dt, 0]))
    const size = length(change)
    if (this.crash) {
      this.crash.change = add(this.crash.change, change)
      this.crash.ticks++
      const total = length(this.crash.change)
      if (size < total * IMPACT_V1.quietShare || this.crash.ticks >= IMPACT_V1.windowTicks) {
        const { change: whole, point, from } = this.crash
        this.crash = null
        this.knock(whole, point, from)
      }
    }
    else if (size > STRENGTH_V1.safeSpeedChange * 0.5) {
      this.crash = { change, ticks: 1, point: this.touchPoint(change), from: this.before }
    }
  }

  /** Coming down on the wheels. The springs stop the car over several ticks, so it is felt all at once instead. */
  private feelLanding() {
    const { groundedWheels, wheels } = this.sim.snapshot()
    if (groundedWheels === 0) {
      this.airTicks++
      return
    }
    const drop = -this.falling[1]
    if (this.airTicks >= IMPACT_V1.airTicks && drop > STRENGTH_V1.safeSpeedChange) {
      const down = wheels.filter(wheel => wheel.inContact)
      const point = scale(down.reduce<V3>((sum, wheel) => add(sum, wheel.centre), [0, 0, 0]), 1 / down.length)
      this.knock([0, drop * IMPACT_V1.landingShare, 0], point, this.falling)
    }
    this.airTicks = 0
  }

  /** Where the car is being touched, in the world. With no contact left to ask, the side of it that faces the push. */
  private touchPoint(change: V3): V3 {
    const points: V3[] = []
    this.sim.eachContact(point => points.push(point))
    if (points.length > 0)
      return scale(points.reduce<V3>((sum, point) => add(sum, point), [0, 0, 0]), 1 / points.length)
    const { position, rotation } = this.sim.snapshot()
    const towards = rotateInverse(rotation, scale(normalize(change), -1))
    let best: V3 = [0, 0, 0]
    for (const box of this.sim.vehicle.boxes) {
      const corner: V3 = [box.centre[0] + Math.sign(towards[0]) * box.half[0], box.centre[1] + Math.sign(towards[1]) * box.half[1], box.centre[2] + Math.sign(towards[2]) * box.half[2]]
      if (dot(corner, towards) > dot(best, towards))
        best = corner
    }
    return add(position, rotate(rotation, best))
  }

  /** From the car's frame to the frame its bricks were placed in. */
  private toLattice(vector: V3): Vec3 {
    const [fx, fz] = this.vehicle.forward
    return [vector[0] * fz + vector[2] * fx, vector[1], -vector[0] * fx + vector[2] * fz]
  }

  private knock(change: V3, point: V3, from: V3) {
    const strength = length(change)
    if (strength <= STRENGTH_V1.safeSpeedChange || (this.quiet > 0 && strength < this.lastStrength * IMPACT_V1.harder))
      return
    this.quiet = IMPACT_V1.settleSeconds
    this.lastStrength = strength
    this.onKnock?.(strength, point)
    if (!this.breakable)
      return
    const { position, rotation } = this.sim.snapshot()
    const inCar = this.toLattice(rotateInverse(rotation, sub(point, position)))
    const com = this.sim.vehicle.centreOfMass
    const knock: Knock = { point: [inCar[0] + com[0], inCar[1] + com[1], inCar[2] + com[2]], change: this.toLattice(rotateInverse(rotation, scale(change, this.frailty))) }
    const instances = this.car.instances.filter(instance => this.attached.has(instance.id))
    const { kept, clumps } = breakCar(instances, knock, getDefinition)
    if (clumps.length > 0)
      this.fallApart(kept, clumps, strength, point, from)
  }

  private fallApart(kept: readonly string[], clumps: string[][], strength: number, point: V3, from: V3) {
    const pose = this.sim.snapshot()
    const frame = sub(pose.position, rotate(pose.rotation, this.offset))
    const now = this.velocity()
    const spin = pose.angularVelocity
    const carried = this.sim.handOver()
    this.attached = new Set(kept)
    const left = this.part(kept)
    const moved = rotate(pose.rotation, sub(left.offset, this.offset))
    this.sim.dispose()
    this.offset = left.offset
    this.sim = new VehicleSim(this.world, left.vehicle, this.config, { position: add(frame, rotate(pose.rotation, left.offset)), yaw: 0 }, this.options)
    this.sim.takeOver({ ...carried, rotation: pose.rotation, linear: add(now, cross(spin, moved)), angular: spin })

    for (const ids of clumps) {
      const { vehicle, offset } = this.part(ids)
      const centre = add(frame, rotate(pose.rotation, offset))
      const out = normalize(sub(centre, point))
      const speed = add(add(scale(from, IMPACT_V1.carryOn), scale(now, 1 - IMPACT_V1.carryOn)), add(scale(out, strength * IMPACT_V1.fling), [0, strength * IMPACT_V1.lift, 0]))
      this.addClump(ids, vehicle, offset, { position: centre, rotation: pose.rotation }, speed, scale(cross([0, 1, 0], add(out, scale(from, 0.1))), strength * 1.4))
    }
    this.onBreak?.({ clumps, strength, point })
  }

  /** Some of the car's pieces as a solid thing, and where its middle is in the frame of the car as built. */
  private part(ids: readonly string[]): { vehicle: CompiledVehicle, offset: V3 } {
    const wanted = new Set(ids)
    const compiled = compileVehicle({ ...this.car, rootInstanceId: null, instances: this.car.instances.filter(instance => wanted.has(instance.id)) }, getDefinition, { wheelsOptional: true })
    if (!compiled.ok)
      throw new Error('A part of a car that drives has to be a solid thing.')
    const [fx, fz] = this.vehicle.forward
    const [x, y, z] = sub(compiled.vehicle.centreOfMass, this.vehicle.centreOfMass)
    return { vehicle: compiled.vehicle, offset: [x * fz - z * fx, y, x * fx + z * fz] }
  }

  private addClump(ids: string[], vehicle: CompiledVehicle, offset: V3, pose: BodyPose, linear: V3, angular: V3) {
    const R = this.world.rapier
    const [x, y, z, w] = pose.rotation
    const body = this.world.world.createRigidBody(R.RigidBodyDesc.dynamic()
      .setTranslation(...pose.position)
      .setRotation({ x, y, z, w })
      .setLinvel(...linear)
      .setAngvel({ x: angular[0], y: angular[1], z: angular[2] })
      .setAdditionalMassProperties(Math.max(vehicle.mass, 0.004), { x: 0, y: 0, z: 0 }, { x: Math.max(vehicle.inertia[0], 1e-5), y: Math.max(vehicle.inertia[1], 1e-5), z: Math.max(vehicle.inertia[2], 1e-5) }, { x: 0, y: 0, z: 0, w: 1 })
      .setLinearDamping(0.15)
      .setAngularDamping(0.5)
      .setCcdEnabled(true))
    const solid = (shape: InstanceType<typeof R.ColliderDesc>, at: Vec3) => this.world.world.createCollider(shape.setTranslation(...at).setDensity(0).setFriction(0.55).setRestitution(0.2), body)
    for (const box of vehicle.boxes)
      solid(R.ColliderDesc.cuboid(...box.half), box.centre)
    // A wheel lies along the car's own left-right axis; a cylinder stands up, so it is turned on to its side.
    for (const wheel of vehicle.wheels)
      solid(R.ColliderDesc.cylinder(wheel.width / 2, wheel.radius).setRotation({ x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 }), wheel.position)
    this.clumps.push({ ids, body, offset })
  }

  /** Put the car down whole again: every piece back on, no motion, nothing left on the floor. */
  reset(pose: Pose = this.spawn) {
    for (const clump of this.clumps)
      this.world.removeBody(clump.body)
    this.clumps = []
    this.crash = null
    this.airTicks = 0
    this.quiet = 0
    this.lastStrength = 0
    if (this.attached.size !== this.members.length) {
      this.sim.dispose()
      this.attached = new Set(this.members)
      this.offset = [0, 0, 0]
      this.sim = new VehicleSim(this.world, this.vehicle, this.config, pose, this.options)
    }
    this.sim.reset(pose)
  }

  /** Throw the car: used by the crash lab. Down the car's own forward direction, m/s. */
  launch(speed: number) {
    const forward = rotate(this.sim.snapshot().rotation, [0, 0, 1])
    this.sim.body.setLinvel({ x: forward[0] * speed, y: forward[1] * speed, z: forward[2] * speed }, true)
  }

  dispose() {
    for (const clump of this.clumps)
      this.world.removeBody(clump.body)
    this.sim.dispose()
  }
}

function resting(position: Vec3): WheelState {
  return { centre: [0, 0, 0], local: [...position], spin: 0, steerAngle: 0, compression: 0, inContact: false, surface: null, sliding: false, load: 0 }
}
