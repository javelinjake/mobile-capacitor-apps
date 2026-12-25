import type { Brush } from '../paint'
import { boards, FLOORS } from '../kit/floors'
import { wallLamp, wallLampLit } from '../kit/lamps'
import { writeMiddle } from '../kit/letters'
import { FEET, PAPERS } from '../kit/papers'
import { backWall, innerWall, innerWallAway, roomPicture, roomShell } from '../kit/rooms'
import { oval, roundThing } from '../kit/shapes'
import { pigeonholes } from '../kit/shelves'
import { clock, framed, poster } from '../kit/wall-things'
import { mat, rug, wayOut } from '../kit/ways'
import { windowIn, windowInNight } from '../kit/windows'
import { box, CORAL, CREAM, outlined, picture, PLUM, shade, TEAL, YELLOW } from '../paint'

/** The flats with their fronts off, 14 by 12: two homes upstairs, the landing, then Dev's and the bicycles. */
const SHAPE = { across: 14, down: 12, tall: 54, front: 12 }
export const FLATS_PICTURE = roomPicture(SHAPE)
const { left, top, width, height } = FLATS_PICTURE

/** Where each wall starts, across and down. */
const PARTY_WALL = 117
const DOWNSTAIRS = 96
const HALL = 118
const STEPS = { x: 144, wide: 32 }
const FACE = 38

const MARTAS_WINDOW = { x: 6, y: -47, wide: 26, tall: 24, view: 'sky', curtains: 'yellow' } as const
const LALLS_WINDOW = { x: 131, y: -50, wide: 42, tall: 34, view: 'street', curtains: 'pink' } as const
const LAMPS = { marta: { x: 57, y: -50 }, hall: { x: 129, y: 105 } }

export function paintFlats() {
  return picture(width, height, (brush) => {
    roomShell(brush, SHAPE, { wall: PAPERS.sky, foot: FEET.white, floor: FLOORS.paleBoards })
    brush.translate(left, top)
    martas(brush)
    lalls(brush)
    landing(brush)
    downstairs(brush)
    devs(brush)
    hall(brush)
    innerWallAway(brush, PARTY_WALL, -54, 118)
    innerWallAway(brush, 113, DOWNSTAIRS, 66)
    box(brush, '#43261F', PARTY_WALL, 62, 6, 2)
    doorstep(brush, 113, 162, 30)
  })
}

/** A board across, for where one floor stops being Dev's. */
function doorstep(brush: Brush, x: number, y: number, long: number) {
  box(brush, '#43261F', x, y - 2, 6, 2)
  box(brush, '#7A4A2B', x, y, 6, long)
  box(brush, '#94663F', x + 1, y, 4, long)
  for (let screw = y + 5; screw < y + long; screw += 10)
    box(brush, '#E9B13F', x + 2, screw, 2, 1)
}

/** Marta and Wren's: a clean end, with tiles, and the other end. */
function martas(brush: Brush) {
  FLOORS.bathTiles(brush, 0, 0, 52, 40)
  shade(brush, 0, 0, 52, 5, 0.2)
  box(brush, '#C09860', 52, 0, 1, 40)
  box(brush, '#C09860', 0, 40, 53, 1)
  windowIn(brush, MARTAS_WINDOW.x, MARTAS_WINDOW.y, MARTAS_WINDOW)
  wallLamp(brush, LAMPS.marta.x, LAMPS.marta.y, { tone: 'coral' })
  poster(brush, 94, -52, 'stars')
  wrensDrawings(brush, 73, -50)
  bunting(brush, 4, -53, 48)
}

/** The digger, from life, three times. In the last one it is feeling better. */
function wrensDrawings(brush: Brush, x: number, y: number) {
  for (const [index, colour] of [YELLOW, YELLOW, CORAL].entries()) {
    const across = x + (index % 2) * 3
    const down = y + index * 9
    outlined(brush, '#FFFDF4', across, down, 15, 10)
    box(brush, colour, across + 3, down + 4, 6, 3)
    box(brush, colour, across + 8, down + 2, 3, 1)
    box(brush, PLUM, across + 3, down + 7, 2, 1)
    box(brush, PLUM, across + 7, down + 7, 2, 1)
  }
}

