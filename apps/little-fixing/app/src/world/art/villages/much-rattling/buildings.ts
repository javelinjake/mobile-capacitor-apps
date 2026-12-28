import type { Front } from '../../kit/buildings'
import type { Brush } from '../../paint'
import { building, buildingLit, buildingShade } from '../../kit/buildings'
import { door } from '../../kit/openings'
import { oval, roundThing, stones } from '../../kit/shapes'
import { PAINTS } from '../../kit/signs'
import { snowAlong, snowOnSpire } from '../../kit/snow'
import { box, CORAL, outlined, picture, PLUM, shade } from '../../paint'
import { CLOCK, FRONTS, TEA_ROOM, TOWER } from './layout'

/** The two buildings on the lane, tucked in under the arches. */

/** Primrose, with tape on every window. The door is 46 along. */
const TEA: Front = {
  width: TEA_ROOM.width,
  height: TEA_ROOM.height,
  wall: 'cream',
  finish: 'painted',
  foot: 'stone',
  roof: { colour: 'red', deep: 34, lean: 9 },
  windows: [14, 56, 98].map(x => ({ x, y: 8, width: 16, height: 14, curtains: PAINTS.teal })),
  shopWindows: [{ x: 6, y: 31, width: 36, height: 25, frame: '#B23F3A', goods: domes }],
  doors: [{ x: 46, colour: CORAL, isGlazed: true }],
  chimneys: [20, 104],
  more: (brush, x, y) => {
    window(brush, x + 72, y + 32)
    // The bar the sign hangs from, which is the only straight thing on it.
    box(brush, PLUM, x + 94, y + 26, 30, 3)
    box(brush, '#6F8FCB', x + 95, y + 26, 28, 1)
    box(brush, PLUM, x + 94, y + 22, 3, 11)
  },
}

/** Cakes with a glass hat on each, along the bottom of the window. */
function domes(brush: Brush, x: number, floor: number, width: number) {
  box(brush, '#A2683A', x, floor - 3, width, 3)
  for (let dome = 0; dome * 14 + 12 < width + 4; dome++) {
    const left = x + 2 + dome * 14
    box(brush, dome === 1 ? '#8A5A3C' : '#C98B56', left + 2, floor - 7, 7, 4)
    oval(brush, 'rgba(255, 255, 255, 0.5)', left, floor - 12, 11, 12)
    box(brush, '#FFFFFF', left + 5, floor - 13, 1, 2)
  }
}

/** A window with a cross of tape on it, and geraniums tied in with bows. Those are a sprite. */
function window(brush: Brush, x: number, y: number) {
  outlined(brush, '#FFF3DC', x - 2, y - 2, 20, 20)
  box(brush, '#6FA9C9', x, y, 16, 15)
  box(brush, '#A9D6E8', x, y, 8, 5)
  for (let step = 0; step < 15; step++) {
    box(brush, '#F6E7C8', x + step, y + step, 2, 1)
    box(brush, '#F6E7C8', x + 14 - step, y + step, 2, 1)
  }
}

export function teaRoom(brush: Brush) {
  building(brush, TEA_ROOM.x, FRONTS, TEA)
}

const STONE = { gap: '#B3A89C', faces: ['#D9CFC0', '#D9CFC0', '#E2D8CA', '#CFC4B4'], light: '#EFE7DB' }

/** What the tower lies across the slabs, which stays put. */
export const towerShade = (brush: Brush) => buildingShade(brush, TOWER.x, FRONTS, TOWER.width)

/** From the point of the roof to the weathervane. */
const VANE = 24
/** On its own, 92 wide, because the trains go behind it and everything else goes in front. */
export function paintTower() {
  const tall = TOWER.height + TOWER.roof + VANE
  return picture(TOWER.width + 12, tall, (brush) => {
    brush.translate(6 - TOWER.x, tall - FRONTS)
    tower(brush)
  })
}

/** Three floors of stone with a clock on the front and slats at the top, where the bell is. As tall as the trains. */
function tower(brush: Brush) {
  const { x, width, height, roof } = TOWER
  const top = FRONTS - height
  box(brush, PLUM, x, top, width, height)
  stones(brush, x + 1, top, width - 2, height - 1, { width: 14, height: 7 }, STONE, 431)
  // Bigger stones up both corners, longer and shorter in turn.
  for (let row = 0; row * 10 < height; row++) {
    const long = row % 2 === 0 ? 11 : 7
    outlined(brush, '#EFE7DB', x, top + row * 10, long, 10)
    outlined(brush, '#CFC4B4', x + width - long, top + row * 10, long, 10)
  }
  for (const band of [top + 50, FRONTS - 40]) {
    outlined(brush, '#EFE7DB', x - 2, band, width + 4, 5)
    shade(brush, x + 1, band + 5, width - 2, 2)
    snowAlong(brush, x - 1, band + 1, width + 2, 1)
  }
  slats(brush, x + 26, top + 8)
  pointedRoof(brush, x, top, width, roof)
  face(brush)
  // The way in, with a date over it that is nearly right.
  roundThing(brush, '#EFE7DB', x + 27, FRONTS - 36, 26, 20)
  outlined(brush, '#EFE7DB', x + 27, FRONTS - 28, 26, 28)
  door(brush, x + 30, FRONTS - 28, { colour: PAINTS.navy, trim: '#C6BAAD' })
  for (const slit of [x + 9, x + width - 16]) {
    outlined(brush, '#8C8070', slit, FRONTS - 30, 7, 15)
    box(brush, '#33456E', slit + 2, FRONTS - 28, 3, 11)
    box(brush, '#6FA9C9', slit + 2, FRONTS - 28, 1, 11)
  }
  box(brush, '#5F7A86', x + 1, FRONTS - 6, width - 2, 5)
  shade(brush, x + width - 10, top, 9, height, 0.14)
}

