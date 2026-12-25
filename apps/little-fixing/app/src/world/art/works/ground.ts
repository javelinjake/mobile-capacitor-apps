import type { Brush } from '../paint'
import { concrete, FLOORS, LINE_PAINT } from '../kit/floors'
import { wordsWide, write } from '../kit/letters'
import { FEET, PAPERS } from '../kit/papers'
import { roomShell, wear } from '../kit/rooms'
import { oval, within } from '../kit/shapes'
import { box, picture, scatter, shade } from '../paint'
import { AISLE, BAYS, CANTEEN, FRAME, GEAR, PATTERN, SHAPE, WORKS_PICTURE } from './shape'
import { paintTables, paintWalls } from './walls'

/** The floor of Unit 4, and everything on it that never moves. */

const WIDE = SHAPE.across * 16
const DEEP = SHAPE.down * 16
const GRIME = '#A2979F'
/** Warmer than the kit's: it is violet enough in the dark, and has to look like a good place to work once it is lit. */
const FLOOR = concrete('#CFC6C4', '#C6BCBC', '#AFA4A9')

export function paintWorks() {
  const { left, top, width, height } = WORKS_PICTURE
  return picture(width, height, (brush) => {
    roomShell(brush, SHAPE, { wall: PAPERS.tin, foot: FEET.steel, floor: FLOOR, frame: FRAME })
    brush.translate(left, top)
    within(brush, 0, 0, WIDE, DEEP, () => floors(brush))
    paintWalls(brush)
    paintTables(brush)
  })
}

function floors(brush: Brush) {
  wear(brush, 0, 0, WIDE, DEEP, GRIME, 3)
  for (const { x, wide } of BAYS)
    bayFloor(brush, x, wide)
  drawingOffice(brush)
  hall(brush)
  packing(brush)
  wagonway(brush)
  canteen(brush)
  shade(brush, 0, 0, WIDE, 5, 0.2)
}

/** Paint on a floor that has been walked on: bits of it have gone. */
function painted(brush: Brush, x: number, y: number, wide: number, tall: number, salt: number, colour = LINE_PAINT) {
  const isAcross = wide > tall
  for (let along = 0; along < (isAcross ? wide : tall); along += 2) {
    if (scatter(along, salt, 601) < 0.1)
      continue
    if (isAcross)
      box(brush, colour, x + along, y, 2, tall)
    else
      box(brush, colour, x, y + along, wide, 2)
  }
}

/** Letters stencilled on a floor, twice the size of a sign. */
function stencil(brush: Brush, words: string, x: number, y: number, colour = LINE_PAINT) {
  const wide = wordsWide(words)
  const letters = picture(wide, 5, letterBrush => write(letterBrush, words, 0, 0, colour))
  brush.drawImage(letters, x - wide, y, wide * 2, 10)
  // The gaps a stencil leaves, and the wear.
  for (let speck = 0; speck < wide / 3; speck++)
    box(brush, '#CAC1C0', x - wide + Math.floor(scatter(speck, wide, 602) * wide * 2), y + Math.floor(scatter(speck, wide, 603) * 10), 2, 1)
}

/** Paler, because the machines stood on it for years. */
function bayFloor(brush: Brush, x: number, wide: number) {
  concrete('#DAD2CC', '#D2C9C4', '#BAAFAF')(brush, x, 0, wide, 176)
  wear(brush, x, 0, wide, 176, '#B9AEAE', x)
  painted(brush, x + 1, 6, 3, 166, x)
  painted(brush, x + wide - 4, 6, 3, 166, x + 1)
  painted(brush, x + 1, 171, wide - 2, 3, x + 2)
}

function drawingOffice(brush: Brush) {
  FLOORS.darkBoards(brush, 0, 0, PATTERN.wide + 16, PATTERN.tall)
  wear(brush, 0, 0, PATTERN.wide, PATTERN.tall, '#7A4D34', 9)
  // Boards worn pale from the door to the drawers.
  for (const [x, y, wide, tall] of [[86, 74, 54, 36], [58, 22, 60, 40]] as const)
    oval(brush, 'rgba(255, 224, 178, 0.10)', x, y, wide, tall)
}

/** Round the old gear the floor is laid in a ring, with a tooth for each hour. */
function hall(brush: Brush) {
  const middle = { x: GEAR.x, y: GEAR.feet - 22 }
  ring(brush, '#A2969F', middle, 78, 60)
  ring(brush, '#DDD4CC', middle, 74, 57)
  ring(brush, '#B3A7AC', middle, 60, 46)
  ring(brush, '#CFC6C4', middle, 57, 44)
  for (let tooth = 0; tooth < 24; tooth++) {
    const turn = tooth / 12 * Math.PI
    box(brush, '#A2969F', Math.round(middle.x + Math.cos(turn) * 67) - 2, Math.round(middle.y + Math.sin(turn) * 52) - 1, 4, 3)
  }
  // The way everybody walked: in at the street, round the gear, and up.
  for (let foot = 0; foot < 34; foot++)
    box(brush, 'rgba(255, 253, 244, 0.13)', 98 + Math.floor(scatter(foot, 1, 604) * 26), 352 + Math.floor(scatter(foot, 2, 604) * 30), 5, 1)
}

function ring(brush: Brush, colour: string, { x, y }: { x: number, y: number }, across: number, down: number) {
  oval(brush, colour, x - across, y - down, across * 2, down * 2)
}

/** Rails let into the floor: the trucks came in from the station and went out at the far end. */
function wagonway(brush: Brush) {
  const { y } = AISLE
  shade(brush, 0, y + 17, WIDE, 18, 0.06)
  for (let tie = 6; tie < WIDE; tie += 18)
    shade(brush, tie, y + 15, 7, 22, 0.1)
  for (const rail of [y + 18, y + 30]) {
    box(brush, '#6B6A92', 0, rail, WIDE, 4)
    box(brush, '#D6DAE8', 0, rail + 1, WIDE, 1)
    box(brush, '#9A9FBE', 0, rail + 2, WIDE, 1)
  }
}

function packing(brush: Brush) {
  painted(brush, 500, 291, 188, 3, 41)
  painted(brush, 500, 366, 256, 3, 42)
  stencil(brush, 'Keep clear', 590, 304)
  oil(brush, 652, 336)
  oil(brush, 214, 330)
}

function oil(brush: Brush, x: number, y: number) {
  oval(brush, 'rgba(42, 31, 61, 0.13)', x, y, 30, 11)
  oval(brush, 'rgba(42, 31, 61, 0.13)', x + 8, y + 2, 13, 5)
  oval(brush, 'rgba(42, 31, 61, 0.13)', x + 27, y + 8, 8, 4)
}

function canteen(brush: Brush) {
  const { x, wide, floor } = CANTEEN
  FLOORS.greenLino(brush, x, floor, wide, DEEP - floor)
  wear(brush, x, floor, wide, DEEP - floor, '#93B09A', 5)
  // A brass strip where the lino starts.
  box(brush, '#8A661A', x - 2, floor - 40, 2, DEEP - floor + 40)
  box(brush, '#E9B13F', x - 3, floor - 40, 1, DEEP - floor + 40)
}