function bunting(brush: Brush, x: number, y: number, wide: number) {
  const colours = [CORAL, YELLOW, TEAL, '#F093B4']
  for (let flag = 0; flag * 7 < wide; flag++) {
    const sag = Math.round(Math.sin((flag * 7 / wide) * Math.PI) * 3)
    box(brush, '#8A5A3C', x + flag * 7, y + sag, 7, 1)
    for (let row = 0; row < 3; row++)
      box(brush, colours[flag % 4]!, x + flag * 7 + 1 + row, y + 1 + sag + row, 5 - row * 2, 1)
  }
}

/** Mrs Lall's: dark paper with gold on it, and everything where it has always been. */
function lalls(brush: Brush) {
  backWall(brush, PARTY_WALL, -54, 224 - PARTY_WALL, 54, { wall: PAPERS.damson, foot: FEET.brown })
  FLOORS.darkBoards(brush, PARTY_WALL, 0, 224 - PARTY_WALL, 64)
  shade(brush, PARTY_WALL, 0, 224 - PARTY_WALL, 5, 0.2)
  windowIn(brush, LALLS_WINDOW.x, LALLS_WINDOW.y, LALLS_WINDOW)
  openWindow(brush, LALLS_WINDOW.x, LALLS_WINDOW.y + LALLS_WINDOW.tall)
  clock(brush, 178, -51, { hours: 3, minutes: 0, size: 17, rim: 'wine' })
  framed(brush, 199, -52, 'person', { wide: 20, tall: 22, frame: 'brass' })
  rug(brush, 132, 24, 74, 34, { tone: 'wine' })
}

/** Pushed right up, with a cushion on the sill for her elbows. */
function openWindow(brush: Brush, x: number, sill: number) {
  box(brush, '#FFFDF4', x + 8, sill - 24, 26, 3)
  box(brush, PLUM, x + 8, sill - 21, 26, 1)
  outlined(brush, '#D8C9AC', x - 2, sill - 5, 46, 6)
  outlined(brush, '#F093B4', x + 9, sill - 9, 24, 7)
  box(brush, '#FBC9DB', x + 10, sill - 8, 22, 2)
}

/** Everybody's: a runner down the middle, and a mat outside each home, one of them straight. */
function landing(brush: Brush) {
  boards(['#C08E60', '#B7855A'], '#986B45')(brush, 0, 64, 224, 32)
  box(brush, '#7A4A2B', 0, 62, 224, 3)
  box(brush, '#B87A52', 0, 62, 224, 1)
  for (let thread = 72; thread < 92; thread += 3) {
    box(brush, '#FFE1B0', 18, thread, 2, 1)
    box(brush, '#FFE1B0', 218, thread, 2, 1)
  }
  box(brush, '#B23F3A', 20, 71, 198, 20)
  box(brush, CORAL, 20, 73, 198, 16)
  for (let diamond = 28; diamond < 212; diamond += 16) {
    box(brush, '#F7C65A', diamond, 80, 4, 2)
    box(brush, '#F7C65A', diamond + 1, 79, 2, 4)
  }
}

/** The wall under the landing, in two halves, and the steps up between them. */
function downstairs(brush: Brush) {
  innerWall(brush, 0, DOWNSTAIRS, HALL, { tall: FACE, wall: PAPERS.night, foot: FEET.plum })
  innerWall(brush, HALL, DOWNSTAIRS, STEPS.x - HALL, { tall: FACE, wall: PAPERS.mint, foot: FEET.teal })
  innerWall(brush, STEPS.x + STEPS.wide, DOWNSTAIRS, 224 - STEPS.x - STEPS.wide, { tall: FACE, wall: PAPERS.mint, foot: FEET.teal })
  const treads = ['#94663F', '#A2724A', '#AE7C4A', '#BD8A53', '#C99257', '#D6A066']
  treads.forEach((tread, step) => {
    const y = DOWNSTAIRS + step * 7
    box(brush, tread, STEPS.x, y, STEPS.wide, 5)
    box(brush, '#5B3426', STEPS.x, y + 5, STEPS.wide, 2)
    box(brush, step < 1 ? '#B23F3A' : CORAL, STEPS.x + 8, y, 16, 5)
    box(brush, '#7E2B30', STEPS.x + 8, y + 5, 16, 2)
    box(brush, '#E9B13F', STEPS.x + 7, y + 5, 18, 1)
  })
  for (const side of [STEPS.x, STEPS.x + STEPS.wide - 2])
    shade(brush, side, DOWNSTAIRS, 2, 42, 0.3)
}

