import type { Brush } from '../paint'
import { TONES } from '../kit/colours'
import { line, oval, roundThing } from '../kit/shapes'
import { kettle } from '../kitchen'
import { box, CORAL, CREAM, outlined, picture, PLUM, stamp, YELLOW } from '../paint'

/** What goes wrong in your kitchen: the kettle, the front door, the cat flap and the airer, before you have been at them and after. */

const STEAM = 'rgba(255, 255, 255, 0.75)'
const THIN_STEAM = 'rgba(255, 255, 255, 0.4)'

/** A note on its way up. */
function note(brush: Brush, colour: string, x: number, y: number) {
  box(brush, colour, x + 2, y, 1, 5)
  box(brush, colour, x + 3, y, 2, 1)
  box(brush, colour, x + 4, y + 1, 1, 1)
  box(brush, colour, x, y + 4, 3, 2)
}

export type Kettle = 'broken' | 'broken-up' | 'mended' | 'sings' | 'sings-on'
export const KETTLE = { width: 26, height: 32 } as const

/** Over the one on the counter. With no knob it has a cork, and the cork goes up and down. With one, it sings now and then. */
export function paintKettleLid(look: Kettle) {
  return picture(KETTLE.width, KETTLE.height, (brush) => {
    const [x, y] = [2, 20]
    kettle(brush, x, y)
    if (look.startsWith('broken')) {
      const up = look === 'broken-up' ? 1 : 0
      if (up) {
        box(brush, PLUM, x + 4, y + 2, 6, 1)
        box(brush, STEAM, x + 3, y + 3, 8, 1)
        box(brush, STEAM, x, y + 1, 3, 2)
        box(brush, STEAM, x + 11, y + 1, 3, 2)
        box(brush, THIN_STEAM, x - 2, y - 2, 3, 3)
        box(brush, THIN_STEAM, x + 13, y - 2, 3, 3)
      }
      box(brush, '#E2B07A', x + 6, y + 1 - up, 2, 2)
      box(brush, '#A2683A', x + 8, y + 1 - up, 1, 2)
      for (const [across, down, size] of [[6, -5, 3], [4, -10, 4], [8, -15, 3]] as const)
        box(brush, down < -8 ? THIN_STEAM : STEAM, x + across + up * 2, y + down, size, size)
      return
    }
    // The knob, which is the brightest thing in the kitchen.
    box(brush, PLUM, x + 5, y - 2, 4, 1)
    box(brush, PLUM, x + 4, y - 1, 1, 3)
    box(brush, PLUM, x + 9, y - 1, 1, 3)
    box(brush, '#48BDAA', x + 5, y - 1, 4, 3)
    box(brush, '#48D29A', x + 5, y - 1, 2, 1)
    if (look === 'mended') {
      box(brush, THIN_STEAM, x + 15, y + 1, 2, 2)
      return
    }
    const on = look === 'sings-on' ? 1 : 0
    for (const [across, down, size] of [[15, 0, 3], [17, -5, 4], [15, -11, 3]] as const)
      box(brush, down < -4 ? THIN_STEAM : STEAM, x + across, y + down - on, size, size)
    note(brush, '#1E7470', x - 1, y - 11 - on * 2)
    note(brush, '#B23F3A', x + 8, y - 17 + on * 2)
  })
}

export type DoorStop = 'broken' | 'broken-bang' | 'mended'
export const DOOR_STOP = { width: 28, height: 24 } as const

/** The wall beside the front door, which has had enough of the handle, and what is on the floor to stop it. */
export function paintDoorStop(look: DoorStop) {
  return picture(DOOR_STOP.width, DOOR_STOP.height, (brush) => {
    // The dent, down to the plaster, and the cracks on their way out of it.
    for (const [toX, toY] of [[10, 13], [26, 14], [11, 23], [25, 22]] as const)
      line(brush, '#2F1A1C', 18, 18, toX, toY)
    stamp(brush, [
      '..ww.WW...',
      '.wWWWWWWw.',
      'wWWkkkWWWw',
      '.WkKKKkWWw',
      'wWkKnKKkW.',
      'wWWkKKkWWw',
      '.wWWkkWWw.',
      '...WWW.w..',
    ], { w: '#8A5A3C', W: '#E7D7B4', k: '#B9A98F', K: '#43261F', n: '#7A4A33' }, 13, 14)
    if (look === 'mended') {
      // Better, with a sticking plaster on it.
      for (let step = 0; step < 8; step++) {
        box(brush, '#C98B56', 14 + step, 13 + step, 4, 1)
        box(brush, '#F0C08F', 14 + step, 14 + step, 3, 1)
      }
      box(brush, '#FFF3DC', 17, 16, 3, 3)
      // A wedge, the thick end against the door.
      stamp(brush, [
        '..........KK',
        '.......KKKPK',
        '....KKKPPPRK',
        '.KKKPPPRRRRK',
        'KPPRRRRRRRrK',
        'KKKKKKKKKKKK',
      ], { K: PLUM, P: '#FFE09A', R: YELLOW, r: '#C98622' }, 1, 6)
      return
    }
    // A slipper, on duty.
    stamp(brush, [
      '......KKKKK.',
      '..KKKKQQQQqK',
      '.KWWWKQQQQqK',
      'KWnnnWQQQQqK',
      'KQQQQQQQQqqK',
      '.KKKKKKKKKK.',
    ], { K: PLUM, Q: '#7F95CC', q: '#41538A', W: '#FFF3DC', n: '#D8C9AC' }, look === 'broken-bang' ? 3 : 1, 5)
    if (look === 'broken-bang') {
      for (const [fromX, fromY, toX, toY] of [[13, 10, 11, 6], [18, 9, 18, 4], [23, 11, 26, 7], [25, 15, 27, 14]] as const)
        line(brush, CREAM, fromX, fromY, toX, toY)
    }
  })
}

