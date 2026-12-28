import type { Brush } from '../paint'
import { tones } from '../kit/colours'
import { FLOORS } from '../kit/floors'
import { write, writeMiddle } from '../kit/letters'
import { line, oval, roundThing } from '../kit/shapes'
import { box, CORAL, CREAM, outlined, picture, PLUM, shade, YELLOW } from '../paint'
import { TRAM_PICTURE } from '../tram/layout'

/**
 * Arthur's railcar with this side of it taken off, 10 tiles by 4. It is the tram's idea of a picture, holes for windows
 * and all, in the green it is painted outside: shorter, older, and with curtains.
 */

export const RAILCAR_FLOOR = { width: 160, height: 64 }
/** What a phone held upright can see of it. */
export const RAILCAR_BOUNDS = { x: -36, y: -72, width: 232, height: 172 }

const GREEN = { light: '#6FBF8E', main: '#2F8A57', shade: '#1F6B45', dark: '#174F37' }
const WALNUT = tones('walnut')
const HONEY = tones('honey')
const BRASS = tones('brass')
const BODY = { x: -12, width: RAILCAR_FLOOR.width + 24, top: -74, foot: 92 }
const WALL = -62
const DOORWAY = { x: 33, width: 30 }
/** Three panes, and one for the driver. */
const PANES = [{ x: 3, wide: 26 }, { x: 52, wide: 34 }, { x: 90, wide: 34 }] as const
const PANE = { y: -46, tall: 32 }
const LAMPS = [36, 84, 132]

/** In the picture's own pixels, for the glows. */
export const RAILCAR_LAMPS = LAMPS.map(x => ({ x: x + 5 - TRAM_PICTURE.x, y: WALL + 10 - TRAM_PICTURE.y }))

export function paintRailcarInside() {
  return picture(TRAM_PICTURE.width, TRAM_PICTURE.height, (brush) => {
    brush.translate(-TRAM_PICTURE.x, -TRAM_PICTURE.y)
    shade(brush, BODY.x - 4, 83, BODY.width + 8, 22, 0.34)
    shell(brush)
    backWall(brush)
    FLOORS.darkBoards(brush, 0, 0, RAILCAR_FLOOR.width, RAILCAR_FLOOR.height)
    // A strip of carpet, all the way to the end, which is not far.
    box(brush, '#B4574F', 18, 20, 124, 25)
    for (const edge of [21, 43])
      box(brush, '#E9B13F', 18, edge, 124, 1)
    shade(brush, 0, 0, RAILCAR_FLOOR.width, 4, 0.2)
    thisSide(brush)
    for (const { x, wide } of PANES)
      glass(brush, x, wide)
  })
}

function shell(brush: Brush) {
  const { x, width, top, foot } = BODY
  // The chimney, for the stove that used to be in here.
  outlined(brush, '#5A5280', 126, top - 12, 8, 14)
  outlined(brush, '#8E8598', 123, top - 14, 14, 4)
  outlined(brush, '#D8D2C0', x + 6, top, width - 12, 10)
  box(brush, '#EFEAD9', x + 8, top + 1, width - 16, 2)
  outlined(brush, '#FFE9C4', x, top + 7, width, foot - top - 7)
  for (const side of [x + 1, x + width - 11]) {
    box(brush, '#FFE9C4', side, top + 8, 10, 80)
    box(brush, '#E2CFAA', side === x + 1 ? side + 8 : side, top + 8, 2, 150)
    box(brush, GREEN.main, side, 12, 10, foot - 13)
    box(brush, '#F2C14E', side, 10, 10, 2)
  }
  for (const end of [x, x + width - 7]) {
    outlined(brush, '#33456E', end, -46, 7, 38)
    box(brush, '#8CC6D6', end + 1, -44, 4, 34)
    box(brush, '#D8F3F8', end + 1, -44, 2, 14)
  }
  roundThing(brush, '#FFF3C4', x - 4, 62, 10, 12)
  outlined(brush, CORAL, x + width - 5, 64, 6, 8)
}

function backWall(brush: Brush) {
  const { width } = RAILCAR_FLOOR
  box(brush, PLUM, -1, WALL - 1, width + 2, 64)
  box(brush, CREAM, 0, WALL, width, 15)
  box(brush, '#D8C9AC', 0, WALL, width, 2)
  box(brush, WALNUT.light, 0, -48, width, 36)
  box(brush, '#B87A52', 0, -48, width, 1)
  box(brush, WALNUT.shade, 0, -13, width, 2)
  box(brush, GREEN.main, 0, -11, width, 11)
  box(brush, GREEN.light, 0, -11, width, 1)
  box(brush, GREEN.dark, 0, -2, width, 2)
  for (let board = 7; board < width; board += 12)
    box(brush, GREEN.shade, board, -10, 1, 9)
  for (const x of LAMPS) {
    outlined(brush, BRASS.main, x + 2, WALL + 1, 6, 4)
    roundThing(brush, '#FFF7E0', x, WALL + 4, 10, 10)
  }
  notice(brush, 33, -42)
  rack(brush, 128, -44)
}

/** In Arthur’s best capitals. */
function notice(brush: Brush, x: number, y: number) {
  outlined(brush, CREAM, x, y, 15, 22)
  box(brush, GREEN.main, x + 1, y + 1, 13, 4)
  for (const [down, long] of [[8, 10], [11, 8], [14, 10], [17, 5]] as const)
    box(brush, PLUM, x + 2, y + down, long, 1)
}