/** Where the noise comes out. */
function slats(brush: Brush, x: number, y: number) {
  roundThing(brush, '#8C8070', x, y, 28, 24)
  outlined(brush, '#8C8070', x, y + 11, 28, 28)
  oval(brush, '#2F2848', x + 3, y + 3, 22, 20)
  box(brush, '#2F2848', x + 3, y + 12, 22, 24)
  for (let slat = 0; slat < 6; slat++) {
    const inset = slat === 0 ? 4 : 0
    box(brush, '#6E6286', x + 3 + inset, y + 6 + slat * 5, 22 - inset * 2, 3)
    box(brush, '#A9A0B0', x + 3 + inset, y + 6 + slat * 5, 22 - inset * 2, 1)
  }
}

/** Lead, going up to a point, with a brass train on top that goes round with the wind. */
function pointedRoof(brush: Brush, x: number, y: number, width: number, tall: number) {
  for (let row = 0; row < tall; row++) {
    const half = Math.round((width / 2 + 5) * ((row + 3) / (tall + 3)) ** 1.15)
    const top = y - tall + row
    const middle = x + width / 2
    box(brush, PLUM, middle - half - 1, top, half * 2 + 2, 1)
    box(brush, '#7C93A8', middle - half, top, half * 2, 1)
    box(brush, '#9DB3C4', middle - half, top, Math.max(1, Math.round(half * 0.6)), 1)
    box(brush, '#5F7A86', middle + Math.round(half * 0.45), top, Math.round(half * 0.55), 1)
    if (row % 9 === 8)
      box(brush, 'rgba(32, 18, 58, 0.24)', middle - half, top, half * 2, 1)
  }
  box(brush, PLUM, x - 6, y, width + 12, 3)
  box(brush, '#EFE7DB', x - 5, y, width + 10, 1)
  const middle = x + width / 2
  snowOnSpire(brush, middle, y - tall, tall, row => Math.round((width / 2 + 5) * ((row + 3) / (tall + 3)) ** 1.15))
  box(brush, PLUM, middle - 1, y - tall - 14, 2, 15)
  // The weathervane: an engine, a funnel, and a puff.
  outlined(brush, '#E9B13F', middle - 9, y - tall - 19, 15, 7)
  outlined(brush, '#E9B13F', middle + 2, y - tall - 23, 4, 6)
  box(brush, '#FFE08A', middle - 8, y - tall - 18, 12, 1)
  for (const wheel of [middle - 7, middle + 1])
    outlined(brush, '#C1902E', wheel, y - tall - 14, 4, 4)
}

/** The face, with no hands on it. Those are sprites, so that it is always right. */
function face(brush: Brush) {
  const { x, y, size } = CLOCK
  roundThing(brush, '#33456E', x - 3, y - 3, size + 6, size + 6)
  roundThing(brush, '#E9B13F', x - 1, y - 1, size + 2, size + 2)
  oval(brush, '#FFF8EA', x + 1, y + 1, size - 2, size - 2)
  oval(brush, '#FFFFFF', x + 5, y + 4, size - 16, size - 18)
  for (let hour = 0; hour < 12; hour++) {
    const angle = hour * Math.PI / 6
    const [markX, markY] = [x + size / 2 + Math.sin(angle) * 13, y + size / 2 - Math.cos(angle) * 13]
    const big = hour % 3 === 0 ? 3 : 2
    box(brush, hour % 3 === 0 ? PLUM : '#6F677B', Math.round(markX - big / 2), Math.round(markY - big / 2), big, big)
  }
}

/** After dark: the tea room, the clock, and a candle by the bell. */
export function buildingsLit(brush: Brush) {
  buildingLit(brush, TEA_ROOM.x, FRONTS, TEA)
  const { x, y, size } = CLOCK
  oval(brush, '#FFF3C4', x + 1, y + 1, size - 2, size - 2)
  for (let hour = 0; hour < 12; hour++) {
    const angle = hour * Math.PI / 6
    box(brush, '#8A661A', Math.round(x + size / 2 + Math.sin(angle) * 13 - 1), Math.round(y + size / 2 - Math.cos(angle) * 13 - 1), 2, 2)
  }
  for (const slit of [TOWER.x + 9, TOWER.x + TOWER.width - 16])
    box(brush, '#FFD98A', slit + 2, FRONTS - 28, 3, 11)
  box(brush, '#FFD98A', TEA_ROOM.x + 72, FRONTS - TEA_ROOM.height + 32, 16, 15)
  box(brush, '#FFF3C4', TEA_ROOM.x + 72, FRONTS - TEA_ROOM.height + 32, 8, 5)
}
