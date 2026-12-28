import type { Colour, Light, RoomId, Save } from '@ld/little-fixing-core'
import type { SheetName } from '../air/weather'
import type { Moment, Place, Sprite } from './types'
import { find, monthOf, skyAt, TILE, village, weatherOn } from '@ld/little-fixing-core'
import { sheetAt, SHEETS } from '../air/weather'
import { outThere } from '../art/kit/months'
import { SHEET } from '../art/months/air'
import { picture } from '../art/paint'
import { atNight, paintDusk } from '../art/tram/dark'
import { FAR, paintGull, paintHills, paintHillsLit, paintNightSky, paintSky, SKY_DEEP } from '../art/tram/hills'
import { GLOBES, paintInside, paintInsideLit } from '../art/tram/inside'
import { BOUNDS, FLOOR, LAP, STREET, TRAM_PICTURE } from '../art/tram/layout'
import { paintBeam, paintBell, paintLever, paintSeat } from '../art/tram/seats'
import { paintVillage, paintVillageLit } from '../art/tram/village'
import { takeTurns } from './types'

/**
 * Riding the tram. The village behind the glass is one long picture that slides past and comes round again, with the
 * hills behind it going slower. Everything outside is under everybody's feet, in the order it is listed here, and the
 * tram is the last of it, with holes for windows.
 */

const { x: LEFT, y: TOP, height: HIGH } = TRAM_PICTURE
/** Art pixels a second. About as fast as a bicycle, on purpose. */
const SPEED = { village: 40, hills: 5 }

/** Twice, one after the other, so there is always some of it at both ends. Len drives to the left, so it goes to the right. */
export function goingPast(name: string, lap: number, speed: number, copies: number, sprite: Pick<Sprite, 'feet' | 'looks'> & Partial<Sprite>): Sprite[] {
  return Array.from({ length: copies }, (_, copy): Sprite => ({
    name: `${name}-${copy}`,
    sheet: name,
    layer: 'floor',
    x: LEFT,
    at: ({ now, isCalm }) => ({ x: (isCalm ? 0 : Math.floor(now * speed) % lap) + (copy - 1) * lap, y: 0 }),
    ...sprite,
  }))
}

type When = Pick<Moment, 'save' | 'lamps'>
export const byLamps = ({ lamps }: When) => lamps
/** How far it is from dusk to properly dark, from 0 to 1. */
export const darkness = ({ save, lamps }: When) => skyAt(save.minute, monthOf(save.day)).night * lamps
/** There as much as `share` says, and not there at all when it says nothing. */
export function fadesIn(share: (when: When) => number, look: (when: When) => string = () => 'plain'): Pick<Sprite, 'now' | 'alpha'> {
  return { now: moment => share(moment) > 0 ? look(moment) : null, alpha: share }
}

const isLit = (save: Save) => save.fitted['lens-gear']?.pieces === find(village, 'lens-gear').pieces

const { width: WIDE } = TRAM_PICTURE
/** One sheet of weather over and over, and one more than fits, because it moves. */
function paintWeather(name: SheetName, isNear: boolean) {
  const sheet = SHEETS[name].paint(isNear)
  return picture(WIDE + SHEET, HIGH + SHEET, (brush) => {
    for (let x = 0; x < WIDE + SHEET; x += SHEET) {
      for (let y = 0; y < HIGH + SHEET; y += SHEET)
        brush.drawImage(sheet, x, y)
    }
  })
}

/** Rain, snow or fog between the village, or the country, and the glass. It stays out there. */
export const weatherOutside = [false, true].map((isNear): Sprite => {
  const looks = Object.fromEntries((Object.keys(SHEETS) as SheetName[]).map(name => [name, () => paintWeather(name, isNear)]))
  const nameIn = ({ save }: Pick<Moment, 'save'>) => Object.keys(SHEETS).find((name): name is SheetName => name === weatherOn(save)) ?? null
  return {
    name: isNear ? 'weather-near' : 'weather-far',
    layer: 'floor',
    x: LEFT,
    feet: TOP + HIGH + SHEET,
    looks,
    now: nameIn,
    at: (moment) => {
      const name = nameIn(moment)
      const { x, y } = name ? sheetAt(name, isNear, moment, { x: 0, y: 0 }) : { x: 0, y: 0 }
      return { x: -x, y: -y }
    },
  }
})

