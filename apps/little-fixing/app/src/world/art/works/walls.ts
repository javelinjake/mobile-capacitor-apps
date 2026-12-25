import type { Brush } from '../paint'
import { LINE_PAINT } from '../kit/floors'
import { stripLight } from '../kit/lamps'
import { wordsWide, write } from '../kit/letters'
import { paintPrinterTable, pipes } from '../kit/machines'
import { FEET, PAPERS } from '../kit/papers'
import { backWall, innerWall } from '../kit/rooms'
import { oval } from '../kit/shapes'
import { ironSign } from '../kit/signs'
import { chalkboard, noticeboard } from '../kit/wall-things'
import { mat, sideWay, wayOut } from '../kit/ways'
import { box, CREAM, outlined, picture, PLUM, shade } from '../paint'
import { cupShelf, timeClock } from './odds'
import { BAYS, CANTEEN, CANTEEN_END, COLUMNS, FRAME, FRAME_LIGHT, INNER, PASSAGE, PATTERN, SHAPE, tableWide, TOP, WINDOW, WINDOWS } from './shape'
import { tallWindow } from './windows'

/** The walls inside Unit 4, and what is fixed to them. */

export function paintWalls(brush: Brush) {
  drawingOffice(brush)
  passage(brush)
  for (const [index, bay] of BAYS.entries())
    bayWall(brush, bay, index + 1)
  for (const x of WINDOWS)
    tallWindow(brush, x, WINDOW.y)
  innerWalls(brush)
  // The last column stands against the wall at the end.
  for (const { x } of COLUMNS.slice(0, -1))
    rail(brush, x)
  waysOut(brush)
}

function drawingOffice(brush: Brush) {
  backWall(brush, 0, TOP, PATTERN.wide, SHAPE.tall, { wall: PAPERS.sage, foot: FEET.honeyPanels, rail: '#8A5A3C' })
  // Paler squares, where drawings used to be.
  for (const [x, y, wide, tall] of [[10, -62, 22, 16], [38, -60, 16, 20], [112, -64, 18, 14], [134, -60, 18, 18]] as const)
    box(brush, '#EAF2E6', x, y, wide, tall)
  cutTop(brush, PATTERN.wide, TOP - 4, 14, INNER.y - TOP + 8)
  shade(brush, PATTERN.wide + 14, 0, 3, INNER.y, 0.16)
}

/** The top of a wall seen from above, with a light edge. */
function cutTop(brush: Brush, x: number, y: number, wide: number, tall: number) {
  box(brush, FRAME, x, y, wide, tall)
  box(brush, FRAME_LIGHT, x, y, wide > tall ? wide : 1, wide > tall ? 1 : tall)
}

/** The ladder is a sprite. This is the wall it leans on. */
function passage(brush: Brush) {
  const { x, wide } = PASSAGE
  pipes(brush, x, -14, wide, { tone: 'teal' })
  // Where the rain has been running down the tin.
  for (const [at, long] of [[8, 34], [13, 46], [30, 40], [36, 30], [40, 48]] as const)
    shade(brush, x + at, TOP + 26, 2, long, 0.14)
}

function bayWall(brush: Brush, { x, wide, windows }: typeof BAYS[number], number: number) {
  stripLight(brush, x + 8, TOP, wide - 16)
  // Its number between the first two windows, as big as it can be.
  const middle = Math.round((windows[0] + WINDOW.wide + windows[1]) / 2)
  bigNumber(brush, String(number), middle, TOP + 20)
  pipes(brush, x, -30, wide, { tone: number === 2 ? 'teal' : 'brass' })
}

function bigNumber(brush: Brush, digit: string, middle: number, y: number) {
  const wide = wordsWide(digit)
  const ink = picture(wide, 5, digitBrush => write(digitBrush, digit, 0, 0, '#F4E3B8'))
  oval(brush, '#2E6C82', middle - 12, y - 3, 24, 24)
  oval(brush, '#3C869D', middle - 11, y - 2, 22, 22)
  brush.drawImage(ink, middle - Math.ceil(wide * 1.5), y + 2, wide * 3, 15)
}

function innerWalls(brush: Brush) {
  const { y, tall, wide, gap } = INNER
  const looks = { wall: PAPERS.whiteBrick, foot: FEET.navyPanels, tall, frame: FRAME }
  innerWall(brush, 0, y, gap.x, looks)
  innerWall(brush, gap.x + gap.wide, y, wide - gap.x - gap.wide, looks)
  box(brush, FRAME_LIGHT, 0, y, wide, 1)
  timeClock(brush, 66, y + 10)
  canteenWalls(brush)
}

function canteenWalls(brush: Brush) {
  const { x, wide, wall } = CANTEEN
  innerWall(brush, x, wall, wide + 16, { wall: PAPERS.cafeTiles, foot: FEET.tealPanels, tall: 48, frame: FRAME })
  box(brush, FRAME_LIGHT, x, wall, wide + 16, 1)
  noticeboard(brush, x + 5, wall + 10, { wide: 28, tall: 24, salt: 4 })
  chalkboard(brush, x + 86, wall + 9, 'Pie', { wide: 38, tall: 26 })
  cupShelf(brush, x + 150, wall + 17)
  // Up on top of the wall, where you can see it from the gear.
  ironSign(brush, x + 140, wall - 8, 'Canteen', 62)
  const { x: end, gap } = CANTEEN_END
  for (const [from, to] of [[wall + 48, gap.y], [gap.y + gap.tall, SHAPE.down * 16]] as const) {
    cutTop(brush, end, from, 10, to - from)
    shade(brush, end + 10, from, 3, to - from, 0.16)
  }
}

/** A guard rail between two bays, going away from you. Only the end you could walk into has its stripes on. */
function rail(brush: Brush, x: number) {
  const long = 150
  // What is under it: the feet of its posts, and the lower rail, a little to the right because you see it from above.
  shade(brush, x + 8, 6, 9, long, 0.14)
  box(brush, PLUM, x + 9, 6, 3, long)
  box(brush, '#A66F1C', x + 9, 6, 2, long)
  box(brush, PLUM, x + 3, 2, 7, long)
  box(brush, LINE_PAINT, x + 4, 2, 5, long)
  box(brush, '#FFE08A', x + 4, 2, 2, long)
  for (const post of [2, 38, 74, 110]) {
    outlined(brush, '#C98622', x + 2, post, 11, 7)
    box(brush, '#FFE08A', x + 3, post + 1, 6, 2)
  }
  for (let stripe = long - 32; stripe < long - 4; stripe += 9)
    box(brush, PLUM, x + 4, stripe, 5, 4)
}

function waysOut(brush: Brush) {
  sideWay(brush, -10, 192, { side: 'left', tall: 32, floor: '#8F93AE', wood: 'iron' })
  wayOut(brush, 95, 384, { wide: 34, door: 'coral', step: '#B9B0B4' })
  mat(brush, 97, 369, { wide: 30, tone: 'coral' })
}

/** The printers' tables. They are there before the printers, and before you are. */
export function paintTables(brush: Brush) {
  for (const { tables, across } of BAYS) {
    const wide = tableWide(across)
    const table = paintPrinterTable({ wide, tone: 'iron' })
    for (const { x, y } of tables) {
      brush.drawImage(table, x, y)
      // A place marked out for each one, with its number.
      for (let place = 0; place < across; place++) {
        const left = x + Math.round(place * wide / across)
        box(brush, '#8F87BC', left + 5, y + 4, 24, 1)
        box(brush, '#8F87BC', left + 5, y + 10, 24, 1)
        box(brush, CREAM, left + 7, y + 15, 5, 2)
      }
    }
  }
}
