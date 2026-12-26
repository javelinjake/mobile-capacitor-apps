import type { Shower } from '../art/home/bathroom'
import type { Moment, Place, Sprite } from './types'
import { hasGotRound, yourDucks } from '@ld/little-fixing-core'
import { BATHROOM_PICTURE, paintBathroom, paintBathroomLit, paintDuck, paintFernStool, paintShowerOver, paintSteamCloud, paintWetFloor } from '../art/home/bathroom'
import { paintLaundry } from '../art/kit/wash-things'
import { paintWinners } from '../art/pier/winners'
import { takeTurns } from './types'

/** The bathroom. The shower knows when you are there. */

const isMended = ({ save }: Pick<Moment, 'save'>) => save.fitted['shower-bracket'] !== undefined
/** Standing at the bath, or one step back from it. */
const isAtTheBath = ({ you }: Moment) => you.x <= 4 && you.y >= 2 && you.y <= 3

/** Lying down, it goes off when you come near. Up on its bracket it drips politely, and runs while you are in front of it. */
function shower(moment: Moment): Shower {
  if (!isMended(moment))
    return isAtTheBath(moment) ? (['lying-wet-0', 'lying-wet-1'] as const)[takeTurns(moment, 2, 0.14)]! : 'lying'
  return isAtTheBath(moment)
    ? (['up-on-0', 'up-on-1'] as const)[takeTurns(moment, 2, 0.16)]!
    : (['up-drip-0', 'up-drip-1', 'up-drip-2'] as const)[takeTurns(moment, 3, 0.45)]!
}

/** Where each cloud starts, how long it takes to rise and how far it has drifted by then. */
const CLOUDS = [{ x: 14, y: 4, size: 1, start: 0 }, { x: 34, y: 8, size: 0, start: 2.4 }, { x: 88, y: 6, size: 2, start: 4.1 }, { x: 8, y: 12, size: 2, start: 5.2 }] as const
const RISES = { seconds: 7, up: 34, along: 9 }
const riseOf = ({ now, isCalm }: Moment, start: number) => isCalm ? 0.35 : (now + start) % RISES.seconds / RISES.seconds

const steam = CLOUDS.map(({ x, y, size, start }, index): Sprite => ({
  name: `steam-${index}`,
  layer: 'over',
  x,
  feet: y,
  looks: { plain: () => paintSteamCloud(size) },
  at: moment => ({ x: Math.round(riseOf(moment, start) * RISES.along), y: -Math.round(riseOf(moment, start) * RISES.up) }),
  alpha: moment => 0.42 * Math.sin(Math.PI * riseOf(moment, start)),
}))

const { left, top, width, height } = BATHROOM_PICTURE
const picture = { x: -left, y: -top, width, height }

export const bathroom: Place = {
  paint: paintBathroom,
  paintLit: paintBathroomLit,
  hasWayOutBelow: true,
  picture,
  bounds: picture,
  sprites: [
    { name: 'shower', part: 'shower-bracket', x: 2, feet: 17, looks: look => paintShowerOver(look as Shower), now: shower },
    { name: 'wet-floor', part: 'shower-bracket', layer: 'floor', x: 34, feet: 66, looks: { wet: paintWetFloor }, now: moment => isMended(moment) ? null : 'wet' },
    { name: 'duck', x: 49, feet: 8, looks: { plain: paintDuck }, at: moment => ({ x: 0, y: takeTurns(moment, 2, 1.1) }) },
    { name: 'winners', x: 3, feet: 19, looks: paintWinners, now: ({ save }) => yourDucks(save).map(({ id }) => id).join(' ') || null },
    { name: 'fern', x: 102, feet: 95, looks: { plain: paintFernStool } },
    { name: 'laundry', x: 1, feet: 94, looks: { full: () => paintLaundry(), towel: () => paintLaundry({ isFull: false }) }, now: ({ save }) => hasGotRound('shower-bracket')(save) ? 'towel' : 'full' },
    ...steam,
  ],
  glows: [
    { x: left + 82, y: top - 20, reach: { x: 84, y: 74 } },
    // It is all white tiles, so one lamp gets nearly everywhere.
    { x: left + 64, y: top + 30, reach: { x: 118, y: 112 } },
  ],
}
