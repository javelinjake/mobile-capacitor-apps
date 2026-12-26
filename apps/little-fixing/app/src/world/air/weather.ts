import type { Room } from '@ld/little-fixing-core'
import type { Dress } from '../art/kit/months'
import type { Area } from '../camera'
import { paintFogSheet, paintRainSheet, paintSnowSheet, SHEET } from '../art/months/air'
import { scatter } from '../art/paint'

/** Rain, snow and fog: which sheets are laid over the picture, how they move, and what lands. Numbers only, so it can be tested. */

interface Sheet {
  paint: (isNear: boolean) => HTMLCanvasElement
  /** Art pixels a second, across and down, for the far one and the near one. */
  falls: readonly [far: readonly [number, number], near: readonly [number, number]]
  /** How far it swings from side to side on the way. */
  sways: number
}

export const SHEETS = {
  rain: { paint: paintRainSheet, falls: [[60, 290], [84, 420]], sways: 0 },
  snow: { paint: paintSnowSheet, falls: [[3, 17], [6, 30]], sways: 7 },
  fog: { paint: paintFogSheet, falls: [[5, 0], [-8, 0]], sways: 3 },
} satisfies Record<string, Sheet>
export type SheetName = keyof typeof SHEETS

/** October mornings start in the mist, and it has gone by ten. */
const MIST = { from: 7 * 60, gone: 10 * 60, thickest: 0.75 }

/** What is lying over the picture today, and how thick it is, from 0 to 1. */
export function sheetOver({ month, weather, where }: Dress, minute: number, steps: number): { name: SheetName, thick: number } | null {
  if (where === 'indoors')
    return null
  if (weather === 'rain' || weather === 'snow')
    return { name: weather, thick: 1 }
  if (weather === 'fog')
    return { name: 'fog', thick: thinned(steps) }
  const left = month === 'October' && weather === 'dry' ? Math.min(1, (MIST.gone - minute) / (MIST.gone - MIST.from)) : 0
  return left > 0 ? { name: 'fog', thick: left * MIST.thickest * thinned(steps) } : null
}

/** Fog lets you through as you walk: it is half gone after this many steps, and never goes altogether. */
const THINS = { over: 60, least: 0.45 }
function thinned(steps: number) {
  return Math.max(THINS.least, 1 - steps / THINS.over)
}

/** How far a sheet has moved, so it looks as if it belongs to the ground and not to the glass. With things calm it stays put. */
export function sheetAt(name: SheetName, isNear: boolean, { now, isCalm }: { now: number, isCalm: boolean }, scroll: { x: number, y: number }): { x: number, y: number } {
  const { falls, sways } = SHEETS[name]
  const [across, down] = falls[isNear ? 1 : 0]
  const time = isCalm ? 0 : now
  const swing = sways * Math.sin(time * (isNear ? 0.9 : 0.6))
  const within = (value: number) => ((Math.round(value) % SHEET) + SHEET) % SHEET
  return { x: within(scroll.x - time * across - swing), y: within(scroll.y - time * down) }
}

/** What the day’s sky does to every colour under it, multiplied on. */
export const TINTS: Partial<Record<Dress['weather'], number>> = { rain: 0xC9D3E2, fog: 0xE6EAEE, snow: 0xE4EAF6 }

/** The first row out from under a roof that is painted as if it were not there. */
const OPEN_FROM: Partial<Record<Room['id'], number>> = { station: 8 }

/** Whether the rain gets to a tile: open ground, with nothing over it. */
export const isUnderTheSky = ({ id, map }: Pick<Room, 'id' | 'map'>, x: number, y: number) => y >= (OPEN_FROM[id] ?? 0) && (map[y]?.[x] ?? '#') !== '#'

/** How many drops are landing at once, and how long each takes over it. */
export const SPLASHES = 10
const SPLASH_SECONDS = 0.42
const TILE = 16

/** Where one of them is landing, or null if that is a roof, a wall or the sea, or the floor of the ticket hall. */
export function splashAt(index: number, { now, isCalm }: { now: number, isCalm: boolean }, view: Area, room: Room): { x: number, y: number, frame: number } | null {
  const turns = (isCalm ? 0 : now) / SPLASH_SECONDS + index / SPLASHES
  const turn = Math.floor(turns)
  const x = Math.round(view.x + scatter(turn, index, 931) * view.width)
  const y = Math.round(view.y + scatter(turn, index, 932) * view.height)
  return isUnderTheSky(room, Math.floor(x / TILE), Math.floor(y / TILE)) ? { x, y, frame: isCalm ? 1 : Math.floor((turns - turn) * 3) } : null
}

/** You can see your breath from November until February, unless it is raining on it. */
export const hasBreath = ({ month, weather, where }: Dress) => where !== 'indoors' && weather !== 'rain' && ['November', 'December', 'January', 'February'].includes(month)

/** How many people’s breath is shown: yours, and whoever is nearest. */
export const BREATHS = 3
const BREATH = { every: 3.4, lasts: 1.1 }

/** The puff in front of one mouth. Nobody holds their breath, so with things calm there is none to see. */
export function breathAt(index: number, { now, isCalm }: { now: number, isCalm: boolean }): { frame: number, rise: number } | null {
  const since = (now + index * 1.27) % BREATH.every
  // The very last moment of it is the end of the third picture. There is no fourth.
  return isCalm || since >= BREATH.lasts ? null : { frame: Math.min(2, Math.floor(since / BREATH.lasts * 3)), rise: Math.round(since * 4) }
}
