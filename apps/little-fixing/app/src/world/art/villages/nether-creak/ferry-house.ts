import type { Brush } from '../../paint'
import { FLOORS } from '../../kit/floors'
import { paintTable } from '../../kit/furniture'
import { hangingLampLit } from '../../kit/lamps'
import { writeMiddle } from '../../kit/letters'
import { FEET, PAPERS } from '../../kit/papers'
import { roomPicture, roomShell } from '../../kit/rooms'
import { line, oval, roundThing } from '../../kit/shapes'
import { mat, rug, wayOut } from '../../kit/ways'
import { windowIn, windowInNight } from '../../kit/windows'
import { box, CORAL, CREAM, outlined, picture, PLUM, scatter, shade, TEAL, YELLOW } from '../../paint'
import { gear } from './ferry'

/** Inside the ferry house, 16 by 9, under the ribs of an upside-down boat. Half of it is Osk's, and there is a line. */
const SHAPE = { across: 16, down: 9, tall: 64, front: 12 }
export const FERRY_HOUSE_PICTURE = roomPicture(SHAPE)
const { left, top, width, height } = FERRY_HOUSE_PICTURE

const WINDOW = { x: 126, y: -52, wide: 34, tall: 30 }
export const FERRY_LAMP = { x: 58, y: 14, drop: 22 }
/** Osk painted it, and it is very straight. */
const HALF = 116

export function paintFerryHouse() {
  return picture(width, height, (brush) => {
    roomShell(brush, SHAPE, { wall: PAPERS.bluePlanks, foot: FEET.white, floor: FLOORS.planks })
    brush.translate(left, top)
    ribs(brush)
    windowIn(brush, WINDOW.x, WINDOW.y, { ...WINDOW, view: 'garden', curtains: 'yellow' })
    chart(brush, 42, -50)
    rug(brush, 36, 100, 52, 30, { tone: 'navy' })
    rug(brush, 168, 44, 70, 40, { tone: 'coral' })
    line(brush, '#FFFDF4', HALF, 4, HALF, 143, 2)
    // Wool, which cannot read.
    for (const [fromX, fromY, toX, toY, colour] of [[186, 92, 128, 104, '#8E5BB0'], [128, 104, 98, 90, '#8E5BB0'], [214, 60, 150, 30, TEAL], [150, 30, 108, 44, TEAL]] as const)
      line(brush, colour, fromX, fromY, toX, toY)
    mat(brush, 108, 131, { tone: 'blue' })
    wayOut(brush, 110, 144, { door: 'navy' })
  })
}

/** What holds up the roof, which used to be what held up the floor. */
function ribs(brush: Brush) {
  for (const x of [2, 66, 178, 246]) {
    outlined(brush, '#A2683A', x, -64, 6, 64)
    box(brush, '#B87A52', x + 1, -63, 1, 62)
  }
  outlined(brush, '#8A5A3C', 0, -64, 256, 6)
  box(brush, '#A2683A', 1, -63, 254, 1)
}

/** A chart of the crossing. It has the one line on it. */
function chart(brush: Brush, x: number, y: number) {
  outlined(brush, '#F6E7C8', x - 1, y, 23, 26)
  box(brush, '#8FCFD0', x + 2, y + 3, 17, 14)
  line(brush, CORAL, x + 4, y + 10, x + 16, y + 10)
  writeMiddle(brush, '11', x - 1, y + 18, 23, '#6F677B')
}

export function paintFerryHouseLit() {
  return picture(width, height, (brush) => {
    brush.translate(left, top)
    windowInNight(brush, WINDOW.x, WINDOW.y, { ...WINDOW, view: 'garden', curtains: 'yellow' })
    hangingLampLit(brush, FERRY_LAMP.x, FERRY_LAMP.y, { drop: FERRY_LAMP.drop })
  })
}

