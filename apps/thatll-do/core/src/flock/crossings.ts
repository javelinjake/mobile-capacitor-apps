import type { Crossing, Field } from './types'
import { GROUND } from './numbers'

/** How far a sheep keeps inside the posts of a gateway. */
const POST = 4

export function isInGate(field: Field, x: number): boolean {
  return x > field.gate[0] + POST && x < field.gate[1] - POST
}

/** The way through a wall or stream that `x` is lined up with, if any. */
export function wayAt(crossing: Crossing, x: number): [number, number] | undefined {
  return crossing.ways.find(([from, to]) => x > from + POST && x < to - POST)
}

/** The way through that is least far from `x`. */
export function nearestWay(crossing: Crossing, x: number): [number, number] {
  let best = crossing.ways[0]
  let least = Infinity
  for (const way of crossing.ways) {
    const away = Math.max(way[0] - x, x - way[1], 0)
    if (away < least) {
      least = away
      best = way
    }
  }
  return best
}

/** How many walls and streams are between here and the top of the field. Two sheep with the same number can meet. */
export function zoneAt(field: Field, y: number): number {
  let zone = 0
  for (const crossing of field.crossings) {
    if (y > crossing.y)
      zone++
  }
  return zone
}

/** Whether a sheep can see the dog. Not through a wall, unless one of them is in a gateway. Over a stream it can. */
export function canSee(field: Field, x: number, y: number, dogX: number, dogY: number): boolean {
  if ((y > field.wallY) !== (dogY > field.wallY) && !isInGate(field, x) && !isInGate(field, dogX))
    return false
  for (const crossing of field.crossings) {
    if (crossing.kind === 'wall' && (y > crossing.y) !== (dogY > crossing.y) && !wayAt(crossing, x) && !wayAt(crossing, dogX))
      return false
  }
  return true
}

/**
 * Keeps something that moves on its own side of a wall or out of a stream, unless it is on the way through. `wide` is
 * how much bigger than a point it is. Changes `body` and says whether it was stopped.
 */
export function holdBack(crossing: Crossing, body: { x: number, y: number }, oldX: number, oldY: number, wide = 0): boolean {
  const { y: middle, half } = crossing
  const reach = half + wide
  const isAcross = (oldY - middle) * (body.y - middle) <= 0
  if (!isAcross && Math.abs(body.y - middle) >= reach)
    return false
  if (wayAt(crossing, body.x))
    return false
  // Part way over: it stays on the bridge, or between the gateposts.
  const way = wayAt(crossing, oldX)
  if (way && Math.abs(oldY - middle) < reach) {
    body.x = Math.min(way[1] - POST - 0.01, Math.max(way[0] + POST + 0.01, body.x))
    return true
  }
  body.y = oldY > middle ? middle + reach : middle - reach
  return true
}

/**
 * Where to head for to get from one place to another: straight there, or first to the way through whatever is between.
 * Sheep use it to walk back to the flock, and the robot dog to get about.
 */
export function wayTo(field: Field, x: number, y: number, toX: number, toY: number, clear: number): { x: number, y: number } {
  let next: Crossing | undefined
  for (const crossing of field.crossings) {
    const isBetween = (y > crossing.y) !== (toY > crossing.y)
    if (isBetween && (!next || Math.abs(crossing.y - y) < Math.abs(next.y - y)))
      next = crossing
  }
  if (!next)
    return { x: toX, y: toY }
  const [from, to] = nearestWay(next, x)
  const middle = (from + to) / 2
  const side = y > next.y ? 1 : -1
  const isLinedUp = x > from + GROUND.dogBush && x < to - GROUND.dogBush
  // Lined up: go through and out of the other side. Not yet: come alongside the way through first.
  return isLinedUp
    ? { x: Math.min(to - clear, Math.max(from + clear, x)) || middle, y: next.y - side * (next.half + clear) }
    : { x: middle, y: next.y + side * (next.half + clear) }
}
