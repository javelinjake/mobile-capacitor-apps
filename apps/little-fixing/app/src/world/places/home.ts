import type { RoomId, Save } from '@ld/little-fixing-core'
import type { Place, Sprite } from './types'
import { hasCablePost, isThere, onTheStep, rooms, village } from '@ld/little-fixing-core'
import { GARAGE, GARDEN_PICTURE, paintBeans, paintButt, paintGarden, paintGardenLit, paintGateOpen, paintGateShut, paintSea, paintSign, paintStreetLamp, SEA } from '../art/garden'
import { paintDelivery } from '../art/home/filament'
import { paintForSale, paintGarageDoor, paintGarageLit, paintMendingBoard } from '../art/home/garage-outside'
import { KITCHEN_PICTURE, paintKitchen, paintKitchenLit, paintTable, paintWellies } from '../art/kitchen'
import { paintVisitorSitting } from '../art/people'
import { paintParcel, paintPlant, paintRoom, paintRoomLit, paintSunbeam, ROOM_PICTURE } from '../art/room'
import { paintCablePost } from '../art/villages/great-wobbling/machinery'
import { bedroomThings } from './bedroom'
import { catSprite } from './common'
import { takeTurns } from './types'

const inRoom = (x: number, y: number) => ({ x: x + ROOM_PICTURE.left, y: y + ROOM_PICTURE.top })
const inKitchen = (x: number, y: number) => ({ x: x + KITCHEN_PICTURE.left, y: y + KITCHEN_PICTURE.top })
const inGarden = (x: number, y: number) => ({ x: x + GARDEN_PICTURE.left, y })

const indoors = ({ left, top, width, height }: typeof ROOM_PICTURE) => ({ x: -left, y: -top, width, height })

const bedroom: Place = {
  paint: paintRoom,
  paintLit: paintRoomLit,
  hasWayOutBelow: true,
  picture: indoors(ROOM_PICTURE),
  bounds: indoors(ROOM_PICTURE),
  sprites: [
    { name: 'plant', x: 0, feet: 160, looks: { plain: paintPlant } },
    { name: 'parcel', x: 158, feet: 112, looks: { plain: paintParcel } },
    { name: 'sunbeam', x: 38, feet: 62, layer: 'floor', looks: { plain: paintSunbeam }, alpha: ({ lamps }) => 1 - lamps },
    ...bedroomThings,
  ],
  glows: [
    { ...inRoom(73, 0), reach: { x: 72, y: 58 } },
    { ...inRoom(116, -2), reach: { x: 46, y: 36 } },
  ],
}

const kitchen: Place = {
  paint: paintKitchen,
  paintLit: paintKitchenLit,
  hasWayOutBelow: true,
  picture: indoors(KITCHEN_PICTURE),
  bounds: indoors(KITCHEN_PICTURE),
  sprites: [
    { name: 'table', x: 104, feet: 65, looks: { plain: paintTable } },
    { name: 'wellies', x: 160, feet: 111, looks: { plain: paintWellies } },
  ],
  glows: [{ ...inKitchen(148, -10), reach: { x: 92, y: 74 } }],
}

const lamp = (name: string, x: number): Sprite => ({ name, sheet: 'lamp', x, feet: 256, looks: { plain: paintStreetLamp } })

const ownsGarage = (save: Save) => save.place !== 'box-room'
const door = { x: GARAGE.x + 2, feet: GARAGE.feet }
/** Shut, with a price on it. Then it is yours, and it is never shut again. */
const garageDoor: Sprite[] = [
  { name: 'garage-door', ...door, layer: 'floor', looks: { shut: () => paintGarageDoor(false), open: () => paintGarageDoor(true) }, now: ({ save }) => ownsGarage(save) ? 'open' : 'shut' },
  { name: 'garage-lit', ...door, feet: door.feet + 8, isLit: true, looks: { plain: paintGarageLit }, now: ({ save }) => ownsGarage(save) ? 'plain' : null },
  { name: 'for-sale', x: door.x - 1, feet: door.feet - 3, looks: { plain: () => paintForSale(village.places.find(({ id }) => id === 'garage')!.costs) }, now: ({ save }) => ownsGarage(save) ? null : 'plain' },
  { name: 'mending', x: door.x - 2, feet: door.feet - 32, looks: { plain: paintMendingBoard }, now: ({ save }) => ownsGarage(save) ? 'plain' : null },
]