/** THE FROG BOOK, on a stand, 32 by 40, and a pencil on a string. */
export function paintFrogBook() {
  return picture(32, 42, (brush) => {
    shade(brush, 3, 38, 26, 4)
    outlined(brush, '#7A4A33', 13, 18, 6, 20)
    outlined(brush, '#7A4A33', 6, 36, 20, 4)
    outlined(brush, '#2F8A57', 1, 4, 30, 17)
    outlined(brush, '#FFFDF4', 3, 2, 26, 16)
    box(brush, '#B9A98F', 15, 3, 1, 14)
    for (const page of [5, 18]) {
      for (let row = 0; row < 5; row++) {
        box(brush, '#4B6BE0', page, 5 + row * 2, 2, 1)
        box(brush, '#A9A0B0', page + 3, 5 + row * 2, 5, 1)
      }
    }
    line(brush, '#C7A878', 30, 12, 27, 30)
    box(brush, YELLOW, 26, 29, 2, 6)
  })
}

/** Two umbrellas, and half a wardrobe: 34 by 52. */
export function paintLostProperty() {
  return picture(34, 54, (brush) => {
    shade(brush, 0, 50, 34, 4)
    outlined(brush, '#A2683A', 12, 2, 20, 50)
    box(brush, '#B87A52', 13, 3, 18, 2)
    outlined(brush, '#8A5A3C', 15, 8, 14, 40)
    box(brush, YELLOW, 16, 28, 2, 4)
    // The other half was sawn off, and somebody has it.
    for (let tooth = 0; tooth < 12; tooth++)
      box(brush, '#E3B878', 31, 3 + tooth * 4, 2, 2)
    for (const [x, colour, lean] of [[2, CORAL, 3], [8, '#4B6BE0', 1]] as const) {
      line(brush, PLUM, x + lean, 18, x, 50, 5)
      line(brush, colour, x + lean + 1, 22, x + 1, 49, 3)
      outlined(brush, '#7A4A33', x + lean, 14, 5, 6)
    }
    outlined(brush, CREAM, 17, 14, 10, 7)
    writeMiddle(brush, '?', 17, 15, 11, PLUM)
  })
}

/** On a small table, 26 by 50. Still, with an egg in the horn, or going round, and playing. */
export function paintGramophone(look: string) {
  const [state, frame] = look.split('/')
  const isGoing = state === 'going'
  return picture(28, 52, (brush) => {
    shade(brush, 1, 48, 24, 4)
    for (const leg of [3, 19])
      outlined(brush, '#7A4A33', leg, 36, 4, 14)
    outlined(brush, '#A2683A', 1, 28, 24, 10)
    box(brush, '#B87A52', 2, 29, 22, 1)
    roundThing(brush, '#3A3458', 2, 22, 22, 8)
    roundThing(brush, CORAL, 9, 24, 8, 4)
    if (isGoing)
      box(brush, '#9C94C0', [4, 12, 19, 12][Number(frame)]!, [25, 23, 25, 28][Number(frame)]!, 3, 1)
    else
      box(brush, '#9C94C0', 5, 25, 3, 1)
    // The horn.
    line(brush, PLUM, 20, 24, 19, 14, 4)
    line(brush, '#E9B13F', 21, 24, 20, 14, 2)
    roundThing(brush, '#E9B13F', 4, 0, 20, 17)
    oval(brush, '#8A661A', 7, 3, 14, 11)
    if (isGoing) {
      const up = Number(frame) % 2
      for (const [x, y] of [[1, 6], [25, 2]] as const) {
        box(brush, PLUM, x, y - up, 1, 6)
        box(brush, PLUM, x - 1, y + 5 - up, 2, 2)
      }
      return
    }
    // Twigs, and an egg.
    line(brush, '#A9803E', 8, 12, 20, 11, 2)
    oval(brush, '#A9D6E8', 11, 7, 6, 6)
    box(brush, '#FFFFFF', 12, 8, 2, 1)
  })
}

const WOOLS = ['#8E5BB0', TEAL, CORAL, YELLOW, '#8FA3E8', '#F093B4']

