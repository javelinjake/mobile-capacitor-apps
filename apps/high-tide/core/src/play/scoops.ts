import type { BeachPlan, Scoop } from '../tide/types'
import { LONG, SAND, SCOOPS, SEA, SQUARE, WIDE } from '../tide/numbers'
import { shapeSand } from '../tide/sand'

/** Where the sand starts, in units down from the top. */
export const SHORE = SEA * SQUARE

export interface Place { x: number, y: number }

const within = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value))
/** Whole units, so a scoop comes back exactly the same from a link or a save, and its tide does too. */
const onBeach = ({ x, y }: Place): Place => ({ x: Math.round(within(x, 0, WIDE)), y: Math.round(within(y, SHORE, LONG)) })

/** The scoop a drag makes: it follows the finger until it is as long as a scoop goes, then stays that long. */
export function makeScoop(from: Place, to: Place, dig: boolean): Scoop {
  const start = onBeach(from)
  const dx = to.x - start.x
  const dy = to.y - start.y
  const length = Math.sqrt(dx * dx + dy * dy)
  // A unit short of the limit, because rounding to whole units can stretch it by nearly one.
  const part = length > SAND.longest - 1 ? (SAND.longest - 1) / length : 1
  const end = onBeach({ x: start.x + dx * part, y: start.y + dy * part })
  return { dig, x1: start.x, y1: start.y, x2: end.x, y2: end.y }
}

export const scoopsFor = (beach: BeachPlan) => beach.scoops ?? SCOOPS

/** Whether a scoop would do anything. All on rock, or on the castle, it would not, so it should not be charged for. */
export function movesSand(beach: BeachPlan, scoops: readonly Scoop[], next: Scoop): boolean {
  const before = shapeSand(beach, scoops).sand
  const after = shapeSand(beach, [...scoops, next]).sand
  return after.some((height, square) => height !== before[square])
}
