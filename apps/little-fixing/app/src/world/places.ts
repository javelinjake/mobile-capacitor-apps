import type { RoomId } from '@ld/little-fixing-core'
import type { Glow } from './art/light'
import type { Area } from './camera'
import { GARDEN_PICTURE, paintBeans, paintButt, paintGarden, paintGardenLit, paintSign, paintStreetLamp } from './art/garden'
import { KITCHEN_PICTURE, paintKitchen, paintKitchenLit, paintTable, paintWellies } from './art/kitchen'
import { paintParcel, paintPlant, paintRoom, paintRoomLit, ROOM_PICTURE } from './art/room'

/** A thing that stands on the ground: you can be in front of it or behind it. */
export interface Standing {
  name: string
  paint: () => HTMLCanvasElement
  /** Its bottom left corner. */
  x: number
  feet: number
}

export interface Place {
  paint: () => HTMLCanvasElement
  /** Where the picture's top left goes, with the map's first tile at 0, 0. */
  picture: { x: number, y: number, width: number, height: number }
  /** What the camera may show. */
  bounds: Area
  /** The way out is along the bottom, so it has to clear the words there when the phone is sideways. */
  hasWayOutBelow: boolean
  standing: Standing[]
  glows: Glow[]
  /** Laid over the dark from the picture's top left: the glass of whatever is lit. */
  paintLit: () => HTMLCanvasElement
}

const inRoom = (x: number, y: number) => ({ x: x + ROOM_PICTURE.left, y: y + ROOM_PICTURE.top })
const inKitchen = (x: number, y: number) => ({ x: x + KITCHEN_PICTURE.left, y: y + KITCHEN_PICTURE.top })
const inGarden = (x: number, y: number) => ({ x: x + GARDEN_PICTURE.left, y })

export const places: Record<RoomId, Place> = {
  room: {
    paint: paintRoom,
    paintLit: paintRoomLit,
    hasWayOutBelow: true,
    picture: { x: -ROOM_PICTURE.left, y: -ROOM_PICTURE.top, width: ROOM_PICTURE.width, height: ROOM_PICTURE.height },
    bounds: { x: -ROOM_PICTURE.left, y: -ROOM_PICTURE.top, width: ROOM_PICTURE.width, height: ROOM_PICTURE.height },
    standing: [
      { name: 'plant', paint: paintPlant, x: 0, feet: 160 },
      { name: 'parcel', paint: paintParcel, x: 158, feet: 112 },
    ],
    glows: [
      { ...inRoom(73, 0), reach: { x: 72, y: 58 } },
      { ...inRoom(129, -8), reach: { x: 40, y: 34 } },
    ],
  },
  kitchen: {
    paint: paintKitchen,
    paintLit: paintKitchenLit,
    hasWayOutBelow: true,
    picture: { x: -KITCHEN_PICTURE.left, y: -KITCHEN_PICTURE.top, width: KITCHEN_PICTURE.width, height: KITCHEN_PICTURE.height },
    bounds: { x: -KITCHEN_PICTURE.left, y: -KITCHEN_PICTURE.top, width: KITCHEN_PICTURE.width, height: KITCHEN_PICTURE.height },
    standing: [
      { name: 'table', paint: paintTable, x: 104, feet: 65 },
      { name: 'wellies', paint: paintWellies, x: 160, feet: 111 },
    ],
    glows: [
      { ...inKitchen(148, -10), reach: { x: 92, y: 74 } },
    ],
  },
  garden: {
    paint: paintGarden,
    paintLit: paintGardenLit,
    hasWayOutBelow: false,
    picture: { x: -GARDEN_PICTURE.left, y: 0, width: GARDEN_PICTURE.width, height: GARDEN_PICTURE.height },
    bounds: { x: 0, y: 0, width: 26 * 16, height: GARDEN_PICTURE.height },
    standing: [
      { name: 'butt', paint: paintButt, x: 144, feet: 113 },
      { name: 'beans', paint: paintBeans, x: 240, feet: 144 },
      { name: 'sign', paint: paintSign, x: 269, feet: 208 },
      { name: 'lamp-left', paint: paintStreetLamp, x: 113, feet: 256 },
      { name: 'lamp-right', paint: paintStreetLamp, x: 321, feet: 256 },
    ],
    glows: [
      { ...inGarden(120, 246), reach: { x: 60, y: 40 } },
      { ...inGarden(328, 246), reach: { x: 60, y: 40 } },
      { ...inGarden(216, 118), reach: { x: 38, y: 24 } },
    ],
  },
}
