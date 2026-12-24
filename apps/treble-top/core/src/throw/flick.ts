import type { Flick, TimedPoint } from './types'
import { STRENGTH, THROW, WEIGHT } from '../numbers'

/** The furthest the path strays from the straight line between its ends. */
function bow(points: readonly TimedPoint[], start: TimedPoint, dx: number, dy: number, length: number): number {
  let furthest = 0
  for (const point of points) {
    const off = ((point.x - start.x) * dy - (point.y - start.y) * dx) / length
    if (Math.abs(off) > Math.abs(furthest))
      furthest = off
  }
  return furthest
}

/** Reads the end of a finger’s path as a throw. Null for a tap, a wobble or a sideways swipe, which cost nothing. */
export function readFlick(points: readonly TimedPoint[]): Flick | null {
  const end = points.at(-1)
  if (!end)
    return null
  let first = points.length - 1
  while (first > 0 && end.t - points[first - 1]!.t <= THROW.readMs)
    first--
  const start = points[first]!
  const dx = end.x - start.x
  const dy = end.y - start.y
  const length = Math.hypot(dx, dy)
  const ms = end.t - start.t
  if (ms < THROW.leastMs || length < THROW.leastLength || -dy < length * THROW.leastUp)
    return null
  return {
    speed: length / ms,
    angle: Math.atan2(dx, -dy),
    bend: bow(points.slice(first), start, dx, dy, length) / length * 100,
  }
}

/** Below nothing is soft, above it is hard. Twice as fast and half as fast are the same distance from good. */
export function weightOf(flick: Flick): number {
  return Math.log(flick.speed / THROW.goodSpeed)
}

export type Weight = 'soft' | 'good' | 'hard'

export function howItFelt(flick: Flick): Weight {
  const weight = weightOf(flick)
  if (weight > WEIGHT.good)
    return 'hard'
  return weight < -WEIGHT.good ? 'soft' : 'good'
}

export function keepStrength(strength: number): number {
  return Math.min(STRENGTH.most, Math.max(STRENGTH.least, strength))
}

/** For short or stiff thumbs: the same flick as the game would read it from an ordinary one. */
export function withStrength(flick: Flick, strength: number): Flick {
  return { ...flick, speed: flick.speed / keepStrength(strength) }
}

/** Learns somebody’s good weight from the throws they warm up with: the middle one, so one wild one doesn’t count. */
export function strengthFrom(flicks: readonly Flick[]): number {
  const speeds = flicks.map(flick => flick.speed).sort((a, b) => a - b)
  const middle = speeds[Math.floor(speeds.length / 2)]
  if (middle === undefined)
    return STRENGTH.usual
  return keepStrength(Math.round(middle / THROW.goodSpeed / STRENGTH.step) * STRENGTH.step)
}
