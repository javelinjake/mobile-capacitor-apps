import type { Collider, RigidBody, TempContactManifold } from '@dimforge/rapier3d-compat'
import type { CompiledVehicle, PhysicsConfiguration, SurfaceId } from '@ld/brick-car-core'
import type { Quat, V3 } from './vec'
import type { SimWorld } from './world'
import { approach, brakeOrReverse, clamp, downforce, dragForce, motorForce, motorForcePerWheel, slideTurn, steeringAngle, wheelForces } from '@ld/brick-car-core'
import { add, cross, dot, normalize, quatFromYawPitch, rotate, rotateInverse, scale, sub } from './vec'

/** What the player is holding. Steer is positive to the left, in the car's own frame. */
export interface DriveCommand {
  steer: number
  throttle: number
  brake: number
  /** Waiting for the start: the brakes are on, and holding them never turns into reverse. */
  parked?: boolean
}

export interface VehicleOptions {
  steeringHelp: boolean
  /** False in gravity-only challenges: no motor and no reverse. */
  motor: boolean
}

export interface WheelState {
  /** Where the wheel's centre is in the world. */
  centre: V3
  /** Where the wheel's centre is relative to the car body, in the car's own frame (for drawing). */
  local: V3
  /** Wheel rotation about its own axle, radians, for drawing. */
  spin: number
  steerAngle: number
  /** How far the wheel has moved up into the body, 0 to 1 of travel. */
  compression: number
  inContact: boolean
  surface: SurfaceId | null
  sliding: boolean
  load: number
}

export interface VehicleSnapshot {
  position: V3
  rotation: Quat
  linearVelocity: V3
  angularVelocity: V3
  forwardSpeed: number
  /** Speed sideways across the car (positive to the left), m/s. */
  lateralSpeed: number
  /** What the player was holding on the last tick. */
  command: DriveCommand
  /** Horizontal speed, m/s. */
  speed: number
  wheels: WheelState[]
  upsideDown: boolean
  reversing: boolean
  groundedWheels: number
  /** True when the body (not a wheel) is touching something. */
  bodyContact: boolean
  /** True when the body is touching a wall or prop (not just the ground). */
  hitSolid: boolean
}

export interface Pose {
  /** Centre of mass in the world. */
  position: V3
  yaw: number
  /** Nose-down tilt, to start on a slope. */
  pitch?: number
}

/**
 * One car in the physics world: a single rigid body with the mass, centre of mass and inertia worked out from its
 * parts, and a ray-cast model at each wheel. Each wheel pushes up with a spring and damper, and the tyre force model
 * from the rules package decides how hard it can push along and across the wheel.
 */
export class VehicleSim {
  readonly body: RigidBody
  private readonly colliders: Collider[] = []
  private readonly spring: number
  private readonly damper: number
  private steerInput = 0
  private throttleInput = 0
  private brakeInput = 0
  private brakeHeld = 0
  /** How far into a slide the car is, 0 to 1. */
  private slide = 0
  /** Where a parked car came to rest: tyres that only push back once they slip would let it creep down a hill. */
  private parkedAt: { x: number, z: number } | null = null
  private reversing = false
  private spins: number[]
  private compressionState: number[]
  private wheelStates: WheelState[] = []
  private lastBodyContact = false
  private options: VehicleOptions
  command: DriveCommand = { steer: 0, throttle: 0, brake: 0 }

