import type { Brush } from '../paint'
import { pegboard } from '../home/pegboard'
import { icon } from '../icons'
import { paintBell, paintCounter, paintTill } from '../kit/counters'
import { FLOORS } from '../kit/floors'
import { paintTable } from '../kit/furniture'
import { hangingLampLit } from '../kit/lamps'
import { writeMiddle } from '../kit/letters'
import { paintPrinterTable } from '../kit/machines'
import { FEET, PAPERS } from '../kit/papers'
import { roomPicture, roomShell, wear } from '../kit/rooms'
import { oval, roundThing } from '../kit/shapes'
import { shelf } from '../kit/shelves'
import { paintBox, paintParcelPacked } from '../kit/small-things'
import { poster } from '../kit/wall-things'
import { mat, wayOut } from '../kit/ways'
import { windowIn, windowInNight } from '../kit/windows'
import { box, CORAL, CREAM, outlined, picture, PLUM, scatter, shade, TEAL, YELLOW } from '../paint'
import { paintLampOnAFlex } from './flex'

/** Your shop, 15 by 11: two rows of printers, a till, a wall of everything you have mended, and a very good echo. */
const SHAPE = { across: 15, down: 11, tall: 58, front: 12 }
export const SHOP_PICTURE = roomPicture(SHAPE)
const { left, top, width, height } = SHOP_PICTURE

const WINDOW = { x: 6, y: -54, wide: 40, tall: 34, view: 'street', curtains: 'coral' } as const
/** Where the bare board goes. The things on it are a sprite, at the same place. */
export const SHOP_PEGS = { x: 147, y: -57 }
/** The two long benches: how far down each starts, how far down it a printer stands, and how wide each bay is. */
export const SHOP_BENCHES = { rows: [20, 86], feet: 12, bay: 40, wide: 160 } as const
/** The top left of the lamp over the till. */
export const SHOP_LAMP = { x: 214, y: -10, drop: 26 }

export function paintShop() {
  return picture(width, height, (brush) => {
    roomShell(brush, SHAPE, { wall: PAPERS.mint, foot: FEET.tealPanels, floor: FLOORS.shopTiles })
    brush.translate(left, top)
    wear(brush, 0, 112, 240, 60, '#DCC9A6', 7)
    windowIn(brush, WINDOW.x, WINDOW.y, WINDOW)
    nearlyEnough(brush, 52, -58)
    pegboard(brush, SHOP_PEGS.x, SHOP_PEGS.y)
    for (const y of SHOP_BENCHES.rows)
      bench(brush, y)
    mat(brush, 111, 163, { tone: 'teal', wide: 34 })
    wayOut(brush, 110, 176, { wide: 36, door: 'yellow' })
  })
}

/** Where the paint ran out: the paper from before, and a wobbly edge. */
function nearlyEnough(brush: Brush, x: number, y: number) {
  const wide = 88
  for (let column = 0; column < wide; column++) {
    const down = 24 + Math.floor(scatter(Math.floor(column / 5), 3, 61) * 13)
    const inset = column < 4 || column > wide - 5 ? 9 : 0
    PAPERS.rose(brush, x + column, y + Math.floor(inset / 2), 1, down - inset)
    box(brush, '#E3F1EC', x + column, y + down - Math.ceil(inset / 2), 1, 2)
  }
}

/** One long bench, taped out for four. The tape is optimistic, on the first day. */
function bench(brush: Brush, y: number) {
  brush.drawImage(paintPrinterTable({ wide: SHOP_BENCHES.wide / 2 + 1 }), 0, y)
  brush.drawImage(paintPrinterTable({ wide: SHOP_BENCHES.wide / 2 }), SHOP_BENCHES.wide / 2, y)
  for (let bay = 0; bay < 4; bay++) {
    const x = bay * SHOP_BENCHES.bay
    for (const corner of [x + 2, x + 23])
      box(brush, CORAL, corner, y + 11, 4, 1)
    box(brush, CORAL, x + 2, y + 8, 1, 4)
    box(brush, CORAL, x + 26, y + 8, 1, 4)
  }
}

const SPOOLS = [['#4B6BE0', '#7F97F2'], ['#2B8C7E', '#48BDAA'], [CORAL, '#F78E7C'], [YELLOW, '#FFE09A']] as const

/** The reel that comes with each printer, and sits beside it. 10 by 10. */
export function paintBenchSpool(which: number) {
  const [colour, light] = SPOOLS[which % SPOOLS.length]!
  return picture(10, 10, (brush) => {
    outlined(brush, colour, 0, 0, 10, 10)
    box(brush, light, 2, 1, 6, 1)
    oval(brush, PLUM, 3, 3, 4, 4)
  })
}

export function paintShopLit() {
  return picture(width, height, (brush) => {
    brush.translate(left, top)
    windowInNight(brush, WINDOW.x, WINDOW.y, WINDOW)
    hangingLampLit(brush, SHOP_LAMP.x, SHOP_LAMP.y, { drop: SHOP_LAMP.drop })
  })
}

export const paintShopLamp = () => paintLampOnAFlex({ tone: 'coral', drop: SHOP_LAMP.drop })

/** What went up over the patch: a poster, a shelf of spools, and what you are called. 88 by 40. */
export function paintCoverUp() {
  return picture(92, 42, (brush) => {
    poster(brush, 3, 2, 'lighthouse')
    outlined(brush, YELLOW, 26, 2, 60, 13)
    box(brush, '#FFE08A', 27, 3, 58, 1)
    writeMiddle(brush, 'Little fixings', 26, 6, 60, PLUM)
    shelf(brush, 25, 18, 64, 'spools', { salt: 1 })
  })
}