export type CatFlap = 'broken' | 'broken-blink' | 'mended' | 'swings-in' | 'swings-out'
export const CAT_FLAP = { width: 21, height: 25 } as const

/** At the bottom of the wall. Off its hinge there is a cat behind it, reading the situation. */
export function paintCatFlap(look: CatFlap) {
  const { cream, teal } = TONES
  return picture(CAT_FLAP.width, CAT_FLAP.height, (brush) => {
    outlined(brush, cream.main, 1, 1, 18, 21)
    box(brush, cream.shade, 2, 19, 16, 2)
    outlined(brush, '#2F2036', 3, 4, 14, 15)
    if (look.startsWith('broken')) {
      // Ears, and what is between them.
      stamp(brush, [
        '.O....O.',
        'OOo..OOo',
        'OOOOOOOo',
        'OEEOOEEo',
        'OEnOOEno',
        'OOOKKOOo',
      ], { O: '#C07A30', o: '#8F5517', E: look === 'broken' ? '#FFE08A' : '#8F5517', n: PLUM, K: PLUM }, 7, 5)
      // The flap, leaning on the hole it came out of.
      for (let row = 0; row < 13; row++) {
        const x = 1 + Math.floor((12 - row) / 3)
        box(brush, PLUM, x, 11 + row, 13, 1)
        if (row > 0 && row < 12)
          box(brush, row < 3 ? teal.light : row > 9 ? teal.shade : teal.main, x + 1, 11 + row, 11, 1)
      }
      outlined(brush, '#A9D6E8', 5, 15, 7, 5)
      return
    }
    const tall = look === 'mended' ? 13 : look === 'swings-in' ? 9 : 7
    const wider = look === 'swings-out' ? 1 : 0
    box(brush, PLUM, 4 - wider, 6, 12 + wider * 2, tall)
    box(brush, teal.main, 4 - wider, 6, 12 + wider * 2, tall - 1)
    box(brush, look === 'swings-in' ? teal.shade : teal.light, 4 - wider, 6, 12 + wider * 2, 1)
    outlined(brush, '#A9D6E8', 6, 8, 8, Math.max(3, tall - 6))
    // What you made, along the top.
    box(brush, PLUM, 3, 3, 14, 4)
    box(brush, CORAL, 4, 4, 12, 2)
    for (const knuckle of [7, 12])
      box(brush, '#B23F3A', knuckle, 4, 1, 2)
  })
}

export type Airer = 'broken' | 'broken-drip' | 'up' | 'mended' | 'mended-drip'
export const AIRER = { up: { width: 58, height: 32 }, down: { width: 58, height: 104 } } as const

const WOOL = {
  coral: { main: CORAL, dark: '#B23F3A' },
  teal: { main: '#48BDAA', dark: '#1E7470' },
  blue: { main: '#7F95CC', dark: '#41538A' },
  yellow: { main: YELLOW, dark: '#C98622' },
  cream: { main: '#FFF3DC', dark: '#D8C9AC' },
} as const

function sock(brush: Brush, wool: keyof typeof WOOL, x: number, y: number) {
  const { main, dark } = WOOL[wool]
  stamp(brush, ['KKKKK.', 'KWWWK.', 'KRRRK.', 'KRRRK.', 'KRRRKK', 'KRRRRK', 'KrrrrK', '.KKKK.'], { K: PLUM, W: '#FFFFFF', R: main, r: dark }, x, y)
}