  constructor(
    private readonly sim: SimWorld,
    readonly vehicle: CompiledVehicle,
    private readonly config: PhysicsConfiguration,
    pose: Pose,
    options: VehicleOptions,
  ) {
    this.options = options
    const R = sim.rapier
    // A wreck can have no wheels left at all.
    const count = Math.max(1, vehicle.wheels.length)
    const perWheelWeight = (vehicle.mass * config.gravity) / count
    this.spring = perWheelWeight / (config.suspension.restCompression * config.suspension.travel)
    this.damper = 2 * config.suspension.dampingRatio * Math.sqrt(this.spring * (vehicle.mass / count))
    this.spins = vehicle.wheels.map(() => 0)
    this.compressionState = vehicle.wheels.map(() => config.suspension.restCompression)

    const q = quatFromYawPitch(pose.yaw, pose.pitch ?? 0)
    const description = R.RigidBodyDesc.dynamic()
      .setTranslation(...pose.position)
      .setRotation({ x: q[0], y: q[1], z: q[2], w: q[3] })
      .setAdditionalMassProperties(vehicle.mass, { x: 0, y: 0, z: 0 }, { x: vehicle.inertia[0], y: vehicle.inertia[1], z: vehicle.inertia[2] }, { x: 0, y: 0, z: 0, w: 1 })
      .setCcdEnabled(true)
      .setAngularDamping(config.body.angularDamping)
      .setCanSleep(false)
    this.body = sim.world.createRigidBody(description)
    for (const box of vehicle.boxes) {
      const collider = sim.world.createCollider(
        R.ColliderDesc.cuboid(box.half[0], box.half[1], box.half[2])
          .setTranslation(...box.centre)
          .setDensity(0)
          .setFriction(config.body.friction)
          .setRestitution(config.body.restitution),
        this.body,
      )
      this.colliders.push(collider)
    }
    this.refreshSnapshot()
  }

  setOptions(options: Partial<VehicleOptions>) {
    this.options = { ...this.options, ...options }
  }

  private pose(): { position: V3, rotation: Quat } {
    const t = this.body.translation()
    const r = this.body.rotation()
    return { position: [t.x, t.y, t.z], rotation: [r.x, r.y, r.z, r.w] }
  }

