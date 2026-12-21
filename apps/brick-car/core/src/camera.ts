/**
 * Decisions for the smart camera, as pure functions. The camera may change its framing only when it is safe and calm,
 * never more often than every four seconds, and never while the player is busy or something is going wrong. A lock
 * switch stops it changing at all. Steering is relative to the car in every framing, so a change never flips controls.
 */
export type Framing = 'chase' | 'high' | 'side'

export const SMART_MIN_SECONDS = 4

export interface SmartInput {
  now: number
  lastChange: number
  current: Framing
  locked: boolean
  /** 0 to 1: how much steering is held (smoothed). */
  steering: number
  speed: number
  /** Yaw rate in rad/s: large means a tight bend. */
  yawRate: number
  /** Seconds since a wall or prop was touched. */
  sinceImpact: number
  /** Distance to the nearest wall or hazard ahead, metres. */
  hazardDistance: number
  upsideDown: boolean
  airborne: boolean
  /** True while the camera has a clear view of the car (not pushed in by scenery). */
  clearView: boolean
}

export function smartFraming(input: SmartInput): Framing | null {
  if (input.locked || input.now - input.lastChange < SMART_MIN_SECONDS)
    return null
  // Suspended: tight bends, heavy steering, near a hazard, recovering from a hit, upside down, or a poor view.
  if (Math.abs(input.yawRate) > 0.9 || input.steering > 0.55 || input.hazardDistance < 2.5 || input.sinceImpact < 3 || input.upsideDown || !input.clearView)
    return null
  // A stable moment: a broad straight (fast and nearly straight) or a calm stretch of air.
  const straight = input.speed > 2 && Math.abs(input.yawRate) < 0.35
  if (!straight && !input.airborne)
    return null
  const order: Framing[] = ['chase', 'high', 'side']
  const next = order[(order.indexOf(input.current) + 1) % order.length]!
  return next === input.current ? null : next
}

export interface FramingShape {
  distanceScale: number
  heightScale: number
  /** Where the camera sits sideways of the car's path, as a fraction of distance. */
  side: number
}

export const FRAMINGS: Record<Framing, FramingShape> = {
  chase: { distanceScale: 2.3, heightScale: 0.9, side: 0 },
  high: { distanceScale: 2, heightScale: 2.3, side: 0 },
  side: { distanceScale: 2.6, heightScale: 0.7, side: 0.9 },
}