/** Six bobbins in a basket, 36 by 30. Sticks with the wool sliding off, and one length that has gone to live somewhere else. */
export function paintBobbins(look: string) {
  const isMended = look === 'mended'
  return picture(38, 34, (brush) => {
    shade(brush, 1, 29, 34, 4)
    WOOLS.forEach((colour, bobbin) => {
      const x = 2 + bobbin * 5 + (bobbin > 2 ? 1 : 0)
      const y = bobbin % 2 * 3
      box(brush, PLUM, x + 1, y, 3, 20)
      box(brush, '#E3B878', x + 2, y + 1, 1, 18)
      if (isMended) {
        outlined(brush, colour, x, y + 4, 5, 11)
        box(brush, 'rgba(255, 255, 255, 0.35)', x + 1, y + 6, 3, 1)
        box(brush, 'rgba(255, 255, 255, 0.35)', x + 1, y + 10, 3, 1)
        outlined(brush, CREAM, x - 1, y + 2, 7, 3)
      }
      else {
        outlined(brush, colour, x + bobbin % 2, y + 12, 5, 7)
      }
    })
    outlined(brush, '#C99A5B', 1, 17, 34, 13)
    for (let weave = 0; weave < 11; weave++) {
      box(brush, '#A2683A', 2 + weave * 3, 19, 1, 10)
      box(brush, '#E3B878', 3 + weave * 3, 20 + weave % 2 * 4, 2, 2)
    }
    if (isMended)
      return
    for (let along = 0; along < 26; along++)
      box(brush, '#48B06E', 11 + along, 30 + Math.round(Math.sin(along / 3) * 1.6), 1, 1)
  })
}

/**
 * The loom, 66 by 58. `broken/flag`, or `mended` or `going`, with what is coming off it, and which of two ways the threads
 * are open.
 */
export function paintLoom(look: string) {
  const [state, cloth, frame] = look.split('/')
  const isMended = state !== 'broken'
  const up = Number(frame ?? 0)
  return picture(68, 60, (brush) => {
    shade(brush, 0, 56, 66, 4)
    for (const post of [0, 59])
      outlined(brush, '#A2683A', post, 2, 7, 55)
    outlined(brush, '#B87A52', 0, 0, 66, 6)
    box(brush, '#D6995E', 1, 1, 64, 1)
    // The threads, down from the beam at the top to the one at the front.
    outlined(brush, '#C99A5B', 7, 9, 52, 5)
    for (let thread = 9; thread < 58; thread += 2) {
      const sags = !isMended && thread % 6 === 1 ? 3 : 0
      line(brush, WOOLS[Math.floor(thread / 9) % 6]!, thread, 14, thread, 36 - sags)
    }
    // Two frames that take it in turns, and the reed with all the teeth.
    outlined(brush, '#E3B878', 7, 17 + (isMended ? up * 3 : 4), 52, 3)
    outlined(brush, '#E3B878', 7, 24 - (isMended ? up * 3 : -1), 52, 3)
    if (isMended) {
      outlined(brush, '#F0EAFA', 6, 29 + up * 2, 54, 6)
      for (let tooth = 8; tooth < 58; tooth += 3)
        box(brush, '#8E99A6', tooth, 30 + up * 2, 1, 4)
    }
    const isScarf = cloth === 'scarf'
    outlined(brush, isScarf ? '#8E5BB0' : TEAL, isScarf ? 20 : 9, 36, isScarf ? 26 : 48, isMended ? 15 : 7)
    if (isScarf) {
      for (const stripe of [39, 45])
        box(brush, YELLOW, 21, stripe, 24, 2)
    }
    else {
      box(brush, YELLOW, 10, 37, 46, 2)
      if (isMended) {
        for (const post of [24, 40])
          box(brush, CREAM, post, 40, 2, 9)
        line(brush, CREAM, 26, 43, 36, 45, 2)
      }
    }
    outlined(brush, '#A2683A', 5, 50, 56, 6)
    // The pedal.
    outlined(brush, '#7A4A33', 25, isMended ? 53 + up : 56, 16, 4)
    gear(brush, 61, 24, 6, 8, up * Math.PI / 8, isMended ? '#F0EAFA' : '#7D74A8')
    if (!isMended)
      line(brush, PLUM, 57, 20, 65, 28, 2)
    else
      gear(brush, 61, 34, 4, 6, -up * Math.PI / 6, YELLOW)
  })
}