  /** Apply the player's input, the wheels and the air to the body for one tick. Call before the world steps. */
  applyForces(dt: number) {
    const { config, vehicle, body } = this
    const { steering, suspension, brakes, tyres } = config
    const { position, rotation } = this.pose()
    const lv = body.linvel()
    const linear: V3 = [lv.x, lv.y, lv.z]
    const local = rotateInverse(rotation, linear)
    const forwardSpeed = local[2]

    // Input: the player's buttons ramp towards the requested value, never jump.
    const reversing = this.command.steer === 0 || (Math.sign(this.command.steer) !== Math.sign(this.steerInput) && this.steerInput !== 0)
    const steerRate = reversing ? steering.returnRate : steering.inputRate
    this.steerInput = approach(this.steerInput, clamp(this.command.steer, -1, 1), steerRate, dt)
    this.throttleInput = approach(this.throttleInput, clamp(this.command.throttle, 0, 1), steering.pedalRate, dt)
    this.brakeInput = approach(this.brakeInput, clamp(this.command.brake, 0, 1), steering.pedalRate * brakes.pedalRateScale, dt)
    // Time spent holding the brake while stopped: reverse only begins after a deliberate pause at standstill.
    const stoppedNow = Math.abs(forwardSpeed) < brakes.stoppedSpeed || forwardSpeed < 0
    this.brakeHeld = !this.command.parked && this.command.brake > brakes.reverseHold && stoppedNow ? this.brakeHeld + dt : 0

    const braking = brakeOrReverse(config, this.brakeInput, forwardSpeed, this.brakeHeld, this.options.motor)
    this.reversing = braking.reversing
    const throttle = this.options.motor ? (braking.reversing ? braking.throttle : this.throttleInput) : 0
    const { slide } = config
    const sliding = this.options.motor && !this.command.parked && this.command.throttle > 0.5 && this.command.brake > 0.5 && forwardSpeed > slide.minSpeed
    this.slide = approach(this.slide, sliding ? 1 : 0, sliding ? slide.inRate : slide.outRate, dt)
    const brake = sliding ? 0 : braking.brake
    const totalDrive = this.options.motor ? motorForce(config, forwardSpeed, throttle) : 0
    const driven = vehicle.wheels.filter(wheel => wheel.drive).length
    const perWheelDrive = motorForcePerWheel(totalDrive, driven)

    const down = rotate(rotation, [0, -1, 0])
    const states: WheelState[] = []
    const av = body.angvel()
    const angular: V3 = [av.x, av.y, av.z]
    // The body's centre of mass is its origin, so the speed of any point is the linear speed plus spin x offset.
    const velocityAt = (point: V3): V3 => add(linear, cross(angular, sub(point, position)))

    vehicle.wheels.forEach((wheel, index) => {
      // The wheel hangs from a point a little above its resting place, so the resting spring is part-compressed.
      const hardpoint = add(position, rotate(rotation, [wheel.position[0], wheel.position[1] + suspension.restCompression * suspension.travel, wheel.position[2]]))
      const reach = wheel.radius + suspension.travel
      const ray = new this.sim.rapier.Ray({ x: hardpoint[0], y: hardpoint[1], z: hardpoint[2] }, { x: down[0], y: down[1], z: down[2] })
      const hit = this.sim.world.castRayAndGetNormal(ray, reach, true, undefined, undefined, undefined, body)

      const angle = wheel.steer ? steeringAngle(config, this.steerInput, forwardSpeed, this.options.steeringHelp) * wheel.steerDirection : 0
      if (!hit) {
        this.compressionState[index] = approach(this.compressionState[index]!, 0, suspension.droopRate, dt)
        states.push({
          centre: add(hardpoint, scale(down, suspension.travel)),
          local: add(wheel.position, [0, suspension.restCompression * suspension.travel - suspension.travel, 0]),
          spin: this.spins[index]!,
          steerAngle: angle,
          compression: this.compressionState[index]!,
          inContact: false,
          surface: null,
          sliding: false,
          load: 0,
        })
        return
      }

      let normal: V3 = [hit.normal.x, hit.normal.y, hit.normal.z]
      if (normal[1] < 0)
        normal = scale(normal, -1)
      const extension = clamp(hit.timeOfImpact - wheel.radius, 0, suspension.travel)
      const overshoot = Math.max(0, wheel.radius - hit.timeOfImpact)
      const compression = suspension.travel - extension
      const contact = add(hardpoint, scale(down, hit.timeOfImpact))
      const centre = add(hardpoint, scale(down, extension))
      const approachSpeed = -dot(velocityAt(hardpoint), normal)
      const load = Math.max(0, this.spring * (compression + overshoot * suspension.bumpStiffness) + this.damper * approachSpeed)
      this.compressionState[index] = compression / suspension.travel

      const surface = this.sim.surfaceOf(hit.collider)
      const heading = rotate(rotation, [Math.sin(angle), 0, Math.cos(angle)])
      const forward = normalize(sub(heading, scale(normal, dot(heading, normal))))
      const side = cross(normal, forward)
      const contactVelocity = velocityAt(contact)
      const longitudinalSpeed = dot(contactVelocity, forward)
      const lateralSpeed = dot(contactVelocity, side)

      const forces = wheelForces(config, {
        tyre: wheel.tyre,
        surface,
        load,
        longitudinalSpeed,
        lateralSpeed,
        driveForce: wheel.drive ? perWheelDrive : 0,
        brake: wheel.brake ? brake : 0,
        hold: wheel.position[2] < 0 ? 1 - this.slide * (1 - slide.rearGrip) : 1,
        effectiveMass: (vehicle.mass / vehicle.wheels.length) * tyres.effectiveMassShare,
        dt,
      })
      const force = add(add(scale(normal, load), scale(forward, forces.longitudinal)), scale(side, forces.lateral))
      const impulse = scale(force, dt)
      body.applyImpulseAtPoint({ x: impulse[0], y: impulse[1], z: impulse[2] }, { x: centre[0], y: centre[1], z: centre[2] }, true)

      const locked = brake > brakes.lockThreshold && forces.sliding
      this.spins[index]! += (locked ? 0 : longitudinalSpeed / wheel.radius) * dt
      states.push({ centre, local: rotateInverse(rotation, sub(centre, position)), spin: this.spins[index]!, steerAngle: angle, compression: this.compressionState[index]!, inContact: true, surface, sliding: forces.sliding, load })
    })

    // Air: drag from the car's exposed area, and the downforce of each wing where it sits.
    const drag = dragForce(config, local, { front: vehicle.aero.frontArea, side: vehicle.aero.sideArea, top: vehicle.aero.topArea })
    const dragWorld = scale(rotate(rotation, drag), dt)
    body.applyImpulse({ x: dragWorld[0], y: dragWorld[1], z: dragWorld[2] }, true)
    for (const wing of vehicle.aero.wings) {
      const wingForce = rotate(rotation, [0, -downforce(wing.downforce, Math.max(0, forwardSpeed)), 0])
      const wingPoint = add(position, rotate(rotation, wing.position))
      const wingImpulse = scale(wingForce, dt)
      body.applyImpulseAtPoint({ x: wingImpulse[0], y: wingImpulse[1], z: wingImpulse[2] }, { x: wingPoint[0], y: wingPoint[1], z: wingPoint[2] }, true)
      const extra = dragForce(config, local, { front: wing.dragArea, side: 0, top: 0 })
      const extraWorld = scale(rotate(rotation, extra), dt)
      body.applyImpulse({ x: extraWorld[0], y: extraWorld[1], z: extraWorld[2] }, true)
    }

    if (this.slide > 0 && states.some(state => state.inContact)) {
      const spin = rotateInverse(rotation, angular)
      const turn = slideTurn(config, { steer: this.steerInput, leftSpeed: local[0], forwardSpeed, yawRate: spin[1] }) * this.slide
      const torque = rotate(rotation, [0, turn * vehicle.inertia[1] * dt, 0])
      body.applyTorqueImpulse({ x: torque[0], y: torque[1], z: torque[2] }, true)
    }

    // Steering help damps spin while the player is steering. It never straightens the car by itself.
    if (this.slide === 0 && this.options.steeringHelp && Math.abs(this.steerInput) > steering.helpSteerThreshold) {
      const spin = rotateInverse(rotation, angular)
      const torque = rotate(rotation, [0, -steering.helpYawDamping * Math.abs(this.steerInput) * vehicle.inertia[1] * spin[1] * dt, 0])
      body.applyTorqueImpulse({ x: torque[0], y: torque[1], z: torque[2] }, true)
    }

    // Steering help also calms a car tumbling in the air, so a jump can be landed. It adds no weight and moves nothing:
    // with help off the car tumbles as physics says.
    if (this.options.steeringHelp && states.every(state => !state.inContact)) {
      const spin = rotateInverse(rotation, angular)
      const damp = steering.helpAirDamping * dt
      const torque = rotate(rotation, [-damp * vehicle.inertia[0] * spin[0], 0, -damp * vehicle.inertia[2] * spin[2]])
      body.applyTorqueImpulse({ x: torque[0], y: torque[1], z: torque[2] }, true)
    }

    this.holdParked(dt)
    this.wheelStates = states
  }

