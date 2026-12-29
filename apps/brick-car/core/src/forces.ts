import type { PhysicsConfiguration, SurfaceId, TyreId } from './physics-config'

/**
 * The force model, as pure functions: no engine, no clock. The vehicle simulation calls these every tick and applies
 * the results, and tests call them directly to check the rules (mass slows acceleration, wheels share one motor, tyres
 * differ by surface).
 */
export const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value))

/** Moves `current` towards `target` by at most `rate` per second. */
export function approach(current: number, target: number, rate: number, dt: number) {
  const step = rate * dt
  return Math.abs(target - current) <= step ? target : current + Math.sign(target - current) * step
}

/**
 * Total force at the wheels for a given forward speed. Constant force up to the speed where the power limit takes
 * over, then power divided by speed, then nothing at the top speed. The same total however many wheels are driven.
 */
export function motorForce(config: PhysicsConfiguration, speed: number, throttle: number) {
  const { maxForce, maxPower, topSpeed, reverseScale } = config.motor
  const demand = clamp(throttle, -1, 1)
  if (demand === 0)
    return 0
  const along = demand > 0 ? speed : -speed
  if (along >= topSpeed)
    return 0
  const available = Math.min(maxForce, maxPower / Math.max(Math.abs(along), 1e-3))
  const fade = clamp((topSpeed - along) / (topSpeed * 0.15), 0, 1)
  return Math.sign(demand) * Math.abs(demand) * available * fade * (demand < 0 ? reverseScale : 1)
}

/** The total split evenly among the wheels that drive. Adding driven wheels never adds power. */
export const motorForcePerWheel = (total: number, drivenWheels: number) => drivenWheels > 0 ? total / drivenWheels : 0

export function tyreGrip(config: PhysicsConfiguration, tyre: TyreId, surface: SurfaceId) {
  return config.surfaces[surface].grip * config.tyreTable[tyre].grip[surface]
}

/** Resistance to rolling as a fraction of load: the surface's, scaled by the tyre, plus soft-ground sinking. */
export function rollingResistance(config: PhysicsConfiguration, tyre: TyreId, surface: SurfaceId) {
  const definition = config.surfaces[surface]
  const table = config.tyreTable[tyre]
  return definition.rolling * table.rollingMultiplier + definition.sink * table.sinkFactor
}

export interface WheelForceInput {
  tyre: TyreId
  surface: SurfaceId
  /** Load pressing the wheel on the ground, newtons. */
  load: number
  /** Speed of the contact patch along the wheel's rolling direction, m/s. */
  longitudinalSpeed: number
  /** Speed sideways across the wheel, m/s. */
  lateralSpeed: number
  /** Force asked of the motor at this wheel, newtons (negative is reverse). */
  driveForce: number
  /** 0 to 1. */
  brake: number
  /** The share of its grip the tyre has. Less than 1 while the back is made to slide. */
  hold?: number
  /**
   * When given with `dt`, braking, rolling resistance and sideways grip are never stronger than what it takes to stop
   * the contact patch in one tick. Without it a stiff tyre overshoots at low speed and the car buzzes at rest.
   */
  effectiveMass?: number
  dt?: number
}

export interface WheelForces {
  /** Along the rolling direction, newtons. */
  longitudinal: number
  /** Across the wheel, newtons. */
  lateral: number
  /** True when the tyre is at its grip limit and sliding. */
  sliding: boolean
}

const smoothSign = (value: number, scale: number) => Math.tanh(value / scale)

/**
 * One tyre's forces from what it is asked to do and how much grip there is. Braking and driving ask for force along
 * the wheel, speed across the wheel asks for force back the other way, and a friction circle limits the total: grip
 * spent on braking is not available for steering, which is why a locked wheel slides straight on.
 */
