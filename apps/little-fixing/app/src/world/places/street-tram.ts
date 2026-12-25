import type { Moment } from './types'
import { TRAM } from '../art/street/tram'

/** When the tram comes and goes. It has no driver's watch to go by, only how long it is since it was last at the stop. */

/** Where it stands: its left edge, and where its wheels are. */
export const AT_THE_STOP = { x: 336, feet: 262 }

/** Seconds at the stop, seconds to get out of sight or back, and seconds somewhere else. */
const TIMES = { waits: 11, runs: 6, away: 8 }
const HALF = TIMES.waits + TIMES.runs * 2 + TIMES.away
/** Far enough along to be out of the picture: to the left past the post office, and to the right to the harbour. */
const GONE = { left: -(AT_THE_STOP.x + TRAM.width + 128), right: 832 - AT_THE_STOP.x }
/** How near its front it lets you stand, in art pixels. */
const MANNERS = 26

/**
 * How far along from its stop it is, `seconds` after pulling up there. Out one way and back, then out the other way and
 * back, so it is at the stop about every half a minute. It pulls away gently, and slows down as it comes in.
 */
export function tramAt(seconds: number): number {
  const lap = seconds % (HALF * 2)
  const far = lap < HALF ? GONE.left : GONE.right
  const since = lap % HALF - TIMES.waits
  if (since <= 0)
    return 0
  const out = Math.min(1, since / TIMES.runs)
  const home = Math.min(1, (HALF - TIMES.waits - since) / TIMES.runs)
  return Math.round(far * Math.min(out, home) ** 2)
}

/** Whether you are on the rails, just in front of it. If it is already past you it carries on, or it would never leave. */
function isInItsWay({ x, y }: { x: number, y: number }, seconds: number): boolean {
  const along = tramAt(seconds)
  const way = Math.sign(tramAt(seconds + 0.5) - along)
  if (way === 0 || y < 14 || y > 15)
    return false
  const left = AT_THE_STOP.x + along
  const gap = way < 0 ? left - (x * 16 + 16) : x * 16 - (left + TRAM.width)
  return gap >= 0 && gap < MANNERS
}

/**
 * The tram's own clock. It starts at the stop whenever you walk into the street, get off it, or put the lever in, so it
 * is never half way down the road when it wakes up. While you stand on the rails in front of it, it waits for you.
 */
export function createTramClock() {
  let pulledUp = 0
  let last = Number.NEGATIVE_INFINITY
  return ({ save, now, isCalm, you }: Pick<Moment, 'save' | 'now' | 'isCalm' | 'you'>): number => {
    if (!save.fitted['tram-lever'] || now < last || now - last > 1)
      pulledUp = now
    else if (isInItsWay(you, last - pulledUp))
      pulledUp += now - last
    last = now
    return isCalm ? 0 : tramAt(now - pulledUp)
  }
}

/** Whether it is out of the picture altogether. */
export const isGone = (along: number) => along <= GONE.left || along >= GONE.right

/** Whether you are on the road behind it, where nobody could see you. Beside its doorway you are not, and it stays solid. */
export function isBehindTram({ x, y }: { x: number, y: number }, along: number): boolean {
  const left = AT_THE_STOP.x + along
  const middle = x * 16 + 8
  return y >= 13 && y <= 15 && middle > left - 6 && middle < left + TRAM.width + 6
}
