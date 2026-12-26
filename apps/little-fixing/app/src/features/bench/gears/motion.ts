import type { Turning } from '@ld/little-fixing-core'

/** What it does when you turn it, in milliseconds since you did. How far the teeth have gone is counted in squares of the grid. */

const SPEED = 2.1 / 1000
const SPEEDS_UP = 400
const SLOWS_FROM = 3000
/** All of it has come to rest. */
export const ENDS = 4000
/** Everything goes this far, and then it jams. */
const JAMS = { at: 240, travel: 0.32, stops: 1100 } as const
const SHAKE = 48
/** How long the turning takes to get from one gear to the next. */
const NEXT = 150

export function travelAt(ms: number, { stuck }: Turning): number {
  if (stuck)
    return JAMS.travel * Math.min(1, ms / JAMS.at)
  const at = Math.min(ms, ENDS)
  // It picks up speed, keeps it, and runs down.
  const start = Math.min(at, SPEEDS_UP)
  const slow = Math.max(0, at - SLOWS_FROM)
  const middle = Math.max(0, Math.min(at, SLOWS_FROM) - SPEEDS_UP)
  const slowed = slow - slow * slow / (2 * (ENDS - SLOWS_FROM))
  return SPEED * (start * start / (2 * SPEEDS_UP) + middle + slowed)
}

/** Teeth to hear for every square they go. */
const TEETH_HEARD = 5
/** How many have gone by. When it jams there is another noise for that. */
export const teethBy = (ms: number, turning: Turning) => turning.stuck ? 0 : Math.floor(travelAt(ms, turning) * TEETH_HEARD)

/** Pixels to one side that the one that is stuck is. */
export function shakeAt(ms: number, { stuck }: Turning): number {
  return stuck && ms > JAMS.at && ms < JAMS.stops ? Math.floor(ms / SHAKE) % 2 ? 1 : -1 : 0
}

export const isOver = (ms: number, { stuck }: Turning) => ms >= (stuck ? JAMS.stops : ENDS)

/** Whether the turning has got as far as this gear, which is when its arrow comes on. */
export const hasReached = (ms: number, after: number) => ms >= after * NEXT
