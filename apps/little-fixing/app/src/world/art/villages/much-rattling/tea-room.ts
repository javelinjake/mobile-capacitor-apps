import type { Brush } from '../../paint'
import { paintCup, paintKettle, paintPlate, paintTeapot } from '../../kit/cookery'
import { paintCounter, paintTill } from '../../kit/counters'
import { mug, paintDresser } from '../../kit/cupboards'
import { FLOORS } from '../../kit/floors'
import { paintTable } from '../../kit/furniture'
import { hangingLampLit } from '../../kit/lamps'
import { writeMiddle } from '../../kit/letters'
import { FEET, PAPERS } from '../../kit/papers'
import { roomPicture, roomShell } from '../../kit/rooms'
import { line, oval, roundThing } from '../../kit/shapes'
import { mat, rug, wayOut } from '../../kit/ways'
import { windowIn, windowInNight } from '../../kit/windows'
import { box, CORAL, CREAM, outlined, picture, PLUM, shade, TEAL, YELLOW } from '../../paint'

/** The tea room, 14 by 9. Everything in it is held down, propped up, strapped in or standing on a cushion. */
const SHAPE = { across: 14, down: 9, tall: 60, front: 12 }
export const TEA_ROOM_PICTURE = roomPicture(SHAPE)
const { left, top, width, height } = TEA_ROOM_PICTURE

const WINDOW = { x: 0, y: -52, wide: 32, tall: 36 }
export const TEA_LAMP = { x: 25, y: 4, drop: 22 }
export const STRAPS = { x: 175, feet: 18 }

export function paintTeaRoom() {
  return picture(width, height, (brush) => {
    roomShell(brush, SHAPE, { wall: PAPERS.bluebell, foot: FEET.creamPanels, floor: FLOORS.greenLino })
    brush.translate(left, top)
    windowIn(brush, WINDOW.x, WINDOW.y, { ...WINDOW, view: 'garden', curtains: 'coral' })
    theBrick(brush)
    board(brush, 36, -50)
    hood(brush, 78, -58)
    rug(brush, 12, 88, 46, 36, { tone: 'coral' })
    mat(brush, 108, 131, { tone: 'teal' })
    wayOut(brush, 110, 144, { door: 'coral' })
  })
}

/** What there is to see: one leg of the viaduct, up close. */
function theBrick(brush: Brush) {
  const { x, y, tall } = WINDOW
  box(brush, PLUM, x + 14, y + 3, 14, tall - 7)
  box(brush, '#A9646C', x + 15, y + 3, 12, tall - 7)
  for (let row = 0; row < 7; row++) {
    box(brush, '#7E4353', x + 15, y + 6 + row * 4, 12, 1)
    box(brush, '#7E4353', x + 18 + row % 2 * 5, y + 3 + row * 4, 1, 3)
    box(brush, '#C48189', x + 20 - row % 2 * 4, y + 3 + row * 4, 2, 1)
  }
}

/** The same thing three times. The last one is not shouted. */
function board(brush: Brush, x: number, y: number) {
  outlined(brush, '#A2683A', x, y, 30, 37)
  box(brush, '#D6995E', x + 1, y + 1, 28, 1)
  box(brush, '#3B4A48', x + 2, y + 2, 26, 33)
  writeMiddle(brush, 'Tea', x, y + 5, 30, '#FFF3DC')
  writeMiddle(brush, 'Tea!', x, y + 13, 30, '#FFE08A')
  for (const [along, wide] of [[5, 5], [11, 6], [18, 4], [23, 2]] as const)
    box(brush, '#C9D2C6', x + along, y + 26, wide, 1)
  for (const along of [7, 15])
    box(brush, '#C9D2C6', x + along, y + 29, 5, 1)
}

/** Over the stove, for four lots of steam. */
function hood(brush: Brush, x: number, y: number) {
  outlined(brush, '#C1902E', x + 11, y, 14, 9)
  for (let row = 0; row < 9; row++) {
    box(brush, PLUM, x + 8 - row, y + 8 + row, 21 + row * 2, 1)
    box(brush, '#E9B13F', x + 9 - row, y + 8 + row, 19 + row * 2, 1)
    box(brush, '#FFE08A', x + 9 - row, y + 8 + row, 4, 1)
  }
  outlined(brush, '#C1902E', x - 1, y + 16, 38, 5)
  box(brush, '#FFE08A', x, y + 17, 36, 1)
}

