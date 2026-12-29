import { PLATE_M, STUD_M } from './units'

export type SurfaceId = 'plastic' | 'tile' | 'grass' | 'mud' | 'plank' | 'wood' | 'concrete' | 'tarmac'
export type TyreId = 'small' | 'road' | 'wide' | 'offroad' | 'slick' | 'thin'

export interface SurfaceDefinition {
  id: SurfaceId
  label: string
  /** Friction coefficient before the tyre's multiplier. */
  grip: number
  /** Rolling resistance as a fraction of the load on the wheel. */
  rolling: number
  /** Extra resistance in soft ground, as a fraction of load, before the tyre's mud factor. */
  sink: number
}

export interface TyreDefinition {
  id: TyreId
  /** Grip multiplier for each surface. */
  grip: Record<SurfaceId, number>
  rollingMultiplier: number
  /** How much of a soft surface's sink resistance this tyre feels. Wide and tall tyres feel less. */
  sinkFactor: number
}

/**
 * Everything the vehicle simulation is tuned by. Versioned: a run records which version it ran on, and results only
 * compare across the same version. Every number here is provisional and is set by playing, not derived.
 */
export interface PhysicsConfiguration {
  id: 'toy-v1'
  version: number
  tickHz: number
  units: { studMetres: number, plateMetres: number }
  /** Gravity in the toy world, in m/s^2. Stronger than real so small cars look weighty. */
  gravity: number
  suspension: {
    /** How far a wheel can move, in metres. */
    travel: number
    /** Share of travel used under the car's own weight. */
    restCompression: number
    dampingRatio: number
    /** How quickly a wheel off the ground drops to full extension, in shares of travel per second. */
    droopRate: number
    /** Extra spring stiffness, as a multiple, once a wheel is pushed past its full travel (the bump stop). */
    bumpStiffness: number
  }
  motor: {
    /** Total force at the wheels from standstill, in newtons, shared among driven wheels. */
    maxForce: number
    /** Total power limit, in watts. Above the speed where force x speed reaches it, force falls off. */
    maxPower: number
    /** Reverse force as a fraction of forward. */
    reverseScale: number
    /** Speed in m/s above which the motor gives nothing (a hard cap). */
    topSpeed: number
  }
  brakes: {
    /** Braking force as a multiple of the load on the wheel. Above 1 it locks the wheel, so grip limits it. */
    strength: number
    /** Seconds braking at standstill before it turns into reverse. */
    reverseDelay: number
    /** Speed below which the car counts as stopped, m/s. */
    stoppedSpeed: number
    /** Brake held above this (0 to 1) counts towards the reverse delay. */
    reverseHold: number
    /** The brake pedal moves this many times faster than the throttle. */
    pedalRateScale: number
    /** A wheel braked above this (0 to 1) that is sliding is locked: it stops turning. */
    lockThreshold: number
  }
  tyres: {
    /** Slip speed (m/s) at which a tyre gives about three quarters of its sideways grip. */
    lateralSlipScale: number
    /** Same for braking and driving force. */
    longitudinalSlipScale: number
    /** Share of grip a locked or spinning wheel keeps. */
    slidingGrip: number
    /**
     * Share of a wheel's part of the car's mass that its tyre may stop in one tick. Caps braking, rolling and sideways
     * forces so a stiff tyre does not overshoot at low speed.
     */
    effectiveMassShare: number
    /** Wheels sliding while the car is slower than this (m/s) is wheelspin, not a slide: it scores nothing. */
    wheelspinSpeed: number
  }
  /** The car's body: its bricks as solid shapes. */
  body: {
    /** Rapier's angular damping on the body (1/s). */
    angularDamping: number
    /** Friction and bounce of the car's bricks against whatever they touch. */
    friction: number
    restitution: number
    /** A brick closer than this to something (m) is touching it. */
    contactDistance: number
    /** Upside down: the car's up direction points lower than this (1 is upright, 0 on its side). */
    uprightMin: number
  }
  /** The world's ground, walls and props, where the car's body touches them (wheels use the tyre model instead). */
  ground: {
    friction: number
    restitution: number
  }
  aero: {
    /** Air density in the toy world, kg/m^3. Thicker than real so drag matters at toy speeds. */
    airDensity: number
    dragCoefficientFront: number
    dragCoefficientSide: number
  }
  steering: {
    /** Largest wheel angle, radians. */
    maxAngle: number
    /** Speed at which the angle has fallen to half with steering help on. */
    helpHalfSpeed: number
    /** How quickly the steering input moves to a held value, per second. */
    inputRate: number
    /** How quickly it returns to centre when released, per second. */
    returnRate: number
    /** Throttle and brake ramp, per second. */
    pedalRate: number
    /** Yaw damping while steering with help on (1/s). */
    helpYawDamping: number
    /** Steering input (0 to 1) above which that yaw damping applies. */
    helpSteerThreshold: number
    /** With help on, tumbling in the air (pitch and roll) is damped at this rate (1/s). Off, a car tumbles as it falls. */
    helpAirDamping: number
  }
  /**
   * Sliding on purpose: Go and Brake held together. The back tyres let go and the front ones steer, so the tail comes
   * round. It is held at an angle set by the steering, or a toy car would only ever spin.
   */
  slide: {
    /** Slower than this (m/s) the two pedals just fight each other. */
    minSpeed: number
    /** How quickly it comes on and goes off, per second. */
    inRate: number
    outRate: number
    /** The share of their grip the back tyres keep. */
    rearGrip: number
    /** How far round the car points with the steering held all the way over, radians. */
    angle: number
    /** How firmly it is turned to that angle (1/s^2), and how much its spin is calmed (1/s). */
    hold: number
    settle: number
  }
  surfaces: Record<SurfaceId, SurfaceDefinition>
  tyreTable: Record<TyreId, TyreDefinition>
}

