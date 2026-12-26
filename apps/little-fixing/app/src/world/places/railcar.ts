import type { RoomId } from '@ld/little-fixing-core'
import type { Place, Sprite } from './types'
import { TILE } from '@ld/little-fixing-core'
import { outThere } from '../art/kit/months'
import { COUNTRY, paintCountry } from '../art/railcar/country'
import { paintBrake, paintFoldedSheet, paintRailcarInside, paintRailcarInsideLit, RAILCAR_BOUNDS, RAILCAR_LAMPS } from '../art/railcar/inside'
import { atNight, paintDusk } from '../art/tram/dark'
import { paintSky } from '../art/tram/hills'
import { TRAM_PICTURE } from '../art/tram/layout'
import { paintSeat } from '../art/tram/seats'
import { darkness, fadesIn, farAway, goingPast, inTheTram, weatherOutside } from './tram'
import { takeTurns } from './types'

/** Riding the railcar: the tram's picture, with fields going past it and not the village, and a bit quicker. */

const { x: LEFT, y: TOP, height: HIGH } = TRAM_PICTURE
/** Art pixels a second. It has been waiting a long time to do this. */
const SPEED = 64

/** Every tile you can sit on. The first is Arthur's. */
const SEATS = [{ x: 1, y: 1 }, { x: 4, y: 0 }, { x: 7, y: 0 }, { x: 5, y: 3 }, { x: 8, y: 3 }]
const seats = SEATS.map(({ x, y }, index): Sprite => ({
  name: `seat-${index}`,
  sheet: 'seat',
  x: x * TILE - 3,
  feet: (y + 1) * TILE + 1,
  looks: { plain: () => paintSeat(false) },
}))

const inside: Place = {
  paint: () => outThere(paintSky),
  paintLit: paintRailcarInsideLit,
  picture: TRAM_PICTURE,
  bounds: RAILCAR_BOUNDS,
  light: inTheTram,
  sprites: [
    ...farAway,
    ...goingPast('country', COUNTRY.lap, SPEED, 3, { feet: TOP + HIGH, looks: { plain: () => outThere(paintCountry) } }),
    ...goingPast('country-night', COUNTRY.lap, SPEED, 3, { feet: TOP + HIGH, looks: { plain: () => atNight(outThere(paintCountry)) }, ...fadesIn(darkness) }),
    { name: 'dusk', layer: 'floor', x: LEFT, feet: TOP + HIGH, looks: { plain: paintDusk }, ...fadesIn(moment => moment.lamps - darkness(moment)) },
    ...weatherOutside,
    { name: 'inside', layer: 'floor', x: LEFT, feet: TOP + HIGH, looks: { plain: paintRailcarInside } },
    ...seats,
    { name: 'brake', x: -1, feet: 44, looks: { off: () => paintBrake(0), on: () => paintBrake(1) }, now: moment => takeTurns(moment, 4, 1.7) === 2 ? 'on' : 'off' },
    { name: 'sheet', x: 142, feet: 46, looks: { plain: paintFoldedSheet } },
  ],
  glows: RAILCAR_LAMPS.map(({ x, y }) => ({ x, y, reach: { x: 52, y: 56 } })),
}

export const railcar = { railcar: inside } satisfies Partial<Record<RoomId, Place>>
