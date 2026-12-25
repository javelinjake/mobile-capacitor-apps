import type { Brush } from '../paint'
import { tones } from '../kit/colours'
import { FLOORS } from '../kit/floors'
import { wordsWide, write, writeMiddle } from '../kit/letters'
import { oval, roundThing } from '../kit/shapes'
import { box, CORAL, CREAM, outlined, picture, PLUM, shade, YELLOW } from '../paint'
import { DRIVERS_WINDOW, FLOOR, STREET, TRAM_PICTURE, WINDOWS } from './layout'

/** Len's tram with this side of it taken off. The glass is left out altogether: the village is really behind it. */

/** The same paint as on the outside of it. */
const PAINT = { roof: '#D9CCB4', roofLight: '#FFF3DC', cream: '#FFF0D2', creamDark: '#E2CFAA', green: '#2B8C6E', greenLight: '#4DB592', greenDark: '#1E6653', navy: '#33456E', wheel: '#453B58', hub: '#A9A2BC' }
const HONEY = tones('honey')
const BRASS = tones('brass')

/** From the bend at the front of it to the lamp at the back. */
const BODY = { x: -12, width: FLOOR.width + 24, top: -76, foot: 92 }
const WALL = -64
const DOORWAY = { x: 33, width: 30 }
const ADVERTS = [{ x: 49, words: 'Hotel Bellevue' }, { x: 122, words: 'Mugs. Chipped.' }] as const
const LAMPS = [18, 111, 182]

/** In the picture's own pixels, for the glows. */
export const GLOBES = LAMPS.map(x => ({ x: x + 4 - TRAM_PICTURE.x, y: WALL + 8 - TRAM_PICTURE.y }))

export function paintInside() {
  return picture(TRAM_PICTURE.width, TRAM_PICTURE.height, (brush) => {
    brush.translate(-TRAM_PICTURE.x, -TRAM_PICTURE.y)
    shade(brush, BODY.x - 4, STREET.rails - 8, BODY.width + 8, 22, 0.34)
    arm(brush)
    shell(brush)
    backWall(brush)
    FLOORS.slats(brush, 0, 0, FLOOR.width, FLOOR.height)
    shade(brush, 0, 0, FLOOR.width, 4, 0.2)
    thisSide(brush)
    glass(brush, DRIVERS_WINDOW.x, DRIVERS_WINDOW.wide)
    for (let index = 0; index < WINDOWS.count; index++)
      glass(brush, WINDOWS.x + index * WINDOWS.every, WINDOWS.wide)
    straps(brush)
    pole(brush, 50, 13)
    backSeat(brush)
  })
}

/** What reaches up for the wire, and the wire. */
function arm(brush: Brush) {
  box(brush, PLUM, TRAM_PICTURE.x, -91, TRAM_PICTURE.width, 1)
  for (let up = 0; up < 13; up++) {
    box(brush, PLUM, 92 + up, BODY.top - up, 4, 2)
    box(brush, '#4F6FA8', 93 + up, BODY.top - up, 2, 1)
  }
  outlined(brush, '#4F6FA8', 84, -90, 36, 4)
}

/** The outline of the whole tram, and the cut end of its roof. */
function shell(brush: Brush) {
  const { x, width, top, foot } = BODY
  outlined(brush, PAINT.roof, x + 6, top, width - 12, 10)
  box(brush, PAINT.roofLight, x + 8, top + 1, width - 16, 2)
  outlined(brush, PAINT.cream, x, top + 7, width, foot - top - 7)
  for (const side of [x + 1, x + width - 11]) {
    box(brush, PAINT.cream, side, top + 8, 10, 80)
    box(brush, PAINT.creamDark, side === x + 1 ? side + 8 : side, top + 8, 2, 150)
    box(brush, PAINT.green, side, 12, 10, foot - 13)
    box(brush, YELLOW, side, 10, 10, 2)
  }
  // The front window, from the side of it, and the lamp under that.
  outlined(brush, PAINT.navy, x, -48, 7, 40)
  box(brush, '#8CC6D6', x + 1, -46, 4, 36)
  box(brush, '#D8F3F8', x + 1, -46, 2, 16)
  roundThing(brush, '#FFF3C4', x - 4, 62, 10, 12)
  outlined(brush, CORAL, x + width - 5, 64, 6, 8)
}