/** The sky and the hills, which are the same from the railcar. Each has its night laid over it, and then its lamps. */
export const farAway: Sprite[] = [
  { name: 'night-sky', layer: 'floor', x: LEFT, feet: TOP + SKY_DEEP, looks: { plain: paintNightSky }, ...fadesIn(darkness) },
  ...goingPast('hills', LAP.hills, SPEED.hills, 3, { feet: FAR.feet, looks: { plain: () => outThere(paintHills) } }),
  ...goingPast('hills-night', LAP.hills, SPEED.hills, 3, { feet: FAR.feet, looks: { plain: () => atNight(outThere(paintHills)) }, ...fadesIn(darkness) }),
  ...goingPast('hills-lit', LAP.hills, SPEED.hills, 3, { feet: FAR.feet, looks: { plain: () => paintHillsLit(false), lighthouse: () => paintHillsLit(true) }, ...fadesIn(byLamps, ({ save }) => isLit(save) ? 'lighthouse' : 'plain') }),
]

/** The far things, then the near things. */
const outside: Sprite[] = [
  ...farAway,
  ...goingPast('village', LAP.village, SPEED.village, 2, { feet: TOP + HIGH, looks: { plain: () => outThere(paintVillage) } }),
  ...goingPast('village-night', LAP.village, SPEED.village, 2, { feet: TOP + HIGH, looks: { plain: () => atNight(outThere(paintVillage)) }, ...fadesIn(darkness) }),
  { name: 'dusk', layer: 'floor', x: LEFT, feet: TOP + HIGH, looks: { plain: paintDusk }, ...fadesIn(moment => moment.lamps - darkness(moment)) },
  ...goingPast('village-lit', LAP.village, SPEED.village, 2, { feet: STREET.kerb, looks: { plain: () => outThere(paintVillageLit) }, ...fadesIn(byLamps) }),
]

/** It keeps up, without trying very hard, and drops back a bit now and then to show that it could stop. */
const gull: Sprite = {
  name: 'gull',
  layer: 'floor',
  x: 128,
  feet: -26,
  looks: { up: () => paintGull(true), down: () => paintGull(false) },
  now: ({ now, isCalm }) => !isCalm && now % 3.2 < 1.6 && takeTurns({ now, isCalm }, 2, 0.2) === 1 ? 'down' : 'up',
  at: ({ now, isCalm }) => isCalm ? { x: 0, y: 0 } : { x: Math.round(Math.sin(now * 0.4) * 34), y: Math.round(Math.sin(now * 1.3) * 3) },
}

/** Every tile you can sit on, along the windows and along this side. */
const SEATS = [0, 3].flatMap(y => [4, 6, 8, 10].map(x => ({ x, y })))
const seats = [{ x: 1, y: 1 }, ...SEATS].map(({ x, y }, index): Sprite => ({
  name: `seat-${index}`,
  sheet: 'seat',
  x: x * TILE - 3,
  feet: (y + 1) * TILE + 1,
  looks: { plain: () => paintSeat(false), drivers: () => paintSeat(true) },
  now: () => index === 0 ? 'drivers' : 'plain',
}))

/** The light goes round once in this long, and is in the tram for this much of it. */
const ROUND = { seconds: 7, passes: 1.6 }
/** Every so often it comes round, and there are all the faces. */
const beam: Sprite = {
  name: 'beam',
  isLit: true,
  x: -90,
  feet: FLOOR.height,
  looks: { plain: paintBeam },
  now: ({ save, now, isCalm }) => isLit(save) && !isCalm && skyAt(save.minute, monthOf(save.day)).night > 0 && now % ROUND.seconds < ROUND.passes ? 'plain' : null,
  at: ({ now, isCalm }) => ({ x: isCalm ? 0 : Math.round(now % ROUND.seconds / ROUND.passes * (FLOOR.width + 90)), y: 0 }),
}

/** It has lamps of its own, so when it is blue outside it is only a little less bright in here. */
const LAMPLIGHT: Colour = [255, 238, 208]
export function inTheTram(_: Save, { colour, lamps, shadows }: Light): Light {
  return { colour: colour.map((part, channel) => Math.round(part + (LAMPLIGHT[channel]! - part) * lamps * 0.78)) as Colour, lamps, shadows }
}

const inside: Place = {
  paint: () => outThere(paintSky),
  paintLit: paintInsideLit,
  picture: TRAM_PICTURE,
  bounds: BOUNDS,
  light: inTheTram,
  sprites: [
    ...outside,
    ...weatherOutside,
    gull,
    { name: 'inside', layer: 'floor', x: LEFT, feet: TOP + HIGH, looks: { plain: paintInside } },
    ...seats,
    { name: 'lever', x: 0, feet: 42, breaksWith: 'tram-lever', looks: { up: () => paintLever(false), pulled: () => paintLever(true), snapped: () => paintLever(false, true) }, now: moment => takeTurns(moment, 3, 2.1) === 1 ? 'pulled' : 'up', cracked: () => 'snapped' },
    { name: 'bell', x: 4, feet: 63, looks: { plain: paintBell } },
    beam,
  ],
  glows: GLOBES.map(({ x, y }) => ({ x, y, reach: { x: 52, y: 56 } })),
}

export const tram = { tram: inside } satisfies Partial<Record<RoomId, Place>>
