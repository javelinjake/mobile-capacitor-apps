import type { Moment, Sprite } from './types'
import { paintDrivenTram } from '../art/station/driven-tram'
import { paintTramLit, TRAM } from '../art/street/tram'

/** The tram, at the harbour. The rails stop at the barrier, so it backs in from the left and goes out the same way. */

/** Its doorway is where you get off. */
const STOP = { x: 183, feet: 402 }
/** Seconds at the stop, seconds to get out of sight or back again, and seconds somewhere else. */
const TIMES = { waits: 12, runs: 6, away: 16 }
const GONE = -(STOP.x + TRAM.width + 50)
/** How near its front it lets you stand, in art pixels. */
const MANNERS = 30
const ROAD = { from: 23, to: 24 }

/** How far from its stop it is, `seconds` after pulling up. Slow to start, and slow to stop. */
function tramAlong(seconds: number): number {
  const since = seconds % (TIMES.waits + TIMES.runs * 2 + TIMES.away) - TIMES.waits
  if (since <= 0)
    return 0
  const left = TIMES.runs * 2 + TIMES.away - since
  return Math.round(GONE * Math.min(1, since / TIMES.runs, left / TIMES.runs) ** 2)
}

/** Whether you are on the rails, just in front of the end that is coming. It waits for you. */
function isInItsWay({ x, y }: Moment['you'], seconds: number): boolean {
  const along = tramAlong(seconds)
  const way = Math.sign(tramAlong(seconds + 0.5) - along)
  if (way === 0 || y < ROAD.from || y > ROAD.to + 1)
    return false
  const left = STOP.x + along
  const gap = way < 0 ? left - (x * 16 + 16) : x * 16 - (left + TRAM.width)
  return gap >= 0 && gap < MANNERS
}

/** Its own clock begins again whenever you turn up, or it would be half way down the road when you got off it. */
const clock = { pulledUp: 0, last: Number.NEGATIVE_INFINITY }

function along({ now, isCalm, you }: Moment): number {
  if (now < clock.last || now - clock.last > 1)
    clock.pulledUp = now
  else if (isInItsWay(you, clock.last - clock.pulledUp))
    clock.pulledUp += now - clock.last
  clock.last = now
  return isCalm ? 0 : tramAlong(now - clock.pulledUp)
}

const isHere = (moment: Moment) => moment.save.fitted['tram-lever'] !== undefined && along(moment) > GONE
const at = (moment: Moment) => ({ x: along(moment), y: 0 })

/** You can see yourself through it, or you would lose yourself on the far side of the road. */
function alpha(moment: Moment): number {
  const { x, y } = moment.you
  const left = STOP.x + along(moment)
  const isBehind = y >= ROAD.from - 2 && y <= ROAD.to && x * 16 + 8 > left - 6 && x * 16 + 8 < left + TRAM.width + 6
  return isBehind ? 0.45 : 1
}

export const tram: Sprite[] = [
  { name: 'tram', ...STOP, breaksWith: 'tram-lever', looks: { tram: () => paintDrivenTram(), cracked: () => paintDrivenTram('cracked') }, now: moment => isHere(moment) ? 'tram' : null, cracked: moment => isHere(moment) ? 'cracked' : null, at, alpha },
  // It has 8 more at the bottom, for the light on the road.
  { name: 'tram-lit', x: STOP.x, feet: STOP.feet + 8, isLit: true, looks: { lit: paintTramLit }, now: moment => isHere(moment) ? 'lit' : null, at, alpha },
]