function backWall(brush: Brush) {
  box(brush, PLUM, -1, WALL - 1, FLOOR.width + 2, 66)
  box(brush, PAINT.cream, 0, WALL, FLOOR.width, 16)
  box(brush, PAINT.creamDark, 0, WALL, FLOOR.width, 2)
  box(brush, HONEY.main, 0, -48, FLOOR.width, 36)
  box(brush, HONEY.light, 0, -48, FLOOR.width, 1)
  box(brush, HONEY.shade, 0, -13, FLOOR.width, 2)
  // Below the windows, the same green as outside.
  box(brush, PAINT.green, 0, -11, FLOOR.width, 11)
  box(brush, PAINT.greenLight, 0, -11, FLOOR.width, 1)
  box(brush, PAINT.greenDark, 0, -2, FLOOR.width, 2)
  for (let board = 7; board < FLOOR.width; board += 12)
    box(brush, PAINT.greenDark, board, -10, 1, 9)
  for (const { x, words } of ADVERTS) {
    outlined(brush, x === ADVERTS[0].x ? '#7DB2E0' : '#F6C95F', x, WALL + 4, wordsWide(words) + 6, 9)
    write(brush, words, x + 3, WALL + 6, x === ADVERTS[0].x ? '#FFFFFF' : '#7A4A33')
  }
  for (const x of LAMPS)
    globe(brush, x)
  notice(brush, 37, -44)
}

/** A round lamp on a brass collar. */
function globe(brush: Brush, x: number) {
  outlined(brush, BRASS.main, x + 1, WALL + 1, 7, 4)
  roundThing(brush, '#FFF7E0', x, WALL + 4, 9, 9)
}

/** Printed at the top, and pencil at the bottom. */
function notice(brush: Brush, x: number, y: number) {
  outlined(brush, CREAM, x, y, 13, 26)
  box(brush, CORAL, x + 2, y + 2, 9, 4)
  for (const [down, long] of [[8, 9], [10, 7], [12, 8]] as const)
    box(brush, PLUM, x + 2, y + down, long, 1)
  for (const [down, long] of [[17, 8], [19, 6], [21, 7]] as const)
    box(brush, '#9A93B8', x + 2 + down % 2, y + down, long, 1)
}

/** A hole with a frame round it, and a bit of a shine. */
function glass(brush: Brush, x: number, wide: number) {
  const { y, tall } = WINDOWS
  outlined(brush, HONEY.dark, x, y, wide, tall)
  brush.clearRect(x + 2, y + 2, wide - 4, tall - 4)
  box(brush, PLUM, x + 1, y + 1, wide - 2, 1)
  // With a strap to let it down by.
  for (let down = 0; down < 14; down++)
    box(brush, 'rgba(255, 255, 255, 0.3)', x + wide - 8 - Math.floor(down / 2), y + 12 + down, 3, 1)
  box(brush, '#6E4530', x + Math.floor(wide / 2) - 1, y + tall - 3, 2, 6)
}

/** They hang perfectly still. It is that sort of tram. */
function straps(brush: Brush) {
  box(brush, PLUM, 46, -50, FLOOR.width - 48, 3)
  box(brush, BRASS.main, 47, -49, FLOOR.width - 50, 1)
  for (let index = 0; index < WINDOWS.count; index++) {
    for (const along of [6, 20]) {
      const x = WINDOWS.x + index * WINDOWS.every + along
      box(brush, '#6E4530', x + 1, -47, 2, 5)
      for (const [colour, off] of [[PLUM, 1], [CREAM, 0]] as const) {
        for (const [across, down, long, tall] of [[0, -42, 4, 1], [-1, -41, 1, 3], [4, -41, 1, 3], [0, -38, 4, 1]] as const)
          box(brush, colour, x + across, down + off, long, tall)
      }
    }
  }
}

function pole(brush: Brush, x: number, feet: number) {
  box(brush, PLUM, x, -49, 4, feet + 49)
  box(brush, BRASS.main, x + 1, -48, 2, feet + 47)
  box(brush, BRASS.light, x + 1, -48, 1, feet + 47)
  outlined(brush, BRASS.shade, x - 2, feet - 3, 8, 4)
}

