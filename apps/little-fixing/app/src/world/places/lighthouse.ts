import type { Light, RoomId, Save } from '@ld/little-fixing-core'
import type { Time } from '../art/lighthouse/outside'
import type { Place, Sprite } from './types'
import { hasGotRound } from '@ld/little-fixing-core'
import { paintDrawers } from '../art/kit/cupboards'
import { paintBarrel, paintNets } from '../art/kit/harbour-things'
import { buoys, paintShelves, shelf } from '../art/kit/shelves'
import { paintParcelPacked } from '../art/kit/small-things'
import { framed } from '../art/kit/wall-things'
import { BOAT, BUNKS, FLIGHTS, KITCHEN, LANTERNS, OILS, STORES, TOWER_PICTURE } from '../art/lighthouse/layout'
import { paintFoam, paintOutside, paintShip } from '../art/lighthouse/outside'
import { paintBoots, paintBunks, paintCatShelf, paintDrums, paintDryBoat, paintLifebelt, paintLogbook, paintOilskin, paintRopes, paintSpares, paintStove, paintTableForFour, paintWeight } from '../art/lighthouse/things'
import { paintDoorway, paintHatch, paintLantern, paintLanternLit, paintTower } from '../art/lighthouse/tower'
import { picture } from '../art/paint'
import { catSprite } from './common'
import { isLightOn } from './harbour-helpers'
import { still } from './helpers'
import { isDusk, isGold, isNight, looping } from './hill-helpers'
import { lensRoom } from './lens-room'
import { takeTurns } from './types'

/** Inside the lighthouse. It is dark, and one more lantern is lit for every piece of the gear that goes up past it. */

const { x: left, y: top, height } = TOWER_PICTURE

/** How many are lit: one for each piece in place, and one for the piece going past now. */
const lit = (save: Save) => (save.fitted['lens-gear']?.pieces ?? 0) + (save.carrying.some(({ part }) => part === 'lens-gear') ? 1 : 0)

const whole = { x: left, feet: top + height }
const outside = (time: Time, alpha: NonNullable<Sprite['alpha']>): Sprite => ({ name: `outside-${time}`, ...whole, isLit: true, looks: { plain: () => paintOutside(time) }, now: moment => alpha(moment) > 0 ? 'plain' : null, alpha })

const view: Sprite[] = [
  outside('day', () => 1),
  outside('gold', isGold),
  outside('dusk', isDusk),
  outside('night', isNight),
  { name: 'foam', x: 310, feet: 652, isLit: true, ...looping(paintFoam, 3, 0.5) },
  { name: 'ship', x: -14, feet: 480, isLit: true, looks: { dim: () => paintShip(false), bright: () => paintShip(true) }, now: moment => isNight(moment) === 0 ? null : takeTurns(moment, 6, 0.5) === 1 ? 'bright' : 'dim' },
]

const lanterns = LANTERNS.flatMap(({ x, y }, one): Sprite[] => [
  still(`lantern-${one}`, x - 9, y + 34, paintLantern, { sheet: 'lantern' }),
  { name: `lantern-lit-${one}`, sheet: 'lantern-lit', x: x - 9, feet: y + 34, isLit: true, looks: frame => paintLanternLit(Number(frame)), now: moment => lit(moment.save) > one ? String(takeTurns({ ...moment, now: moment.now + one * 0.7 }, 2, 1.1)) : null },
])

/** Against the wall behind you, on each floor. */
const back = (floor: number) => floor - 14

const lowest: Sprite[] = [
  still('stores', 80, back(STORES), () => paintShelves({ wide: 48, kinds: ['tins', 'jars', 'tins'], tone: 'chestnut', salt: 3 })),
  still('barrel', 144, back(STORES), () => paintBarrel('lid')),
  still('parcel', 175, back(STORES), () => paintParcelPacked()),
  still('spares', 258, back(STORES), paintSpares),
  still('oilskin', 268, STORES - 58, paintOilskin, { layer: 'floor' }),
  still('boat', 106, back(BOAT), paintDryBoat),
  still('buoys', 216, BOAT - 82, () => picture(44, 26, brush => buoys(brush, 0, 0, 42)), { layer: 'floor' }),
  still('lifebelt', 263, BOAT - 54, paintLifebelt, { layer: 'floor' }),
  still('nets', 258, back(BOAT), () => paintNets(4)),
]

