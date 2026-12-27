import type { Front } from '../../kit/buildings'
import type { Brush } from '../../paint'
import { building, buildingLit, buildingShade } from '../../kit/buildings'
import { write } from '../../kit/letters'
import { line, oval, roundThing, stones } from '../../kit/shapes'
import { PAINTS } from '../../kit/signs'
import { snowAlong } from '../../kit/snow'
import { box, CORAL, CREAM, outlined, PLUM, shade } from '../../paint'
import { FERRY_HOUSE, FRONTS, MILL, WHEEL } from './layout'
import { trough } from './wheel'

/** The two buildings, eleven yards apart, each with a good view of the other. */

const HOUSE: Front = {
  width: FERRY_HOUSE.width,
  height: FERRY_HOUSE.height,
  wall: 'mint',
  finish: 'boards',
  foot: 'stone',
  doors: [{ x: FERRY_HOUSE.door, colour: PAINTS.navy }],
  windows: [{ x: 57, y: 13, width: 16, height: 16, curtains: CORAL }],
  more: timetable,
}

/** FERRY, and then one line for every day of the week, and they all say the same. */
function timetable(brush: Brush, x: number, y: number) {
  outlined(brush, '#33456E', x + 6, y + 15, 19, 21)
  box(brush, CREAM, x + 8, y + 17, 15, 17)
  box(brush, CORAL, x + 8, y + 17, 15, 4)
  for (let row = 0; row < 5; row++)
    box(brush, '#6F677B', x + 10, y + 23 + row * 2, row === 4 ? 6 : 11, 1)
  // A lifebuoy, for eleven yards.
  roundThing(brush, CREAM, x + 8, y + 3, 11, 11)
  for (const [left, top] of [[12, 3], [12, 11], [8, 7], [16, 7]] as const)
    box(brush, CORAL, x + left, y + top, 3, 3)
  oval(brush, '#CFE3DC', x + 11, y + 6, 5, 5)
}

/** It was a boat first. It was turned over to keep the rain out of it, and then somebody put walls under. */
function upturned(brush: Brush, x: number, foot: number) {
  const { width } = FERRY_HOUSE
  const [half, tall] = [width / 2 + 10, 36]
  const middle = x + width / 2
  const reach = (row: number) => Math.round(half * (1 - ((tall - row) / tall) ** 2.6 * 0.42))
  const planks = ['#4F8FCB', '#4783BD', '#5B9BD5']
  for (let row = 0; row < tall; row++) {
    const wide = reach(row)
    const top = foot - tall + row
    box(brush, PLUM, middle - wide - 1, top, wide * 2 + 2, 1)
    box(brush, row % 6 === 5 ? '#33669B' : planks[Math.floor(row / 6) % 3]!, middle - wide, top, wide * 2, 1)
    box(brush, '#7DB2E0', middle - wide, top, 9, row % 6 === 5 ? 0 : 1)
    box(brush, '#33669B', middle + wide - 7, top, 7, 1)
  }
  // The keel along the top, and the rail that used to be where you put your elbows.
  outlined(brush, '#B23F3A', middle - 34, foot - tall - 4, 68, 6)
  box(brush, '#E8604E', middle - 33, foot - tall - 3, 66, 1)
  outlined(brush, '#FFF3DC', middle - half - 2, foot - 5, half * 2 + 4, 6)
  box(brush, '#D8C9AC', middle - half - 1, foot - 2, half * 2 + 2, 2)
  snowAlong(brush, middle - 33, foot - tall - 3, 66, 6)
  snowAlong(brush, middle - half, foot - 4, half * 2, 3)
  // Her name, the wrong way up, because nobody turned that over.
  const name = document.createElement('canvas')
  name.width = 40
  name.height = 9
  const own = name.getContext('2d')
  if (own) {
    write(own, 'Dora', 4, 1, '#FFF3DC')
    brush.save()
    brush.translate(middle + 34, foot - 9)
    brush.rotate(Math.PI)
    brush.drawImage(name, 0, 0)
    brush.restore()
  }
  // A stovepipe, where there was once a mast, only the other way.
  outlined(brush, '#5A5280', middle + 18, foot - tall - 15, 7, 16)
  outlined(brush, '#7D74A8', middle + 15, foot - tall - 17, 13, 4)
  snowAlong(brush, middle + 16, foot - tall - 16, 11, 2)
}

export function ferryHouse(brush: Brush) {
  const { x, height } = FERRY_HOUSE
  building(brush, x, FRONTS, HOUSE)
  shade(brush, x + 1, FRONTS - height, FERRY_HOUSE.width - 2, 3, 0.24)
  upturned(brush, x, FRONTS - height + 2)
}

