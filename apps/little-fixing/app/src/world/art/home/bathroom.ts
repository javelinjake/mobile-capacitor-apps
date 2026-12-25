import type { Brush } from '../paint'
import { tones } from '../kit/colours'
import { FLOORS } from '../kit/floors'
import { stripLight, stripLightLit } from '../kit/lamps'
import { FEET, PAPERS } from '../kit/papers'
import { roomPicture, roomShell } from '../kit/rooms'
import { line, oval, roundThing } from '../kit/shapes'
import { mirror } from '../kit/wall-things'
import { paintBasin, paintToilet, paintTowel } from '../kit/wash-things'
import { mat, wayOut } from '../kit/ways'
import { box, CORAL, CREAM, outlined, picture, PLUM, shade, TEAL, YELLOW } from '../paint'

/** Your bathroom, which is mostly bath, and mostly steam. */

const SHAPE = { across: 8, down: 6, tall: 48, front: 12 }
export const BATHROOM_PICTURE = roomPicture(SHAPE)

const WHITE = tones('enamel')
const STEEL = tones('steel')
const WET = '#8CD0DE'

export function paintBathroom() {
  const { left, top, width, height } = BATHROOM_PICTURE
  return picture(width, height, (brush) => {
    roomShell(brush, SHAPE, { wall: PAPERS.tiles, foot: FEET.tealTiles, floor: FLOORS.bathTiles })
    brush.translate(left, top)
    steamedWindow(brush, 34, -42)
    mirror(brush, 78, -38, { shape: 'oval', frame: 'coral' })
    stripLight(brush, 74, -46, 24)
    brush.drawImage(paintTowel({ tone: 'yellow' }), 105, -38)
    slippers(brush, 96, 38)
    bath(brush, 2, 2)
    curtain(brush, 58, -45)
    mat(brush, 20, 43, { tone: 'coral', wide: 30 })
    brush.drawImage(paintBasin(), 78, -6)
    brush.drawImage(paintToilet({ seat: 'honey' }), 106, -7)
    wayOut(brush, 62, 96, { door: 'teal' })
  })
}

/** The light over the mirror, on. */
export function paintBathroomLit() {
  const { left, top, width } = BATHROOM_PICTURE
  return picture(width, top, (brush) => {
    brush.translate(left, top)
    stripLightLit(brush, 74, -46, 24)
  })
}

/** Two, and they are not a pair. */
function slippers(brush: Brush, x: number, y: number) {
  for (const [across, down, colour] of [[0, 0, '#F093B4'], [7, 2, '#7F95CC']] as const) {
    outlined(brush, colour, x + across, y + down, 6, 10)
    box(brush, PLUM, x + across + 2, y + down + 6, 2, 3)
    box(brush, 'rgba(255, 255, 255, 0.4)', x + across + 1, y + down + 1, 4, 1)
  }
}

/** Frosted, and steamed up. Somebody has been drawing on it with a finger. */
function steamedWindow(brush: Brush, x: number, y: number) {
  outlined(brush, tones('cream').main, x, y, 22, 28)
  box(brush, '#CFE9F2', x + 3, y + 3, 16, 19)
  box(brush, '#E6F5F8', x + 3, y + 3, 16, 8)
  box(brush, tones('cream').shade, x + 1, y + 24, 20, 3)
  // A lighthouse. The light has been left off.
  const ink = '#6FA9C9'
  for (const [across, down, wide, tall] of [[9, 5, 4, 1], [8, 6, 1, 3], [13, 6, 1, 3], [7, 9, 8, 1], [8, 10, 1, 5], [13, 10, 1, 5], [7, 15, 1, 5], [14, 15, 1, 5], [9, 12, 4, 1], [8, 16, 6, 1], [4, 20, 14, 1]] as const)
    box(brush, ink, x + across, y + down, wide, tall)
  // Where the drips have run.
  box(brush, '#A5D2E2', x + 5, y + 12, 1, 6)
  box(brush, '#A5D2E2', x + 17, y + 9, 1, 5)
}

