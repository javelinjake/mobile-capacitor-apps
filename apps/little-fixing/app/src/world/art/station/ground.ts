import type { Brush } from '../paint'
import { softEdge } from '../kit/edges'
import { fence, fenceDown } from '../kit/fences'
import { grass, gravel, longGrass } from '../kit/ground'
import { paintBarrel } from '../kit/harbour-things'
import { paintDrum } from '../kit/machines'
import { flowerBed, flowers, paintBush, paintHedge, paintHedgeDown, paintPine, tree } from '../kit/nature'
import { ballast, brickYard, cobbles, kerb, pavement, platformEdge, railway, roadEdges, tramAlong } from '../kit/roads'
import { stones } from '../kit/shapes'
import { box, outlined, picture, PLUM, shade } from '../paint'
import { building } from './building'
import { buffers, hello, oldRails, sideSteps } from './lineside'
import { signalBoxFloor } from './things'
import { worksWall } from './works-front'

/** The old station: 44 by 24 tiles, with 8 more painted at each side, 5 above for the glass roof and 6 below, where the words go. Everything is painted from the map's first tile. */
export const STATION_PICTURE = { left: 128, top: 80, width: 960, height: 560 }
const { left: LEFT, top: TOP, width: WIDE } = STATION_PICTURE
const END = WIDE - LEFT

/** Where things are, for the picture and for whatever stands or shines on it. */
export const PLATFORM = { left: 112, right: 496, back: 112, edge: 176 }
/** The top of the railway, and where a train's wheels stand on it. */
const RAILS = 226
export const WHEELS = 245
/** The road the tram comes in on: its kerbs, the top of its rails, and where they stop. */
export const TRAM_ROAD = { top: 280, bottom: 320, rails: 292, end: 78 }

export function paintStation() {
  return picture(WIDE, STATION_PICTURE.height, (brush) => {
    brush.translate(LEFT, TOP)
    grass(brush, -LEFT, -TOP, WIDE, STATION_PICTURE.height)
    behind(brush)
    platform(brush)
    yard(brush)
    line(brush)
    forecourt(brush)
    farSide(brush)
    building(brush)
  })
}

const put = (brush: Brush, sprite: HTMLCanvasElement, x: number, feet: number) => brush.drawImage(sprite, x, feet - sprite.height)

/** What you see over the fence, and to the left of the ticket hall. */
function behind(brush: Brush) {
  for (const [x, y] of [[-116, -58], [-66, -20], [-108, 40], [-58, 66], [-112, 118], [-30, 128], [-78, 176], [2, -52], [58, -34], [440, -66], [496, -46], [466, -26]] as const)
    tree(brush, x, y, x > 400 ? 'lime' : 'green')
  put(brush, paintPine(), 26, 62)
  put(brush, paintPine('green'), -22, 48)
  fence(brush, 'picket', 440, 68, 95)
  // The way up from the forecourt, with a hedge at the top and a fence down the side.
  pavement(brush, 48, 104, 64, 152)
  put(brush, paintHedge(82), 24, 104)
  put(brush, paintBush('pink'), 14, 128)
  put(brush, paintBush('white'), 12, 222)
  flowerBed(brush, 6, 152, 34, 'mixed')
  flowerBed(brush, 6, 172, 34, 'warm')
  flowers(brush, -100, 90, 100, 150)
}

function platform(brush: Brush) {
  const { left, right, back, edge } = PLATFORM
  pavement(brush, left, back, right - left, edge - back)
  pavement(brush, 432, 66, right - 432, 48)
  shade(brush, 440, 68, 56, 3)
  sideSteps(brush, left - 12, back, edge - back, 'right')
  sideSteps(brush, right, back - 32, edge - back + 32, 'left')
}

/** Bricks in twos, and the rails that ran out of the big door. */
function yard(brush: Brush) {
  brickYard(brush, 508, 64, END - 508, 112)
  softEdge(brush, 'grass', 'below', 508, 64, 30)
  worksWall(brush)
  oldRails(brush, 610, 80, END)
  for (const [x, feet] of [[688, 98], [690, 116]] as const)
    put(brush, paintDrum({ tone: x > 688 ? 'coral' : 'blue' }), x, feet)
  put(brush, paintBarrel('water'), 687, 136)
}