export const PHYSICS_V1: PhysicsConfiguration = {
  id: 'toy-v1',
  // 3: cars can break, there are more kinds of ground, and boxy cars are held back less by the air.
  version: 3,
  tickHz: 60,
  units: { studMetres: STUD_M, plateMetres: PLATE_M },
  gravity: 16,
  suspension: { travel: 0.035, restCompression: 0.5, dampingRatio: 0.45, droopRate: 6, bumpStiffness: 8 },
  motor: { maxForce: 6.5, maxPower: 15, reverseScale: 0.55, topSpeed: 7 },
  brakes: { strength: 1.3, reverseDelay: 0.7, stoppedSpeed: 0.12, reverseHold: 0.5, pedalRateScale: 1.5, lockThreshold: 0.9 },
  tyres: { lateralSlipScale: 0.35, longitudinalSlipScale: 0.25, slidingGrip: 0.7, effectiveMassShare: 0.5, wheelspinSpeed: 0.3 },
  body: { angularDamping: 0.15, friction: 0.35, restitution: 0.05, contactDistance: 0.005, uprightMin: 0.25 },
  ground: { friction: 0.5, restitution: 0 },
  aero: { airDensity: 0.3, dragCoefficientFront: 0.4, dragCoefficientSide: 1.2 },
  steering: { maxAngle: 0.5, helpHalfSpeed: 4, inputRate: 5, returnRate: 7, pedalRate: 6, helpYawDamping: 1.4, helpSteerThreshold: 0.05, helpAirDamping: 5 },
  slide: { minSpeed: 1.5, inRate: 6, outRate: 4, rearGrip: 0.5, angle: 0.6, hold: 45, settle: 9 },
  surfaces: {
    plastic: { id: 'plastic', label: 'Toy track', grip: 1.05, rolling: 0.02, sink: 0 },
    tile: { id: 'tile', label: 'Kitchen tile', grip: 0.55, rolling: 0.015, sink: 0 },
    grass: { id: 'grass', label: 'Grass', grip: 0.8, rolling: 0.06, sink: 0.02 },
    mud: { id: 'mud', label: 'Mud', grip: 0.7, rolling: 0.08, sink: 0.14 },
    plank: { id: 'plank', label: 'Wooden plank', grip: 0.95, rolling: 0.03, sink: 0 },
    wood: { id: 'wood', label: 'Floorboards', grip: 0.85, rolling: 0.04, sink: 0 },
    concrete: { id: 'concrete', label: 'Concrete', grip: 0.95, rolling: 0.03, sink: 0 },
    tarmac: { id: 'tarmac', label: 'Tarmac', grip: 1, rolling: 0.035, sink: 0 },
  },
  tyreTable: {
    small: { id: 'small', grip: { plastic: 0.9, tile: 0.9, grass: 0.7, mud: 0.55, plank: 0.9, wood: 0.9, concrete: 0.9, tarmac: 0.9 }, rollingMultiplier: 1.2, sinkFactor: 1.4 },
    road: { id: 'road', grip: { plastic: 1.1, tile: 1.05, grass: 0.65, mud: 0.5, plank: 1, wood: 1.05, concrete: 1.1, tarmac: 1.15 }, rollingMultiplier: 0.8, sinkFactor: 1.3 },
    wide: { id: 'wide', grip: { plastic: 1.05, tile: 1, grass: 0.95, mud: 0.85, plank: 1, wood: 1, concrete: 1.05, tarmac: 1.05 }, rollingMultiplier: 1, sinkFactor: 0.6 },
    offroad: { id: 'offroad', grip: { plastic: 0.9, tile: 0.8, grass: 1.15, mud: 1.1, plank: 1, wood: 0.9, concrete: 0.95, tarmac: 0.95 }, rollingMultiplier: 1.1, sinkFactor: 0.35 },
    // Slicks: the most grip there is on a hard dry surface and hopeless on anything soft.
    slick: { id: 'slick', grip: { plastic: 1.25, tile: 1.2, grass: 0.45, mud: 0.35, plank: 1.15, wood: 1.2, concrete: 1.2, tarmac: 1.25 }, rollingMultiplier: 0.9, sinkFactor: 1.5 },
    // Thin wheels: little grip, but they roll for ever. The ones for a car with no motor.
    thin: { id: 'thin', grip: { plastic: 0.8, tile: 0.8, grass: 0.55, mud: 0.4, plank: 0.85, wood: 0.8, concrete: 0.8, tarmac: 0.8 }, rollingMultiplier: 0.45, sinkFactor: 1.6 },
  },
}