function vest(brush: Brush, wool: keyof typeof WOOL, x: number, y: number) {
  const { main, dark } = WOOL[wool]
  stamp(brush, ['KKK...KKK', 'KRRK.KRRK', 'KRRRKRRRK', '.KRRRRRK.', '.KRRRRRK.', '.KRRRRRK.', '.KRRRRRK.', '.KrrrrrK.', '.KKKKKKK.'], { K: PLUM, R: main, r: dark }, x, y)
}

/** One long slat from one end to the other, with a line round it. */
function slat(brush: Brush, fromX: number, fromY: number, toX: number, toY: number) {
  line(brush, PLUM, fromX, fromY - 1, toX, toY - 1, 4)
  line(brush, '#D6995E', fromX + 1, fromY, toX - 1, toY, 2)
  line(brush, '#E9B479', fromX + 1, fromY, toX - 1, toY)
}

const drop = (brush: Brush, x: number, y: number) => box(brush, '#6FC1DA', x, y, 2, 3)

/** Slats on two ropes over the kitchen table. Up out of the way it is good for a week’s washing. Down at one end, the washing is good for nobody. */
export function paintAirer(look: Airer) {
  const isDown = look.startsWith('broken')
  const { width, height } = isDown ? AIRER.down : AIRER.up
  return picture(width, height, (brush) => {
    // The ropes come out of the ceiling, one at each end.
    if (!isDown) {
      for (const rope of [8, 48])
        box(brush, '#C9B78E', rope, 0, 2, 6)
      for (const y of [6, 11])
        slat(brush, 3, y, 53, y)
      sock(brush, 'coral', 8, 14)
      vest(brush, 'cream', 16, 14)
      sock(brush, 'blue', 28, 14)
      sock(brush, 'yellow', 36, 14)
      if (look !== 'up') {
        // The little box on the end, with the wheels in it, in the colour you made them.
        outlined(brush, '#8C95A8', 44, 1, 12, 14)
        roundThing(brush, CORAL, 45, 2, 7, 7)
        roundThing(brush, YELLOW, 48, 7, 7, 7)
        box(brush, PLUM, 48, 5, 1, 1)
        box(brush, PLUM, 51, 10, 1, 1)
      }
      if (look === 'mended-drip')
        drop(brush, 19, 27)
      return
    }
    box(brush, '#C9B78E', 8, 0, 2, 58)
    // This one has run right through its wheels.
    for (let step = 0; step <= 30; step++)
      box(brush, '#C9B78E', 48 + Math.round(Math.sin(step / 4) * 2), step * 2, 2, 2)
    outlined(brush, '#8C95A8', 44, 0, 12, 11)
    box(brush, '#2F2036', 46, 2, 8, 7)
    box(brush, '#C9CED8', 48, 5, 1, 1)
    box(brush, '#C9CED8', 51, 5, 1, 1)
    for (const across of [0, 7])
      slat(brush, 3 + across, 60 - across, 37 + across, 92 - across)
    for (const [x, y] of [[4, 53], [36, 86]] as const)
      line(brush, '#8C95A8', x, y + 7, x + 7, y, 2)
    sock(brush, 'coral', 6, 62)
    vest(brush, 'cream', 13, 69)
    sock(brush, 'yellow', 24, 80)
    // And one in the butter.
    oval(brush, PLUM, 31, 95, 21, 9)
    oval(brush, '#F0EAFA', 32, 96, 19, 7)
    box(brush, '#FFE08A', 36, 96, 11, 4)
    box(brush, '#E9B13F', 36, 99, 11, 1)
    sock(brush, 'blue', 40, 89)
    if (look === 'broken-drip')
      drop(brush, 9, 74)
  })
}

export const IRONING_BOARD = { width: 16, height: 46 } as const

/** Folded up against the wall, where it has been since you moved in. Nobody has looked behind it. */
export function paintIroningBoard() {
  return picture(IRONING_BOARD.width, IRONING_BOARD.height, (brush) => {
    for (const leg of [3, 11])
      box(brush, '#8C95A8', leg, 38, 2, 8)
    for (let row = 0; row < 41; row++) {
      const inset = row < 8 ? Math.round(6 * (1 - row / 8) ** 2) : 0
      box(brush, PLUM, inset, row, 16 - inset * 2, 1)
      if (row > 0 && row < 40)
        box(brush, '#8FD6CC', inset + 1, row, 14 - inset * 2, 1)
    }
    for (const [x, y] of [[7, 5], [3, 11], [11, 13], [7, 19], [3, 26], [11, 29], [7, 35]] as const) {
      box(brush, '#FFF3DC', x - 1, y, 3, 1)
      box(brush, '#FFF3DC', x, y - 1, 1, 3)
      box(brush, YELLOW, x, y, 1, 1)
    }
    box(brush, '#48BDAA', 14, 9, 1, 30)
  })
}