/** Dev's: it is always the middle of the night in there. */
function devs(brush: Brush) {
  FLOORS.darkBoards(brush, 0, 134, 113, 58)
  shade(brush, 0, 134, 113, 5, 0.24)
  blackout(brush, 6, 103)
  rug(brush, 42, 154, 42, 24, { tone: 'navy', trim: '#8FA3E8' })
  // Every night's journey, scraped into the floor.
  for (const [x, wide] of [[98, 12], [114, 9]] as const) {
    box(brush, '#6E4530', x, 171, wide, 1)
    box(brush, '#6E4530', x + 3, 174, wide, 1)
  }
}

/** Curtains, a blanket over the curtains, and a clothes peg. */
function blackout(brush: Brush, x: number, y: number) {
  outlined(brush, '#7A4A33', x - 2, y, 36, 4)
  outlined(brush, '#263557', x, y + 2, 32, 23)
  for (const fold of [5, 11, 21, 27])
    box(brush, '#1C2742', x + fold, y + 4, 2, 20)
  box(brush, '#4F6FA8', x + 2, y + 4, 1, 18)
  box(brush, '#FFE9A8', x + 16, y + 17, 1, 6)
  outlined(brush, YELLOW, x + 14, y + 11, 5, 5)
}

function hall(brush: Brush) {
  FLOORS.greenLino(brush, 119, 134, 105, 58)
  shade(brush, 119, 134, STEPS.x - 119, 5, 0.2)
  shade(brush, STEPS.x + STEPS.wide, 134, 224 - STEPS.x - STEPS.wide, 5, 0.2)
  pigeonholes(brush, 181, 104, { across: 3, down: 2, tone: 'honey', salt: 9 })
  wallLamp(brush, LAMPS.hall.x, LAMPS.hall.y, { tone: 'yellow' })
  mat(brush, 143, 179, { tone: 'wine', wide: 34 })
  writeMiddle(brush, 'Home', 143, 182, 34, '#FBC9DB')
  wayOut(brush, 142, 192, { wide: 36, door: 'plum' })
}

export function paintFlatsLit() {
  return picture(width, height, (brush) => {
    brush.translate(left, top)
    windowInNight(brush, MARTAS_WINDOW.x, MARTAS_WINDOW.y, MARTAS_WINDOW)
    windowInNight(brush, LALLS_WINDOW.x, LALLS_WINDOW.y, LALLS_WINDOW)
    openWindow(brush, LALLS_WINDOW.x, LALLS_WINDOW.y + LALLS_WINDOW.tall)
    wallLampLit(brush, LAMPS.marta.x, LAMPS.marta.y)
    wallLampLit(brush, LAMPS.hall.x, LAMPS.hall.y)
  })
}

/** The post at the bottom of the banisters, 9 by 26. There is one each side of the steps. */
export function paintNewel() {
  return picture(9, 28, (brush) => {
    shade(brush, 1, 25, 7, 3)
    outlined(brush, '#A2683A', 1, 6, 7, 21)
    box(brush, '#D6995E', 2, 7, 2, 19)
    roundThing(brush, '#D6995E', 0, 0, 9, 9)
    box(brush, '#E9B479', 2, 2, 3, 2)
  })
}

/** A red bucket of sand, heaped, with a small blue spade left in it. 18 by 24. */
export function paintFireBucket() {
  return picture(18, 26, (brush) => {
    shade(brush, 2, 23, 14, 3)
    oval(brush, PLUM, 1, 7, 16, 11)
    oval(brush, '#E9D9A8', 2, 8, 14, 9)
    box(brush, '#FBF0CF', 4, 9, 5, 1)
    outlined(brush, '#4F8FCB', 8, 0, 8, 5)
    box(brush, '#E9D9A8', 10, 2, 4, 1)
    outlined(brush, '#4F8FCB', 10, 4, 4, 7)
    box(brush, '#C9B27A', 9, 10, 6, 1)
    outlined(brush, CORAL, 1, 12, 16, 12)
    box(brush, '#F78E7C', 2, 13, 14, 2)
    box(brush, '#B23F3A', 2, 20, 14, 3)
    box(brush, CREAM, 5, 16, 8, 3)
  })
}