export function paintTeaRoomLit() {
  return picture(width, height, (brush) => {
    brush.translate(left, top)
    windowInNight(brush, WINDOW.x, WINDOW.y, { ...WINDOW, view: 'garden', curtains: 'coral' })
    hangingLampLit(brush, TEA_LAMP.x, TEA_LAMP.y, { drop: TEA_LAMP.drop })
  })
}

/** Four kettles, taking turns, on a stove that has not been cold since it came: 36 by 52. `hot` is whose turn it is. */
export function paintStove(hot: number) {
  return picture(36, 54, (brush) => {
    shade(brush, 0, 50, 36, 4)
    outlined(brush, '#F0EAFA', 0, 16, 36, 36)
    outlined(brush, '#3A3458', 0, 12, 36, 10)
    box(brush, '#5A5280', 1, 13, 34, 3)
    for (const x of [3, 19]) {
      outlined(brush, '#D9D0EA', x, 27, 14, 19)
      outlined(brush, '#33456E', x + 2, 31, 10, 7)
      box(brush, '#FFBE5B', x + 3, 34, 8, 3)
      box(brush, '#C1902E', x + 2, 29, 10, 1)
    }
    for (const knob of [4, 11, 22, 29])
      outlined(brush, CORAL, knob, 22, 4, 4)
    box(brush, '#6B748A', 1, 47, 34, 4)
    const kettles = [['teal', 0, 0], ['yellow', 18, 0], ['coral', 1, 7], ['blue', 19, 7]] as const
    kettles.forEach(([tone, x, y], one) => {
      const isHot = one === hot
      brush.drawImage(paintKettle({ tone }), x + 1, y - (isHot ? 1 : 0) + 1)
    })
  })
}

/** Where the rail is: 66 wide and 60 tall, down to the floor, because the cushions are part of it. */
const RAIL = { wide: 66, y: 12 }
const CUPS = [CORAL, TEAL, YELLOW, '#8FA3E8', CREAM, '#F093B4'] as const

/** Under the rail: a tea chest with a plant on it, and a cushion at each end for landing on. */
export function paintCupRail(look: string) {
  const isMended = look.startsWith('mended')
  const step = Number(look.at(-1)) || 0
  return picture(RAIL.wide, 74, (brush) => {
    shade(brush, 0, 70, RAIL.wide, 4)
    // The chest, and what grows in tea leaves.
    outlined(brush, '#C99A5B', 17, 47, 32, 25)
    box(brush, '#E3B878', 18, 48, 30, 3)
    for (const edge of [17, 45])
      outlined(brush, '#A2683A', edge, 47, 4, 25)
    writeMiddle(brush, 'Tea', 17, 57, 32, '#6E4530')
    for (const [x, y, tall] of [[24, 34, 10], [29, 29, 15], [34, 32, 12], [38, 37, 7]] as const) {
      box(brush, '#2F8A57', x, y, 2, tall)
      roundThing(brush, '#48B06E', x - 3, y - 2, 8, 6)
    }
    outlined(brush, CORAL, 25, 42, 16, 7)
    box(brush, '#F78E7C', 26, 43, 14, 1)
    for (const [x, colour] of [[0, '#8E5BB0'], [50, TEAL]] as const) {
      roundThing(brush, colour, x, 61, 16, 11)
      oval(brush, 'rgba(255, 255, 255, 0.3)', x + 2, 62, 11, 5)
      box(brush, YELLOW, x + 7, 65, 2, 2)
    }
    // The rail, on two brackets, and six cups on their way somewhere.
    for (const bracket of [12, 52])
      box(brush, PLUM, bracket, RAIL.y - 4, 2, 6)
    outlined(brush, '#C9CED8', 0, RAIL.y, RAIL.wide, 4)
    box(brush, '#FFFFFF', 1, RAIL.y + 1, RAIL.wide - 2, 1)
    CUPS.forEach((colour, cup) => {
      const along = isMended ? 14 + cup * 7 : [2, 9, 18, 30, 42, 53][cup]! + step
      box(brush, '#C9CED8', along + 2, RAIL.y + 3, 2, 3)
      mug(brush, colour, along, RAIL.y + 5)
    })
    if (isMended) {
      for (const end of [0, RAIL.wide - 7]) {
        outlined(brush, YELLOW, end, RAIL.y - 2, 7, 8)
        box(brush, '#FFE09A', end + 1, RAIL.y - 1, 5, 2)
      }
    }
    else {
      // One of them made it.
      mug(brush, '#48B06E', 5, 57)
    }
  })
}