  /** Keep a car that is parked, and has stopped, on its spot. Its springs still move it up and down. */
  private holdParked(dt: number) {
    const { x, z } = this.body.translation()
    const speed = this.body.linvel()
    if (!this.command.parked || (!this.parkedAt && Math.hypot(speed.x, speed.z) > this.config.brakes.stoppedSpeed)) {
      this.parkedAt = null
      return
    }
    this.parkedAt ??= { x, z }
    this.body.setLinvel({ x: (this.parkedAt.x - x) * 0.5 / dt, y: speed.y, z: (this.parkedAt.z - z) * 0.5 / dt }, true)
  }

  /** Read the body back after the world has stepped. */
  refreshSnapshot() {
    const body = this.body
    const t = body.translation()
    const r = body.rotation()
    const lv = body.linvel()
    const av = body.angvel()
    const rotation: Quat = [r.x, r.y, r.z, r.w]
    const local = rotateInverse(rotation, [lv.x, lv.y, lv.z])
    const up = rotate(rotation, [0, 1, 0])
    let bodyContact = false
    let hitSolid = false
    this.eachTouch((other) => {
      bodyContact = true
      if (this.sim.solidKindOf(other))
        hitSolid = true
    })
    this.lastBodyContact = bodyContact
    this.snapshotCache = {
      position: [t.x, t.y, t.z],
      rotation,
      linearVelocity: [lv.x, lv.y, lv.z],
      angularVelocity: [av.x, av.y, av.z],
      forwardSpeed: local[2],
      lateralSpeed: local[0],
      command: { steer: this.steerInput, throttle: this.throttleInput, brake: this.brakeInput },
      // Ground speed. The vertical part is left out: it is dominated by gravity's share of the last step.
      speed: Math.hypot(lv.x, lv.z),
      wheels: this.wheelStates,
      upsideDown: up[1] < this.config.body.uprightMin,
      reversing: this.reversing,
      groundedWheels: this.wheelStates.filter(wheel => wheel.inContact).length,
      bodyContact: this.lastBodyContact,
      hitSolid,
    }
  }