/** A pond, in five hundred pieces, and it is all pond: 36 by 32. Done at the edges, or nearly done, with jam on. */
export function paintJigsaw(isNearlyDone: boolean) {
  return picture(36, 34, (brush) => {
    brush.drawImage(paintTable({ wide: 34, deep: 20, tone: 'chestnut' }), 0, 2)
    outlined(brush, '#8A5A3C', 3, 3, 28, 17)
    for (let piece = 0; piece < 48; piece++) {
      const [column, row] = [piece % 8, Math.floor(piece / 8)]
      const isEdge = column === 0 || column === 7 || row === 0 || row === 4
      if (row > 4 || (!isEdge && !(isNearlyDone ? scatter(piece, 1, 503) > 0.12 : scatter(piece, 1, 503) > 0.86)))
        continue
      box(brush, scatter(piece, 2, 503) > 0.5 ? '#55A5A2' : '#3E8C8E', 4 + column * 3 + Math.floor(column / 3), 4 + row * 3, 3, 2)
    }
    if (isNearlyDone) {
      box(brush, '#B23F3A', 20, 11, 3, 2)
    }
    else {
      for (const [x, y] of [[5, 21], [27, 20], [13, 12], [20, 9]] as const)
        box(brush, '#8FCFD0', x, y, 3, 2)
    }
  })
}

/** A pot-bellied stove with its door open a crack, 24 by 50. `glow` is one of two. */
export function paintHouseStove(glow: number) {
  return picture(24, 60, (brush) => {
    shade(brush, 1, 56, 22, 4)
    outlined(brush, '#3A3458', 9, 0, 6, 24)
    box(brush, '#5A5280', 10, 0, 1, 23)
    outlined(brush, '#5A5280', 1, 20, 22, 5)
    box(brush, '#7D74A8', 2, 21, 20, 1)
    roundThing(brush, '#5A5280', 1, 23, 22, 28)
    box(brush, '#7D74A8', 4, 28, 2, 14)
    outlined(brush, '#2F2848', 6, 33, 12, 10)
    box(brush, glow ? '#FFBE5B' : '#E8641C', 8, 37, 8, 5)
    box(brush, glow ? '#FFF3C4' : '#FFBE5B', 10 + glow, 39, 4, 3)
    for (const foot of [3, 17])
      outlined(brush, '#3A3458', foot, 49, 4, 8)
    // The bit of wool that never came out from under it.
    line(brush, '#48B06E', 8, 56, 16, 57)
  })
}

/** Balls of it, sorted by colour, in a very big bowl: 34 by 24. */
export function paintWool() {
  return picture(36, 28, (brush) => {
    shade(brush, 1, 24, 32, 4)
    for (const [x, y, colour] of [[4, 5, '#8E5BB0'], [13, 1, CORAL], [22, 5, TEAL], [9, 8, YELLOW], [18, 8, '#F093B4'], [1, 11, '#8FA3E8'], [25, 11, '#48B06E']] as const) {
      roundThing(brush, colour, x, y, 10, 10)
      line(brush, 'rgba(255, 255, 255, 0.5)', x + 2, y + 4, x + 6, y + 2)
      line(brush, 'rgba(32, 18, 58, 0.3)', x + 3, y + 7, x + 8, y + 5)
    }
    outlined(brush, '#C99A5B', 1, 14, 33, 11)
    box(brush, '#E3B878', 2, 15, 31, 2)
    for (let weave = 4; weave < 32; weave += 4)
      box(brush, '#A2683A', weave, 18, 1, 6)
  })
}

/** A spare one, and a spare spare one: 14 by 56. */
export function paintSpareOars() {
  return picture(16, 58, (brush) => {
    shade(brush, 1, 55, 14, 3)
    for (const [x, lean] of [[2, 1], [8, 3]] as const) {
      line(brush, PLUM, x + lean, 1, x, 40, 4)
      line(brush, '#C99A5B', x + lean + 1, 2, x + 1, 40, 2)
      outlined(brush, '#C99A5B', x - 1, 38, 7, 18)
      box(brush, x === 2 ? CORAL : '#4B6BE0', x, 44, 5, 3)
    }
  })
}