/** Along the back wall, with a duck on the end. 66 by 38. */
function bath(brush: Brush, x: number, y: number) {
  shade(brush, x + 1, y + 33, 64, 5)
  outlined(brush, TEAL, x + 1, y + 10, 64, 24)
  box(brush, '#5FD0C2', x + 2, y + 18, 62, 1)
  box(brush, '#137A78', x + 2, y + 31, 62, 2)
  for (const board of [13, 25, 37, 49])
    box(brush, '#137A78', x + board, y + 19, 1, 12)
  outlined(brush, WHITE.main, x, y, 66, 18)
  box(brush, WHITE.light, x + 1, y + 1, 64, 2)
  box(brush, WHITE.shade, x + 1, y + 15, 64, 2)
  outlined(brush, WHITE.shade, x + 4, y + 4, 58, 9)
  box(brush, WET, x + 5, y + 7, 56, 5)
  for (const [across, down, wide] of [[22, 8, 9], [28, 7, 12], [43, 9, 8], [12, 9, 5]] as const)
    box(brush, '#FFFFFF', x + across, y + down, wide, 2)
  // Two taps, hot and hotter.
  for (const [tap, colour] of [[7, CORAL], [17, '#4F8FCB']] as const) {
    outlined(brush, STEEL.main, x + tap, y - 4, 5, 7)
    box(brush, colour, x + tap + 1, y - 3, 3, 1)
  }
  outlined(brush, STEEL.main, x + 11, y - 2, 7, 5)
  outlined(brush, STEEL.main, x + 13, y + 1, 3, 5)
}

/** Pulled back to the window end, on its own rail. */
function curtain(brush: Brush, x: number, y: number) {
  box(brush, PLUM, 4, y, x + 8, 3)
  box(brush, STEEL.main, 4, y + 1, x + 8, 1)
  outlined(brush, CREAM, x, y + 2, 13, 62)
  for (const [fold, colour] of [[1, '#F78E7C'], [2, CORAL], [6, '#F78E7C'], [7, CORAL], [10, '#B23F3A']] as const)
    box(brush, colour, x + fold, y + 3, fold === 10 ? 1 : 2, 60)
  for (const ring of [2, 6, 10])
    box(brush, PLUM, x + ring, y - 1, 1, 3)
}

export type Shower = 'lying' | 'lying-wet-0' | 'lying-wet-1' | 'up-drip-0' | 'up-drip-1' | 'up-drip-2' | 'up-on-0' | 'up-on-1'

/** The rail, the hose and the head: on the taps looking at the ceiling, or up where it should be. 56 by 64, over the taps. */
export function paintShowerOver(look: Shower) {
  return picture(56, 64, (brush) => {
    // The rail it slides up and down on.
    box(brush, PLUM, 8, 4, 4, 38)
    box(brush, STEEL.main, 9, 5, 2, 36)
    box(brush, STEEL.light, 9, 5, 1, 36)
    for (const y of [3, 38])
      outlined(brush, STEEL.main, 7, y, 6, 4)
    if (look.startsWith('up'))
      headUp(brush, look)
    else
      headDown(brush, look)
  })
}

const HOSE = STEEL.dark

function headUp(brush: Brush, look: Shower) {
  hose(brush, [[14, 9], [5, 16], [3, 28], [6, 38], [14, 43]])
  // The new bracket, the same red as your first gate handle.
  outlined(brush, CORAL, 7, 6, 8, 7)
  box(brush, '#F78E7C', 8, 7, 6, 1)
  line(brush, PLUM, 14, 9, 24, 5, 4)
  line(brush, STEEL.main, 15, 10, 24, 6, 2)
  roundThing(brush, STEEL.main, 21, 2, 15, 9)
  box(brush, STEEL.light, 24, 4, 7, 1)
  box(brush, PLUM, 24, 9, 9, 1)
  const drips = { 'up-drip-0': 12, 'up-drip-1': 24, 'up-drip-2': 38 } as Record<string, number>
  if (look in drips)
    box(brush, WET, 28, drips[look]!, 2, 3)
  else
    rain(brush, look === 'up-on-0' ? 0 : 1)
}

/** It comes down in lines, into the bath. */
function rain(brush: Brush, frame: number) {
  for (let drop = 0; drop < 18; drop++) {
    const across = drop % 6
    const down = Math.floor(drop / 6) * 13 + ((across * 5 + frame * 6) % 13)
    box(brush, drop % 3 === 0 ? '#FFFFFF' : '#A9DDEA', 23 + across * 2 + Math.floor(down * (across - 2.5) / 26), 12 + down, 1, 5)
  }
  for (const [x, y] of frame === 0 ? [[18, 54], [30, 52], [41, 54]] : [[22, 52], [35, 54], [38, 51]])
    box(brush, '#FFFFFF', x!, y!, 3, 1)
}

function headDown(brush: Brush, look: Shower) {
  // A stump where the bracket was.
  box(brush, PLUM, 7, 7, 6, 4)
  box(brush, '#8B83B0', 8, 8, 2, 1)
  hose(brush, [[14, 43], [5, 47], [3, 54], [10, 60], [20, 58], [28, 50], [30, 42]])
  line(brush, PLUM, 26, 38, 33, 42, 4)
  line(brush, STEEL.main, 27, 39, 33, 43, 2)
  roundThing(brush, STEEL.main, 13, 32, 15, 9)
  oval(brush, PLUM, 15, 33, 11, 4)
  for (const x of [17, 20, 23])
    box(brush, STEEL.light, x, 34, 1, 1)
  if (look !== 'lying')
    squirt(brush, look === 'lying-wet-0' ? 0 : 1)
}