/** Hilda's counter, 96 wide. The till is low, so that you can see who is shouting. */
export function paintHildasCounter() {
  return paintCounter({
    wide: 96,
    front: 'teal',
    worktop: 'cream',
    on: [
      { what: paintTill({ tone: 'coral' }), x: 5, y: 13 },
      { what: paintDome(), x: 72, y: 13 },
    ],
  })
}

/** This week’s, behind the counter, 32 by 13. She means to put them away. */
export function paintBoxesOfTea() {
  return picture(32, 13, (brush) => {
    shade(brush, 0, 10, 32, 3)
    for (const x of [0, 16]) {
      outlined(brush, '#C99A5B', x, 1, 16, 11)
      box(brush, '#E2BD84', x + 1, 2, 14, 2)
      box(brush, '#A2683A', x + 6, 2, 4, 9)
    }
  })
}

/** Rock cakes under glass, 24 by 20. */
function paintDome() {
  return picture(24, 20, (brush) => {
    roundThing(brush, CREAM, 0, 12, 24, 8)
    roundThing(brush, '#D3EEF6', 2, 2, 20, 16)
    for (const [x, y] of [[4, 11], [13, 11], [8, 7]] as const) {
      roundThing(brush, '#A2683A', x, y, 8, 6)
      box(brush, '#C98B56', x + 2, y + 1, 3, 1)
      box(brush, PLUM, x + 5, y + 3, 1, 1)
    }
    oval(brush, 'rgba(255, 255, 255, 0.24)', 3, 3, 18, 14)
    box(brush, '#FFFFFF', 5, 6, 2, 5)
    outlined(brush, '#E9B13F', 10, 0, 4, 4)
  })
}

/** The good teapot, 30 by 26. Its lid is up in the air by `up`, on and off, until it has a ring. */
export function paintGoodTeapot(look: string) {
  const isMended = look === 'mended'
  const up = look === 'up' ? 2 : 0
  return picture(32, 28, (brush) => {
    shade(brush, 4, 25, 23, 3)
    // Spout and handle.
    line(brush, PLUM, 1, 10, 8, 19, 5)
    line(brush, '#7DB2E0', 2, 11, 8, 19, 3)
    roundThing(brush, '#4F8FCB', 21, 9, 11, 13)
    oval(brush, '#E8DCC2', 24, 12, 5, 7)
    roundThing(brush, '#4F8FCB', 5, 8, 21, 18)
    oval(brush, '#7DB2E0', 7, 10, 10, 9)
    for (const [x, y] of [[10, 17], [15, 14], [19, 18]] as const) {
      box(brush, '#FFFDF4', x, y, 3, 3)
      box(brush, YELLOW, x + 1, y + 1, 1, 1)
    }
    if (isMended)
      outlined(brush, '#FFFFFF', 7, 7, 17, 4)
    const lid = 4 - up
    const tilt = look === 'up' ? 1 : 0
    roundThing(brush, '#4F8FCB', 7 + tilt, lid, 17, 6)
    box(brush, '#7DB2E0', 10 + tilt, lid + 1, 8, 1)
    outlined(brush, YELLOW, 13 + tilt, Math.max(0, lid - 3), 5, 4)
    if (look === 'up') {
      for (const puff of [3, 26])
        oval(brush, 'rgba(255, 255, 255, 0.8)', puff, 2, 5, 4)
    }
  })
}

/** The plates, 48 by 61, each with its belt done up. One of them is let off for the afternoon, once there is no need. */
export function paintBeltedDresser(isOneUndone: boolean) {
  return picture(52, 64, (brush) => {
    brush.drawImage(paintDresser({ tone: 'honey', plates: [CORAL, '#8FD6CC', '#FFE1B0', '#8FA3E8'] }), 0, 0)
    for (const [row, y] of [12, 27].entries()) {
      box(brush, PLUM, 4, y, 40, 3)
      box(brush, '#B23F3A', 4, y + 1, 40, 1)
      for (let buckle = 9; buckle < 42; buckle += 10) {
        if (isOneUndone && row === 0 && buckle === 29) {
          box(brush, PLUM, 26, y + 2, 3, 6)
          box(brush, '#B23F3A', 27, y + 2, 1, 5)
          continue
        }
        box(brush, '#E9B13F', buckle, y, 3, 3)
      }
    }
  })
}