/** Right along the back, with one cushion on it. */
function backSeat(brush: Brush) {
  shade(brush, 174, 12, 4, 40, 0.24)
  outlined(brush, HONEY.shade, 177, 8, 15, 46)
  outlined(brush, tones('coral').shade, 185, 6, 7, 44)
  outlined(brush, CORAL, 177, 8, 10, 40)
  box(brush, '#F78E7C', 178, 9, 2, 38)
  for (const y of [21, 34])
    box(brush, '#B23F3A', 178, y, 8, 1)
  outlined(brush, '#FBC9DB', 175, 22, 11, 11)
  box(brush, '#C4628C', 176, 31, 9, 1)
  // A little anchor, in wool.
  for (const [x, y, wide, tall] of [[180, 24, 1, 6], [179, 25, 3, 1], [178, 28, 1, 2], [182, 28, 1, 2]] as const)
    box(brush, '#4F8FCB', x, y, wide, tall)
}

/** What is left of the side you are looking through: a low wall, a step to get on by, and the wheels. */
function thisSide(brush: Brush) {
  const { x, width, foot } = BODY
  const top = FLOOR.height
  box(brush, PLUM, x + 1, top, width - 2, 1)
  box(brush, PAINT.creamDark, x + 1, top + 1, width - 2, 2)
  box(brush, PAINT.cream, x + 1, top + 3, width - 2, 5)
  box(brush, YELLOW, x + 1, top + 8, width - 2, 2)
  box(brush, PAINT.green, x + 1, top + 10, width - 2, foot - top - 12)
  box(brush, PAINT.greenLight, x + 1, top + 10, width - 2, 1)
  box(brush, PAINT.greenDark, x + 1, foot - 5, width - 2, 3)
  writeMiddle(brush, 'Little Fixing Tramways', 72, top + 14, 92, PAINT.cream)
  write(brush, 'No. 1', 172, top + 14, PAINT.cream)
  outlined(brush, PAINT.navy, x + 10, foot - 2, width - 20, 6)
  for (const wheel of [16, 34, 140, 158]) {
    roundThing(brush, PAINT.wheel, wheel, foot - 5, 15, 15)
    roundThing(brush, PAINT.hub, wheel + 4, foot - 1, 7, 7)
  }
  doorway(brush, top, foot)
}

/** Open, and it always has been. */
function doorway(brush: Brush, top: number, foot: number) {
  const { x, width } = DOORWAY
  box(brush, PLUM, x - 2, top - 1, width + 4, foot - top - 3)
  FLOORS.slats(brush, x, top - 1, width, 12)
  shade(brush, x, top + 7, width, 4, 0.24)
  box(brush, '#3A3458', x, top + 11, width, foot - top - 16)
  outlined(brush, '#C9CED8', x - 4, foot - 6, width + 8, 5)
  for (let ridge = x; ridge < x + width; ridge += 4)
    box(brush, '#98A1B3', ridge, foot - 4, 2, 1)
}

/** The three globes and both ends of it, on. */
export function paintInsideLit() {
  return picture(TRAM_PICTURE.width, TRAM_PICTURE.height, (brush) => {
    brush.translate(-TRAM_PICTURE.x, -TRAM_PICTURE.y)
    for (const x of LAMPS) {
      oval(brush, 'rgba(255, 233, 168, 0.3)', x - 6, WALL + 1, 21, 15)
      oval(brush, '#FFE9A8', x + 1, WALL + 5, 7, 7)
      box(brush, '#FFFFFF', x + 2, WALL + 6, 3, 3)
    }
    oval(brush, '#FFFBE8', BODY.x - 3, 63, 8, 10)
    for (const [long, strength] of [[64, 0.12], [44, 0.14], [24, 0.18]] as const) {
      for (let beam = 0; beam < long; beam++)
        box(brush, `rgba(255, 233, 168, ${strength})`, BODY.x - 4 - beam, 64 - Math.floor(beam / 12), 1, 8 + Math.floor(beam / 3))
    }
    box(brush, '#FF9A86', BODY.x + BODY.width - 4, 66, 4, 4)
  })
}