/** The counter: a till for Bex, a box for whoever is next, and a bell nobody needs to ring. 64 wide. */
export function paintShopCounter() {
  return paintCounter({
    wide: 64,
    on: [
      { what: paintTill(), x: 5 },
      { what: paintBell(), x: 24, y: 11 },
      { what: paintBox({ wide: 16, tall: 14 }), x: 43, y: 9 },
    ],
  })
}

/** Marta's table, 50 by 38: paper on a roll, string, and the tape gun. She has `isBusy` days. The middle is clear, so you can see her. */
export function paintPackingTable(isBusy: boolean) {
  return picture(52, 40, (brush) => {
    const table = paintTable({ wide: 50, deep: 14 })
    brush.drawImage(table, 1, 40 - table.height)
    outlined(brush, '#C99257', 3, 9, 15, 9)
    box(brush, '#E9C78F', 4, 10, 13, 2)
    roundThing(brush, '#7A4A33', 0, 9, 7, 9)
    box(brush, '#D6995E', 3, 12, 1, 3)
    roundThing(brush, CORAL, 21, 15, 8, 8)
    box(brush, '#F78E7C', 23, 16, 3, 1)
    if (!isBusy)
      return
    brush.drawImage(paintParcelPacked({ string: '#33456E' }), 36, 0)
    brush.drawImage(paintParcelPacked(), 34, 11)
    // The tape gun. They have been through things together.
    outlined(brush, '#33456E', 8, 19, 10, 6)
    roundThing(brush, '#E9D9B4', 4, 17, 8, 8)
  })
}

/** One tin of paint with the brush across the top, 16 by 16. It is the right green. */
export function paintTin() {
  return picture(20, 19, (brush) => {
    shade(brush, 1, 16, 16, 3)
    outlined(brush, '#C9CED8', 1, 4, 14, 14)
    box(brush, '#98A1B3', 2, 15, 12, 2)
    box(brush, '#8FCBB8', 2, 5, 12, 3)
    for (const [drip, long] of [[3, 6], [6, 3], [10, 8]] as const)
      box(brush, '#8FCBB8', drip, 7, 2, long)
    outlined(brush, '#D6995E', 6, 1, 13, 4)
    outlined(brush, '#C9CED8', 4, 1, 4, 4)
    outlined(brush, '#8FCBB8', 0, 0, 5, 6)
  })
}

/** Dev's end of the night: a crate with a lamp and a flask on it, and a book he has nearly finished. 20 by 37. */
export function paintNightCrate() {
  return picture(20, 38, (brush) => {
    shade(brush, 1, 35, 18, 3)
    outlined(brush, '#D6995E', 0, 20, 20, 16)
    for (const slat of [21, 26, 31])
      box(brush, '#E9B479', 1, slat, 18, 1)
    for (const gap of [25, 30])
      box(brush, '#7A4A2B', 1, gap, 18, 1)
    outlined(brush, YELLOW, 0, 4, 12, 9)
    box(brush, '#FFE08A', 2, 5, 3, 6)
    outlined(brush, '#3A3458', 4, 12, 4, 9)
    outlined(brush, TEAL, 12, 8, 6, 13)
    outlined(brush, CREAM, 12, 6, 6, 4)
    box(brush, '#48BDAA', 13, 11, 1, 8)
  })
}

/** The glass of Dev's lamp, for after dark. */
export function paintNightLampLit() {
  return picture(20, 38, (brush) => {
    box(brush, '#FFE9A8', 1, 5, 10, 7)
    box(brush, '#FFFBE8', 3, 6, 6, 5)
  })
}

/** Every box a printer came in, 34 by 50. */
export function paintPrinterBoxes() {
  return picture(38, 52, (brush) => {
    brush.drawImage(paintBox({ wide: 34, tall: 24 }), 0, 24)
    brush.drawImage(paintBox({ wide: 28, tall: 20 }), 2, 6)
    outlined(brush, CREAM, 6, 37, 11, 8)
    for (const [x, y, wide] of [[11, 38, 1], [10, 39, 3], [9, 40, 5], [11, 41, 1], [11, 42, 1]] as const)
      box(brush, CORAL, x, y, wide, 1)
    outlined(brush, '#F0C998', 24, 1, 12, 7)
    writeMiddle(brush, 'Up', 18, 17, 12, '#7A4A33')
  })
}

/** What is for sale once the printers have gone up the road: trays of small things with a price on each, 160 by 40. */
export function paintLittleFixings(parts: readonly string[]) {
  return picture(SHOP_BENCHES.wide, 38, (brush) => {
    for (let tray = 0; tray < 8; tray++) {
      const x = 2 + tray * 20
      const isUp = tray % 2 === 0
      outlined(brush, '#A2683A', x, 16, 18, 20)
      box(brush, '#E9B479', x + 1, 17, 16, 2)
      box(brush, '#FFF3DC', x + 2, 20, 14, 10)
      const part = parts[tray % Math.max(1, parts.length)]
      if (part) {
        const picture = icon(part)
        brush.drawImage(picture, x + 2, isUp ? 6 : 9, 14, 14)
        brush.drawImage(picture, x + 2, 17, 14, 14)
      }
      outlined(brush, YELLOW, x + 3, 30, 12, 6)
      box(brush, PLUM, x + 6, 32, 6, 1)
    }
  })
}