const upper: Sprite[] = [
  still('bunks', 148, back(BUNKS), paintBunks),
  still('chest', 260, back(BUNKS), () => paintDrawers({ wide: 28, tone: 'chestnut', rows: 2 })),
  still('picture', 38, BUNKS - 50, () => picture(20, 18, brush => framed(brush, 0, 0, 'boat')), { layer: 'floor' }),
  still('plates', 208, KITCHEN - 40, () => picture(48, 22, brush => shelf(brush, 0, 17, 48, 'cups')), { layer: 'floor' }),
  still('cat-picture', 38, KITCHEN - 48, () => picture(20, 18, brush => framed(brush, 0, 0, 'lighthouse', { frame: 'brass' })), { layer: 'floor' }),
  still('spare-barrel', 264, back(OILS), () => paintBarrel('lid')),
  still('boots', 110, back(BUNKS), paintBoots),
  { name: 'table', x: 122, feet: back(KITCHEN), looks: { dusty: () => paintTableForFour(false), clean: () => paintTableForFour(true) }, now: ({ save }) => hasGotRound('lens-gear')(save) ? 'clean' : 'dusty' },
  still('stove', 257, back(KITCHEN), paintStove),
  still('drums', 46, back(OILS), paintDrums),
  { name: 'logbook', x: 126, feet: back(OILS), looks: { empty: () => paintLogbook(false), lit: () => paintLogbook(true) }, now: ({ save }) => isLightOn(save) ? 'lit' : 'empty' },
  still('ropes', 172, back(OILS), paintRopes),
  still('weight', 74, 79, paintWeight, { layer: 'floor' }),
  still('cat-shelf', 256, 74, paintCatShelf),
  // It was behind you at the bottom.
  catSprite(260, 61),
]

/** Out to the harbour. The door is always open, so that is the one place it is never quite dark. */
const doorway = (time: Time, alpha: NonNullable<Sprite['alpha']>): Sprite => still(`doorway-${time}`, 0, STORES - 16, () => paintDoorway(time), { layer: 'floor', alpha })

const hatch = { x: FLIGHTS[4].x - 8, feet: 34 }

const tower: Place = {
  paint: paintTower,
  picture: TOWER_PICTURE,
  bounds: TOWER_PICTURE,
  light: towerLight,
  sprites: [
    ...view,
    { name: 'hatch', ...hatch, layer: 'floor', looks: { dark: () => paintHatch(false), lit: () => paintHatch(true) }, now: ({ save }) => isLightOn(save) ? 'lit' : 'dark' },
    doorway('day', () => 1),
    doorway('gold', isGold),
    doorway('dusk', isDusk),
    doorway('night', isNight),
    ...lowest,
    ...upper,
    ...lanterns,
  ],
  glows: [
    { x: 14 - left, y: STORES - 14 - top, reach: { x: 58, y: 46 } },
    ...LANTERNS.map(({ x, y }, one) => ({ x: x - left, y: y + 48 - top, reach: { x: 92, y: 64 }, when: (save: Save) => lit(save) > one })),
    { x: 240 - left, y: 60 - top, reach: { x: 80, y: 90 }, when: isLightOn },
  ],
}

const DARK = [76, 72, 134] as const
const LIT = [134, 124, 180] as const
/** It has its own dark, at any time of day, and there is a little less of it with every lantern. */
function towerLight(save: Save): Light {
  const share = Math.min(1, lit(save) / LANTERNS.length)
  const [red, green, blue] = DARK.map((from, channel) => Math.round(from + (LIT[channel]! - from) * share)) as [number, number, number]
  return { colour: [red, green, blue], lamps: 1, shadows: 1 }
}

export const lighthouse = { 'lighthouse': tower, 'lens-room': lensRoom } satisfies Partial<Record<RoomId, Place>>
