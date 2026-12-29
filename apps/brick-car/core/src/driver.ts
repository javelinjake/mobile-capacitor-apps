import type { RivalSpec } from './challenge'
import type { CoursePoint } from './course'

/**
 * How a rival drives: look a little way down the track, steer at that point, and slow down when the track ahead bends
 * more than its tyres can hold. It holds the same three controls as the player and nothing else, so it can be beaten.
 */
export interface RivalView {
  x: number
  z: number
  /** Which way it points: radians about up, 0 along +z. */
  yaw: number
  speed: number
}

export interface RivalOrder {
  steer: number
  throttle: number
  brake: number
}

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value))
const wrap = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle))

export const DRIVER = {
  /** Looks this far ahead (m), and this much further for every m/s. */
  lookBase: 1.2,
  lookPerSpeed: 0.35,
  /** Steering for each radian the target is off to one side. */
  steerGain: 2.6,
  /** Slows for bends this far ahead (m), further when faster. */
  bendPerSpeed: 0.9,
  /** Slower than wanted by this much (m/s): full throttle. */
  throttleBand: 0.6,
  brakeBand: 1.2,
} as const

/** The nearest point of the track to a car. Searching on from the last answer keeps it from jumping across a hairpin. */
export function nearestOnCourse(trace: readonly CoursePoint[], x: number, z: number, last: number | null): number {
  const reach = last === null ? trace.length : 12
  let best = last ?? 0
  let bestDistance = Infinity
  for (let step = last === null ? 0 : -4; step < reach; step++) {
    const index = ((last ?? 0) + step + trace.length) % trace.length
    const distance = Math.hypot(trace[index]!.x - x, trace[index]!.z - z)
    if (distance < bestDistance) {
      best = index
      bestDistance = distance
    }
  }
  return best
}

export function driveRival(spec: Pick<RivalSpec, 'pace' | 'corner' | 'line'>, view: RivalView, trace: readonly CoursePoint[], nearest: number): RivalOrder {
  const spacing = trace[1]!.at
  const at = (metres: number) => trace[(nearest + Math.max(1, Math.round(metres / spacing))) % trace.length]!
  const target = at(DRIVER.lookBase + DRIVER.lookPerSpeed * view.speed)
  const [tx, tz] = [target.x + target.dz * spec.line, target.z - target.dx * spec.line]
  const steer = clamp(DRIVER.steerGain * wrap(Math.atan2(tx - view.x, tz - view.z) - view.yaw), -1, 1)

  // The sharpest bend between here and as far as it takes to slow down.
  let sharpest = 0
  const here = trace[nearest]!
  const ahead = 2 + view.speed * DRIVER.bendPerSpeed
  for (let metres = 2; metres <= ahead; metres += 1) {
    const point = at(metres)
    const before = at(metres - 1.5)
    sharpest = Math.max(sharpest, Math.abs(wrap(Math.atan2(point.dx, point.dz) - Math.atan2(before.dx, before.dz))) / 1.5)
  }
  const drift = Math.abs(wrap(Math.atan2(here.dx, here.dz) - view.yaw))
  const wanted = Math.min(spec.pace, Math.sqrt(spec.corner / Math.max(sharpest, 1e-3))) * (drift > 0.6 ? 0.6 : 1)
  const short = wanted - view.speed
  return { steer, throttle: clamp(short / DRIVER.throttleBand, 0, 1), brake: clamp(-short / DRIVER.brakeBand - 0.3, 0, 1) }
}

/** Down a hill with no motor: hold a lane, and that is all there is to do. */
export function holdLane(laneX: number, view: RivalView): RivalOrder {
  return { steer: clamp(1.1 * (laneX - view.x) - 1.4 * wrap(view.yaw), -1, 1), throttle: 1, brake: 0 }
}
