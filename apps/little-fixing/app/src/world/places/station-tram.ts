import type { Moment, Sprite } from './types'
import { paintDrivenTram } from '../art/station/driven-tram'
import { TRAM_ROAD } from '../art/station/ground'
import { paintTramLit, TRAM } from '../art/street/tram'

/** The end of the tram's line. It is always standing here when you turn up, and it goes off to the left and comes back. */

const FEET = TRAM_ROAD.rails + 17
const STANDING = TRAM_ROAD.end - 12 - TRAM.width
/** Seconds at the stop, seconds to get out of sight or back again, and seconds somewhere else. */
const WAITS = 12
const RUNS = 6
const AWAY = 15
const GONE = -(TRAM.width + 130)

/** How far from its stop it is, `seconds` after pulling up. Slow to start, and slow to stop. */
export function tramAlong(seconds: number): number {
  const since = seconds % (WAITS + RUNS * 2 + AWAY) - WAITS
  if (since <= 0)
    return 0
  const left = RUNS * 2 + AWAY - since
  return Math.round(GONE * Math.min(1, since / RUNS, left / RUNS) ** 2)
}

/** Its own clock begins again whenever you walk in, or it would be half way down the line when you got off it. */
const clock = { pulledUp: 0, last: Number.NEGATIVE_INFINITY }

function along({ now, isCalm }: Moment): number {
  if (now < clock.last || now - clock.last > 1)
    clock.pulledUp = now
  clock.last = now
  return isCalm ? 0 : tramAlong(now - clock.pulledUp)
}

const isHere = (moment: Moment) => moment.save.fitted['tram-lever'] !== undefined && along(moment) > GONE
const at = (moment: Moment) => ({ x: along(moment), y: 0 })

export const tram: Sprite[] = [
  { name: 'tram', x: STANDING, feet: FEET, breaksWith: 'tram-lever', looks: { tram: () => paintDrivenTram(), cracked: () => paintDrivenTram('cracked') }, now: moment => isHere(moment) ? 'tram' : null, cracked: moment => isHere(moment) ? 'cracked' : null, at },
  // It has 8 more at the bottom, for the light on the road.
  { name: 'tram-lit', x: STANDING, feet: FEET + 8, isLit: true, looks: { lit: paintTramLit }, now: moment => isHere(moment) ? 'lit' : null, at },
]