const theirStep = rooms.garden.things.find(({ id }) => id === 'on-the-step')!
/** One morning only, and the map knows which. As far along the step as he can get, and back against the door frame. */
const visitorOnTheStep: Sprite = {
  name: 'on-the-step',
  x: 200,
  feet: 118,
  looks: { still: () => paintVisitorSitting(3).stand, blink: () => paintVisitorSitting(3).blink },
  now: ({ save, now, isCalm }) => !isThere(save, theirStep) ? null : !isCalm && now % 4.3 < 0.15 ? 'blink' : 'still',
}

const theParcel = rooms.garden.things.find(({ id }) => id === 'parcel')!
/** What the van has left, just along from the front door, for as long as you leave it there. */
const fromTheVan: Sprite = {
  name: 'parcel',
  x: theParcel.at[0]!.x * 16 - 4,
  feet: theParcel.at[0]!.y * 16 + 15,
  looks: count => paintDelivery(Number(count)),
  now: ({ save }) => isThere(save, theParcel) ? String(Math.min(3, onTheStep(save).length)) : null,
}

/** Post by cable car, from the day you are given it. The basket is there for as long as what came in it is on the step. */
const cablePost: Sprite = {
  name: 'cable-post',
  x: 304,
  feet: 109,
  looks: { bare: () => paintCablePost(false), basket: () => paintCablePost(true) },
  now: ({ save }) => !hasCablePost(save) ? null : onTheStep(save).some(({ minute }) => minute !== undefined) ? 'basket' : 'bare',
}

const garden: Place = {
  paint: paintGarden,
  paintLit: paintGardenLit,
  picture: { x: -GARDEN_PICTURE.left, y: 0, width: GARDEN_PICTURE.width, height: GARDEN_PICTURE.height },
  bounds: { x: 0, y: 0, width: 26 * 16, height: GARDEN_PICTURE.height },
  sprites: [
    { name: 'sea', x: -GARDEN_PICTURE.left, feet: SEA.y + SEA.height, layer: 'floor', looks: { one: () => paintSea(0), two: () => paintSea(1) }, now: moment => ['one', 'two'][takeTurns(moment, 2, 0.9)]! },
    { name: 'butt', x: 144, feet: 113, looks: { plain: paintButt } },
    { name: 'beans', x: 240, feet: 144, looks: { plain: paintBeans } },
    // Shut it fills its tile. Open it is swung against the fence at the left.
    { name: 'gate-shut', x: 208, feet: 193, part: 'gate-handle', looks: { shut: () => paintGateShut(false) }, now: ({ save }) => save.fitted['gate-handle'] ? null : 'shut', cracked: () => null },
    { name: 'gate-open', x: 205, feet: 193, part: 'gate-handle', looks: { open: () => paintGateOpen(true), cracked: () => paintGateOpen(false) }, now: ({ save }) => save.fitted['gate-handle'] ? 'open' : null, cracked: () => 'cracked' },
    { name: 'sign', x: 269, feet: 208, looks: { plain: paintSign } },
    lamp('lamp-left', 113),
    lamp('lamp-right', 321),
    catSprite(160, 255),
    visitorOnTheStep,
    fromTheVan,
    cablePost,
    ...garageDoor,
  ],
  glows: [
    { ...inGarden(120, 246), reach: { x: 60, y: 40 } },
    { ...inGarden(328, 246), reach: { x: 60, y: 40 } },
    { ...inGarden(216, 118), reach: { x: 38, y: 24 } },
    { ...inGarden(288, 114), reach: { x: 38, y: 26 }, when: ownsGarage },
  ],
}

export const home = { bedroom, kitchen, garden } satisfies Partial<Record<RoomId, Place>>