/** String, brass, and an umbrella with a history. */
function rack(brush: Brush, x: number, y: number) {
  line(brush, PLUM, x + 4, y + 4, x + 27, y - 1, 5)
  line(brush, '#8E5BB0', x + 5, y + 4, x + 25, y, 3)
  outlined(brush, HONEY.main, x + 26, y - 3, 4, 7)
  outlined(brush, BRASS.main, x, y + 7, 31, 4)
  for (let string = x + 2; string < x + 30; string += 4)
    box(brush, '#D8C9AC', string, y + 10, 1, 5)
  box(brush, '#D8C9AC', x + 1, y + 13, 29, 1)
  for (const bracket of [x + 3, x + 26])
    outlined(brush, BRASS.shade, bracket, y + 10, 3, 9)
  // What drips off it.
  box(brush, '#7DB2E0', x + 9, y + 20, 2, 2)
}

/** A hole with a frame round it, and a curtain at each side held back with a ribbon. */
function glass(brush: Brush, x: number, wide: number) {
  const { y, tall } = PANE
  outlined(brush, WALNUT.dark, x, y, wide, tall)
  brush.clearRect(x + 2, y + 2, wide - 4, tall - 4)
  box(brush, PLUM, x + 1, y + 1, wide - 2, 1)
  if (wide < 30)
    return
  for (const side of [x + 2, x + wide - 8]) {
    box(brush, CORAL, side, y + 2, 6, tall - 5)
    box(brush, '#F78E7C', side + 1, y + 2, 1, tall - 5)
    box(brush, '#B23F3A', side + 4, y + 2, 1, tall - 5)
    box(brush, YELLOW, side, y + 17, 6, 2)
  }
}

/** What is left of the side you are looking through, and the way on. */
function thisSide(brush: Brush) {
  const { x, width, foot } = BODY
  const top = RAILCAR_FLOOR.height
  box(brush, PLUM, x + 1, top, width - 2, 1)
  box(brush, '#E2CFAA', x + 1, top + 1, width - 2, 2)
  box(brush, '#FFE9C4', x + 1, top + 3, width - 2, 5)
  box(brush, '#F2C14E', x + 1, top + 8, width - 2, 2)
  box(brush, GREEN.main, x + 1, top + 10, width - 2, foot - top - 12)
  box(brush, GREEN.light, x + 1, top + 10, width - 2, 1)
  box(brush, GREEN.dark, x + 1, foot - 5, width - 2, 3)
  writeMiddle(brush, 'Down the line', 70, top + 14, 62, '#FFE9C4')
  write(brush, 'No. 7', 142, top + 14, '#FFE9C4')
  outlined(brush, '#33456E', x + 10, foot - 2, width - 20, 6)
  for (const wheel of [8, 126]) {
    roundThing(brush, '#3A3458', wheel, foot - 6, 17, 17)
    roundThing(brush, '#8E8598', wheel + 5, foot - 1, 7, 7)
  }
  const { x: door, width: wide } = DOORWAY
  box(brush, PLUM, door - 2, top - 1, wide + 4, foot - top - 3)
  FLOORS.darkBoards(brush, door, top - 1, wide, 12)
  shade(brush, door, top + 7, wide, 4, 0.24)
  box(brush, '#3A3458', door, top + 11, wide, foot - top - 16)
  outlined(brush, '#A9805C', door - 4, foot - 6, wide + 8, 5)
}

export function paintRailcarInsideLit() {
  return picture(TRAM_PICTURE.width, TRAM_PICTURE.height, (brush) => {
    brush.translate(-TRAM_PICTURE.x, -TRAM_PICTURE.y)
    for (const x of LAMPS) {
      oval(brush, 'rgba(255, 233, 168, 0.3)', x - 6, WALL + 1, 22, 16)
      oval(brush, '#FFE9A8', x + 1, WALL + 5, 8, 8)
      box(brush, '#FFFFFF', x + 2, WALL + 6, 3, 3)
    }
    oval(brush, '#FFFBE8', BODY.x - 3, 63, 8, 10)
    for (const [long, strength] of [[64, 0.12], [44, 0.14], [24, 0.18]] as const) {
      for (let along = 0; along < long; along++)
        box(brush, `rgba(255, 233, 168, ${strength})`, BODY.x - 4 - along, 64 - Math.floor(along / 12), 1, 8 + Math.floor(along / 3))
    }
    box(brush, '#FF9A86', BODY.x + BODY.width - 4, 66, 4, 4)
  })
}

/** The brake: a wheel on a post, polished until it is a bit smaller than it was. 18 by 40. `turn` is 0 or 1. */
export function paintBrake(turn: number) {
  return picture(18, 40, (brush) => {
    shade(brush, 1, 37, 15, 3)
    outlined(brush, GREEN.main, 3, 16, 10, 22)
    box(brush, GREEN.light, 4, 17, 2, 20)
    box(brush, PLUM, 6, 8, 4, 9)
    box(brush, '#C9CED8', 7, 8, 2, 9)
    outlined(brush, BRASS.main, 0, 5, 16, 5)
    box(brush, BRASS.light, 1, 6, 14, 1)
    outlined(brush, CORAL, turn === 0 ? 1 : 11, 0, 4, 7)
  })
}

/** Folded very small, on a shelf at the back, 20 by 34. */
export function paintFoldedSheet() {
  return picture(20, 36, (brush) => {
    shade(brush, 1, 33, 17, 3)
    outlined(brush, WALNUT.main, 1, 14, 17, 20)
    box(brush, WALNUT.light, 2, 15, 15, 2)
    for (const [y, colour] of [[9, '#A3ADB8'], [5, '#B9C2CB'], [1, '#CBD3DA']] as const) {
      outlined(brush, colour, 2, y, 15, 6)
      box(brush, '#DCE3E8', 3, y + 1, 13, 1)
    }
    box(brush, '#D9B47C', 8, 1, 2, 13)
  })
}