/** The platform's face, the stones, and one line that stops here. */
function line(brush: Brush) {
  const { left, right, edge } = PLATFORM
  ballast(brush, left, edge + 4, END - left, 74)
  platformEdge(brush, left, edge, right - left)
  stones(brush, left, edge + 5, right - left, 22, { width: 14, height: 7 }, { gap: '#6F677B', faces: ['#8E8598', '#8E8598', '#867D91', '#978EA1'] }, 301)
  box(brush, '#6F677B', left, edge + 4, right - left, 2)
  shade(brush, left, edge + 27, right - left, 5, 0.3)
  box(brush, PLUM, right - 1, edge + 4, 1, 23)
  // Sleepers laid along the edge of the yard, where there is no platform.
  for (let sleeper = right + 2; sleeper < END; sleeper += 40)
    outlined(brush, '#6E4F3C', sleeper, edge - 2, 39, 7)
  railway(brush, left + 24, RAILS, END - left - 24)
  // A bit of siding, for something under a sheet.
  railway(brush, 552, 183, END - 552)
  softEdge(brush, 'grass', 'above', left, 254, END - left)
  softEdge(brush, 'grass', 'right', left - 1, edge + 30, 48)
  buffers(brush, left, 250)
}

/** The end of the tram line, with flowers behind it, and slabs all round. The tram stands on the last of its rails. */
function forecourt(brush: Brush) {
  const { top, bottom, end } = TRAM_ROAD
  pavement(brush, end, 256, 192 - end, 98)
  pavement(brush, -LEFT, bottom, end + LEFT, 34)
  grass(brush, -LEFT, 236, end + LEFT, top - 240)
  softEdge(brush, 'grass', 'above', 48, 236, end - 48)
  kerb(brush, -LEFT, top - 4, end + LEFT)
  cobbles(brush, -LEFT, top, end + LEFT, bottom - top)
  roadEdges(brush, -LEFT, top, end + LEFT, bottom - top)
  tramAlong(brush, -LEFT, TRAM_ROAD.rails, end + LEFT - 8)
  box(brush, '#EFE7DB', -LEFT, bottom, end + LEFT, 1)
  box(brush, '#EFE7DB', end, top - 4, 1, bottom - top + 4)
  // What stops it, if Len doesn't.
  shade(brush, end - 9, bottom - 14, 12, 4)
  outlined(brush, '#B23F3A', end - 10, TRAM_ROAD.rails - 6, 8, 24)
  for (const stripe of [0, 8, 16])
    box(brush, '#FFF3DC', end - 9, TRAM_ROAD.rails - 5 + stripe, 6, 4)
  fenceDown(brush, 'picket', 43, 104, 148)
  fence(brush, 'picket', -LEFT, 262, LEFT + 48)
  flowerBed(brush, 50, 258, 24, 'warm')
  put(brush, paintBush('yellow'), 50, 258)
  grass(brush, -LEFT, 354, LEFT + 140, 126)
  softEdge(brush, 'grass', 'above', -LEFT, 354, LEFT + 140)
  pavement(brush, 140, 354, 52, 126)
}

/** Over the line: Arthur's stones, the path to the signal box, and the grass by the footbridge. */
function farSide(brush: Brush) {
  gravel(brush, 192, 322, 368, 28)
  gravel(brush, 510, 288, 36, 40)
  softEdge(brush, 'grass', 'below', 192, 320, 318)
  softEdge(brush, 'grass', 'below', 546, 320, 14)
  softEdge(brush, 'grass', 'above', 192, 351, 368)
  softEdge(brush, 'grass', 'left', 561, 320, 32)
  longGrass(brush, 192, 262, 176, 20)
  softEdge(brush, 'longGrass', 'below', 192, 282, 176)
  fence(brush, 'rails', 192, 272, 178)
  fence(brush, 'rails', 446, 272, 62)
  fence(brush, 'rails', 550, 272, END - 550)
  signalBoxFloor(brush, 367, 298)
  hello(brush, 246, 290)
  put(brush, paintBush('blue'), 338, 314)
  for (const [x, feet] of [[660, 316], [684, 330], [672, 352], [726, 330]] as const)
    put(brush, paintPine(feet % 4 === 0 ? 'green' : 'blue'), x, feet)
  flowers(brush, 566, 292, 90, 54)
  // The hedge along the bottom, with a gap for the way out.
  put(brush, paintHedge(274), -LEFT, 380)
  put(brush, paintHedge(34 * 16 + 2), 194, 380)
  for (const x of [144, 190]) {
    put(brush, paintHedgeDown(100), x - (x > 150 ? -4 : 18), 480)
    outlined(brush, '#D9AA7C', x - 5, 350, 13, 31)
    box(brush, '#E9C39A', x - 4, 351, 3, 29)
    outlined(brush, '#D9CFC0', x - 7, 346, 17, 7)
  }
}
