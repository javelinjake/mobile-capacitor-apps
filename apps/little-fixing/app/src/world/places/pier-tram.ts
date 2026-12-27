import type { Moment, Sprite } from './types'
import { isIn } from '@ld/little-fixing-core'
import { ROAD } from '../art/pier/layout'
import { paintDrivenTram } from '../art/station/driven-tram'
import { paintTramLit, TRAM } from '../art/street/tram'

/** The tram, at the end of its line. The rails stop at the buffers, so it goes out backwards, the way it came. */

const STOP = { x: -38, feet: ROAD.rails + 20 }
/** Seconds at the stop, seconds to get out of sight or back again, and seconds somewhere else. */
const TIMES = { waits: 14, runs: 4, away: 14 }
const GONE = -(TRAM.width + 24)

const clock = { pulledUp: 0, last: Number.NEGATIVE_INFINITY }

/** How far from its stop it is. Its clock begins again whenever you turn up, so it is there when you get off it. */
function along({ now, isCalm }: Moment): number {
  if (now < clock.last || now - clock.last > 1)
    clock.pulledUp = now
  clock.last = now
  if (isCalm)
    return 0
  const since = (now - clock.pulledUp) % (TIMES.waits + TIMES.runs * 2 + TIMES.away) - TIMES.waits
  if (since <= 0)
    return 0
  return Math.round(GONE * Math.min(1, since / TIMES.runs, (TIMES.runs * 2 + TIMES.away - since) / TIMES.runs) ** 2)
}

const isRunning = isIn('tram-lever')
const isHere = (moment: Moment) => isRunning(moment.save) && along(moment) > GONE
const at = (moment: Moment) => ({ x: along(moment), y: 0 })
/** It is nearer than you are, so it lets you see who is waiting for it. */
const alpha = (moment: Moment) => moment.you.y >= 13 && moment.you.x * 16 < STOP.x + along(moment) + TRAM.width ? 0.45 : 1

export const tram: Sprite[] = [
  { name: 'tram', ...STOP, breaksWith: 'tram-lever', looks: { tram: () => paintDrivenTram(), cracked: () => paintDrivenTram('cracked') }, now: moment => isHere(moment) ? 'tram' : null, cracked: moment => isHere(moment) ? 'cracked' : null, at, alpha },
  { name: 'tram-lit', x: STOP.x, feet: STOP.feet + 8, isLit: true, looks: { lit: paintTramLit }, now: moment => isHere(moment) ? 'lit' : null, at, alpha },
]