/** Up, over and out. It knows when you are there. */
function squirt(brush: Brush, frame: number) {
  for (let jet = 0; jet < 3; jet++) {
    for (let step = 0; step < 15; step++) {
      if ((step + frame + jet) % 3 === 0)
        continue
      const along = step / 14
      const x = 18 + jet * 3 + along * (13 + jet * 9)
      const y = 32 - along * (30 - jet * 6) * (1.75 - along * 0.95)
      box(brush, step % 2 === 0 ? '#A9DDEA' : '#FFFFFF', Math.round(x), Math.max(0, Math.round(y)), 2, 2)
    }
  }
}

/** Joined up from one bend to the next. */
function hose(brush: Brush, bends: readonly (readonly [number, number])[]) {
  bends.slice(1).forEach(([x, y], index) => line(brush, HOSE, bends[index]![0], bends[index]![1], x, y, 2))
}

/** What came out sideways, and the towel that was meant to stop it. 40 by 16. */
export function paintWetFloor() {
  return picture(44, 18, (brush) => {
    oval(brush, '#A9DDEA', 0, 3, 42, 14)
    oval(brush, '#C5EAF2', 4, 5, 26, 8)
    box(brush, '#FFFFFF', 9, 7, 8, 1)
    outlined(brush, '#4F8FCB', 20, 2, 18, 9)
    box(brush, '#7DB2E0', 21, 3, 16, 2)
    box(brush, CREAM, 21, 7, 16, 1)
    outlined(brush, '#4F8FCB', 30, 7, 12, 7)
  })
}

/** Steam, in three sizes, for over everything. */
export function paintSteamCloud(size: 0 | 1 | 2) {
  const wide = [26, 34, 20][size]!
  return picture(wide, 14, (brush) => {
    oval(brush, '#FFFFFF', 0, 5, wide - 6, 9)
    oval(brush, '#FFFFFF', 5, 0, Math.round(wide * 0.5), 11)
    oval(brush, '#FFFFFF', Math.round(wide * 0.5), 3, Math.round(wide * 0.46), 10)
  })
}

export function paintDuck() {
  return picture(11, 10, (brush) => {
    roundThing(brush, YELLOW, 0, 4, 10, 6)
    roundThing(brush, YELLOW, 4, 0, 6, 6)
    box(brush, '#FFE08A', 5, 1, 2, 1)
    box(brush, PLUM, 7, 2, 1, 1)
    box(brush, CORAL, 9, 3, 2, 1)
  })
}

/** Up from the pot and over, the back ones first. */
const FRONDS: readonly (readonly [readonly (readonly [number, number])[], string])[] = [
  [[[12, 16], [9, 6], [4, 3]], '#2F8A57'],
  [[[13, 16], [16, 6], [21, 3]], '#2F8A57'],
  [[[12, 16], [12, 8], [13, 2]], '#48B06E'],
  [[[12, 17], [6, 10], [2, 14]], '#48B06E'],
  [[[13, 17], [19, 10], [22, 14]], '#48B06E'],
]

/** One frond, `thick` across, along its middle. */
function frond(brush: Brush, bends: readonly (readonly [number, number])[], colour: string, thick: number) {
  const back = Math.floor(thick / 2)
  bends.slice(1).forEach(([x, y], index) => line(brush, colour, bends[index]![0] - back, bends[index]![1] - back, x - back, y - back, thick))
}

/** A fern on a stool. It has never been happier. 26 by 42. */
export function paintFernStool() {
  return picture(26, 42, (brush) => {
    shade(brush, 4, 38, 18, 4)
    for (const leg of [6, 17])
      outlined(brush, '#8A5A3C', leg, 28, 3, 13)
    outlined(brush, '#D6995E', 3, 25, 20, 6)
    box(brush, '#E9B479', 4, 26, 18, 1)
    outlined(brush, CREAM, 8, 17, 10, 10)
    box(brush, '#48BDAA', 9, 20, 8, 2)
    for (const [bends] of FRONDS)
      frond(brush, bends, PLUM, 5)
    for (const [bends, colour] of FRONDS)
      frond(brush, bends, colour, 3)
    for (const [bends] of FRONDS)
      frond(brush, bends, '#7FD48E', 1)
  })
}
