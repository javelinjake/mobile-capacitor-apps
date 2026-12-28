import type { Tub } from '@ld/little-fixing-core'
import { TUBS } from '@ld/little-fixing-core'
import { BELT } from '@/world/art/beach/tubs'

/** Where everything is on the page with Dov’s belt on it, in art pixels, whatever the size of the page. */

/** How big a bit is on the belt. */
export const BIT = 32

export interface Spot { x: number, y: number }

export interface SortingLayout {
  width: number
  height: number
  /** The top of the belt. */
  belt: number
  /** The top left of the bit you are doing. */
  bit: Spot
  /** The next one, waiting its turn at the left. */
  next: Spot
  tub: { wide: number, tall: number, top: number }
  /** The left of each tub, in the order they stand. */
  lefts: number[]
}

export function layoutFor(width: number, height: number): SortingLayout {
  const wide = Math.min(68, Math.floor((width - 10) / 3) - 3)
  const tall = Math.max(38, Math.min(84, Math.round(height * 0.36)))
  const top = height - tall - 3
  const belt = Math.max(2, Math.round((top - BELT) * 0.58))
  const apart = Math.min(wide + 14, Math.floor((width - 4) / 3))
  const middle = Math.floor(width / 2)
  const bit = { x: middle - BIT / 2, y: belt + 1 }
  return {
    width,
    height,
    belt,
    bit,
    next: { x: Math.max(-BIT / 2, bit.x - 52), y: belt + 1 },
    tub: { wide, tall, top },
    lefts: TUBS.map((_, index) => Math.round(middle + (index - 1) * apart - wide / 2)),
  }
}

/** Where a bit is when it is just inside a tub. */
export function mouthOf({ lefts, tub }: SortingLayout, into: Tub): Spot {
  return { x: lefts[TUBS.indexOf(into)]! + tub.wide / 2 - BIT / 2, y: tub.top - 6 }
}

/** Points to a millisecond. Any quicker and it was thrown, and not put down. */
const FLICK = 0.35
/** How far ahead a throw is looked at, in milliseconds. */
const AHEAD = 170

/**
 * The tub a bit is over, or on its way to. It is let go of with its middle `at` some place, in art pixels, and going so
 * fast, in points a millisecond. Nothing, if it was only being looked at.
 */
export function tubFor(layout: SortingLayout, at: Spot, speed: Spot = { x: 0, y: 0 }, pixel = 1): Tub | null {
  const isThrown = Math.hypot(speed.x, speed.y) > FLICK
  // Up is not anywhere.
  if (isThrown && speed.y < -FLICK && Math.abs(speed.y) > Math.abs(speed.x))
    return null
  const lands = isThrown ? { x: at.x + speed.x * AHEAD / pixel, y: at.y + speed.y * AHEAD / pixel } : at
  const isLow = lands.y > layout.tub.top - 2
  // Thrown out to one side is into the tub on that side.
  const isWide = isThrown && Math.abs(speed.x) > FLICK && Math.abs(lands.x - layout.width / 2) > layout.tub.wide * 0.55
  if (!isLow && !isWide)
    return null
  const away = layout.lefts.map(left => Math.abs(left + layout.tub.wide / 2 - lands.x))
  return TUBS[away.indexOf(Math.min(...away))]!
}