/** How far up the stone goes. */
const GROUND_FLOOR = 40
const WORKS: Front = {
  width: MILL.width,
  height: MILL.height,
  wall: 'cream',
  finish: 'boards',
  roof: { colour: 'red', deep: 40, lean: 16 },
  bands: [30],
  windows: [
    ...[36, 104].map(x => ({ x, y: 9, width: 14, height: 14 })),
    ...[36, 104].map(x => ({ x, y: 40, width: 16, height: 16, curtains: PAINTS.teal })),
  ],
  more: groundFloor,
}

const STONE = { gap: '#978DA0', faces: ['#B9AFBC', '#B9AFBC', '#C4BBC7', '#A9A0B0'], light: '#D3CBD5' }

/** Stone, up to where the water used to come. A door you could get a cart through, and a hoist over it that is worked by the wheel. */
function groundFloor(brush: Brush, x: number, y: number) {
  const { width, height, door } = MILL
  const top = y + height - GROUND_FLOOR
  box(brush, PLUM, x, top - 1, width, GROUND_FLOOR + 1)
  stones(brush, x + 1, top, width - 2, GROUND_FLOOR - 1, { width: 13, height: 7 }, STONE, 493)
  box(brush, 'rgba(255, 253, 244, 0.6)', x + door - 4, top + 30, 28, 9)
  // The door, in two halves like a stable's.
  outlined(brush, '#FFF3DC', x + door - 3, y + height - 32, 26, 32)
  outlined(brush, '#2B8C7E', x + door - 1, y + height - 30, 22, 30)
  for (const board of [5, 10, 15])
    box(brush, '#1E6B62', x + door + board, y + height - 29, 1, 28)
  box(brush, PLUM, x + door, y + height - 17, 20, 2)
  box(brush, '#48BDAA', x + door, y + height - 29, 20, 1)
  box(brush, '#E9B13F', x + door + 16, y + height - 12, 2, 3)
  // A lamp for the winter, and a window to look across from.
  outlined(brush, CREAM, x + 98, y + height - 33, 24, 22)
  box(brush, '#6FA9C9', x + 100, y + height - 31, 20, 18)
  box(brush, '#A9D6E8', x + 100, y + height - 31, 9, 7)
  box(brush, CREAM, x + 109, y + height - 31, 2, 18)
  box(brush, '#A2683A', x + 101, y + height - 19, 8, 6)
  // The slate by the door says who is in.
  outlined(brush, '#A2683A', x + door + 24, y + height - 24, 12, 13)
  box(brush, '#3B4A48', x + door + 26, y + height - 22, 8, 9)
  for (const row of [20, 17, 14])
    box(brush, CREAM, x + door + 27, y + height - row, row === 14 ? 3 : 6, 1)
  // The hole that the axle goes in at.
  roundThing(brush, '#5A5280', WHEEL.x - 5, WHEEL.y - 5, 12, 12)
  hoist(brush, x + door + 10, y + 30)
  shade(brush, x + width - 12, y + 2, 11, height - 4, 0.12)
}

/** A little house sticking out of the front, for pulling sacks up into. */
function hoist(brush: Brush, middle: number, floor: number) {
  outlined(brush, '#F6E7C8', middle - 13, floor - 24, 26, 26)
  outlined(brush, '#7A4A33', middle - 8, floor - 18, 16, 19)
  box(brush, '#5B3426', middle - 1, floor - 17, 1, 17)
  box(brush, '#9C6242', middle - 7, floor - 17, 14, 1)
  for (let row = 0; row < 9; row++) {
    box(brush, PLUM, middle - 5 - row * 1.4, floor - 34 + row, 10 + row * 2.8, 1)
    if (row > 0)
      box(brush, '#C4603C', middle - 4 - row * 1.4, floor - 34 + row, 8 + row * 2.8, 1)
  }
  line(brush, PLUM, middle, floor + 2, middle, floor + 16)
  outlined(brush, '#98A1B3', middle - 2, floor + 15, 5, 4)
  snowAlong(brush, middle - 13, floor - 25, 26, 2)
}

export function mill(brush: Brush) {
  buildingShade(brush, MILL.x, FRONTS, MILL.width)
  building(brush, MILL.x, FRONTS, WORKS)
  trough(brush, WHEEL.x - 58, WHEEL.y - 46)
}

/** After dark: a lamp in every window that looks across the water, and one on the landing side. */
export function buildingsLit(brush: Brush) {
  buildingLit(brush, FERRY_HOUSE.x, FRONTS, HOUSE)
  buildingLit(brush, MILL.x, FRONTS, WORKS)
  box(brush, '#FFD98A', MILL.x + 100, FRONTS - 31, 20, 18)
  box(brush, '#FFF3C4', MILL.x + 100, FRONTS - 31, 9, 7)
  box(brush, CREAM, MILL.x + 109, FRONTS - 31, 2, 18)
}