/** By the window, 40 by 32, with a line down the middle in chalk to see how far things have got. */
export function paintWindowTable() {
  return picture(40, 32, (brush) => {
    brush.drawImage(paintTable({ wide: 40, deep: 19, cloth: 'cream' }), 0, 2)
    for (const x of [6, 13, 20, 27, 34])
      box(brush, '#8FA3E8', x, 5, 1, x % 2 === 0 ? 3 : 2)
  })
}

export const paintTeacup = () => paintCup({ tone: 'coral' })

/** Where the sums go, 40 by 30: a book, a pencil tied on with string, and a rock cake with a bite in it. */
export function paintHomework() {
  return picture(40, 32, (brush) => {
    brush.drawImage(paintTable({ wide: 40, deep: 18, tone: 'chestnut' }), 0, 2)
    outlined(brush, '#FFFDF4', 11, 5, 20, 12)
    box(brush, '#B9A98F', 20, 6, 1, 10)
    // Every line of it goes up and down.
    for (const y of [8, 11, 14]) {
      for (let along = 0; along < 7; along++) {
        box(brush, '#4B6BE0', 12 + along, y + along % 2, 1, 1)
        if (y < 14)
          box(brush, '#4B6BE0', 22 + along, y + (along + 1) % 2, 1, 1)
      }
    }
    line(brush, YELLOW, 28, 15, 34, 10)
    brush.drawImage(paintPlate('bun'), 0, 5)
  })
}

const HATS = [['#33456E', 4], ['#B23F3A', 13], ['#C99A5B', 22], ['#2F8A57', 31]] as const

/** Hats, 20 by 52, for sitting under a shelf in. The one with holes goes back to the kitchen in the end. */
export function paintHatStand(hasColander: boolean) {
  return picture(24, 54, (brush) => {
    shade(brush, 4, 51, 16, 3)
    box(brush, PLUM, 10, 4, 4, 46)
    box(brush, '#A2683A', 11, 4, 2, 46)
    line(brush, PLUM, 5, 51, 11, 44, 3)
    line(brush, PLUM, 18, 51, 12, 44, 3)
    HATS.forEach(([colour, y], one) => {
      const x = one % 2 === 0 ? 0 : 11
      roundThing(brush, colour, x + 2, y, 9, 8)
      outlined(brush, colour, x, y + 6, 13, 3)
      box(brush, CREAM, x + 3, y + 5, 7, 1)
    })
    if (hasColander) {
      roundThing(brush, '#C9CED8', 5, 0, 14, 9)
      box(brush, '#FFFFFF', 7, 2, 4, 1)
      for (const [x, y] of [[8, 4], [12, 4], [15, 4], [10, 6], [14, 6]] as const)
        box(brush, PLUM, x, y, 1, 1)
      outlined(brush, '#98A1B3', 3, 7, 18, 3)
    }
  })
}

/** The barometer, 16 by 40, on a stand of its own so that it can be got hold of. `turn` is where the needle is, in eighths. */
export function paintBarometer(turn: number) {
  return picture(18, 42, (brush) => {
    shade(brush, 2, 39, 14, 3)
    outlined(brush, '#7A4A33', 7, 14, 4, 26)
    outlined(brush, '#7A4A33', 3, 37, 12, 4)
    roundThing(brush, '#7A4A33', 0, 0, 18, 18)
    roundThing(brush, '#E9B13F', 1, 1, 16, 16)
    oval(brush, '#FFFDF4', 3, 3, 12, 12)
    for (const [x, y] of [[8, 4], [12, 8], [8, 12], [4, 8]] as const)
      box(brush, '#8E99A6', x, y, 2, 1)
    const angle = turn * Math.PI / 4
    line(brush, CORAL, 9, 9, 9 + Math.round(Math.sin(angle) * 5), 9 - Math.round(Math.cos(angle) * 5))
    box(brush, PLUM, 8, 8, 2, 2)
  })
}

/** Something warm in a cosy, for the end of the counter: 16 by 11. */
export const paintSmallPot = () => paintTeapot({ cosy: 'pink' })