export function wheelForces(config: PhysicsConfiguration, input: WheelForceInput): WheelForces {
  const load = Math.max(0, input.load)
  const mu = tyreGrip(config, input.tyre, input.surface)
  const limit = mu * load * (input.hold ?? 1)
  const { lateralSlipScale, longitudinalSlipScale, slidingGrip } = config.tyres

  const rolling = -rollingResistance(config, input.tyre, input.surface) * load * smoothSign(input.longitudinalSpeed, 0.05)
  const braking = -clamp(input.brake, 0, 1) * config.brakes.strength * load * smoothSign(input.longitudinalSpeed, longitudinalSlipScale * 0.4)
  const cap = (speed: number) => input.effectiveMass && input.dt ? input.effectiveMass * Math.abs(speed) / input.dt : Infinity
  const resist = clamp(braking + rolling, -cap(input.longitudinalSpeed), cap(input.longitudinalSpeed))
  let longitudinal = input.driveForce + resist
  let lateral = clamp(-limit * smoothSign(input.lateralSpeed, lateralSlipScale), -cap(input.lateralSpeed), cap(input.lateralSpeed))

  const wanted = Math.hypot(longitudinal, lateral)
  let sliding = false
  if (wanted > limit && wanted > 1e-9) {
    sliding = true
    const scale = (limit * slidingGrip) / wanted
    longitudinal *= Math.max(scale, 0)
    lateral *= Math.max(scale, 0)
  }
  return { longitudinal, lateral, sliding }
}

/**
 * How hard to turn a car that is being slid (radians per second squared, positive to the left), from how it is moving
 * in its own frame: x left, z forward. It is brought round until it points as far off its path as the steering asks.
 */
export function slideTurn(config: PhysicsConfiguration, input: { steer: number, leftSpeed: number, forwardSpeed: number, yawRate: number }): number {
  const { angle, hold, settle } = config.slide
  const pointing = Math.atan2(-input.leftSpeed, Math.max(input.forwardSpeed, 0.1))
  return hold * (clamp(input.steer, -1, 1) * angle - pointing) - settle * input.yawRate
}

/** Air resistance on a car moving with this velocity in its own frame (x left, y up, z forward). Newtons, opposing motion. */
export function dragForce(
  config: PhysicsConfiguration,
  velocity: readonly [number, number, number],
  areas: { front: number, side: number, top: number },
  extraFrontArea = 0,
): [number, number, number] {
  const { airDensity, dragCoefficientFront, dragCoefficientSide } = config.aero
  const half = 0.5 * airDensity
  const [vx, vy, vz] = velocity
  return [
    -half * dragCoefficientSide * areas.side * vx * Math.abs(vx),
    -half * dragCoefficientSide * areas.top * vy * Math.abs(vy),
    -half * dragCoefficientFront * (areas.front + extraFrontArea) * vz * Math.abs(vz),
  ]
}

/** Downforce of one wing at a forward speed, newtons (always pressing down). */
export const downforce = (coefficient: number, forwardSpeed: number) => coefficient * forwardSpeed * forwardSpeed

/**
 * Steering angle for a requested input (-1 to 1, positive turns left). With steering help the angle shrinks as speed
 * rises, so a flick at speed turns less; without it the full angle is always available. The help never removes the
 * ability to over-steer: it only softens the request.
 */
export function steeringAngle(config: PhysicsConfiguration, input: number, speed: number, help: boolean) {
  const base = clamp(input, -1, 1) * config.steering.maxAngle
  if (!help)
    return base
  const ratio = Math.abs(speed) / config.steering.helpHalfSpeed
  return base / (1 + ratio * ratio)
}

/**
 * Held brake becomes reverse only once the car is stopped and the brake has been held for the delay: so braking never
 * turns into reversing by accident while the car is still moving. Returns the throttle (negative) and the brake to use.
 */
export function brakeOrReverse(config: PhysicsConfiguration, brake: number, forwardSpeed: number, heldFor: number, reverseAllowed: boolean) {
  const stopped = Math.abs(forwardSpeed) < config.brakes.stoppedSpeed || forwardSpeed < 0
  if (reverseAllowed && brake > config.brakes.reverseHold && stopped && heldFor >= config.brakes.reverseDelay)
    return { throttle: -brake, brake: 0, reversing: true }
  return { throttle: 0, brake, reversing: false }
}

/** Wheelspin: some wheel is sliding while the car is barely moving. A slide like that is not a drift and scores nothing. */
export function isWheelspin(config: PhysicsConfiguration, anyWheelSliding: boolean, speed: number) {
  return anyWheelSliding && speed < config.tyres.wheelspinSpeed
}