  /** Everything the car's bricks (not its wheels) are touching now. */
  private eachTouch(touch: (other: Collider, manifold: TempContactManifold) => void) {
    for (const collider of this.colliders) {
      this.sim.world.contactPairsWith(collider, (other) => {
        this.sim.world.contactPair(collider, other, (manifold) => {
          for (let i = 0; i < manifold.numContacts(); i++) {
            if (manifold.contactDist(i) < this.config.body.contactDistance) {
              touch(other, manifold)
              return
            }
          }
        })
      })
    }
  }

  /** Each point in the world where the car's bricks are touching something. */
  eachContact(visit: (point: V3) => void) {
    this.eachTouch((_, manifold) => {
      for (let i = 0; i < manifold.numSolverContacts(); i++) {
        const point = manifold.solverContactPoint(i)
        if (point)
          visit([point.x, point.y, point.z])
      }
    })
  }

  /** What the player is part-way through doing, for a car that carries on with some pieces missing. */
  handOver() {
    return { inputs: [this.steerInput, this.throttleInput, this.brakeInput] as const, command: this.command }
  }

  /** Carry on from another car: the same motion and the same thumbs on the controls. */
  takeOver(motion: ReturnType<VehicleSim['handOver']> & { rotation: Quat, linear: V3, angular: V3 }) {
    const [x, y, z, w] = motion.rotation
    this.body.setRotation({ x, y, z, w }, true)
    this.body.setLinvel({ x: motion.linear[0], y: motion.linear[1], z: motion.linear[2] }, true)
    this.body.setAngvel({ x: motion.angular[0], y: motion.angular[1], z: motion.angular[2] }, true);
    [this.steerInput, this.throttleInput, this.brakeInput] = motion.inputs
    this.command = motion.command
    this.refreshSnapshot()
  }

  private snapshotCache!: VehicleSnapshot

  snapshot(): VehicleSnapshot {
    return this.snapshotCache
  }

  /** Put the car back on its feet: new pose, no motion, no leftover input, no stored contact forces. */
  reset(pose: Pose) {
    const q = quatFromYawPitch(pose.yaw, pose.pitch ?? 0)
    this.body.setTranslation({ x: pose.position[0], y: pose.position[1], z: pose.position[2] }, true)
    this.body.setRotation({ x: q[0], y: q[1], z: q[2], w: q[3] }, true)
    this.body.setLinvel({ x: 0, y: 0, z: 0 }, true)
    this.body.setAngvel({ x: 0, y: 0, z: 0 }, true)
    this.body.resetForces(true)
    this.body.resetTorques(true)
    this.steerInput = 0
    this.throttleInput = 0
    this.brakeInput = 0
    this.brakeHeld = 0
    this.slide = 0
    this.parkedAt = null
    this.reversing = false
    this.command = { steer: 0, throttle: 0, brake: 0 }
    this.wheelStates = []
    this.refreshSnapshot()
  }

  dispose() {
    this.sim.removeBody(this.body)
  }
}
