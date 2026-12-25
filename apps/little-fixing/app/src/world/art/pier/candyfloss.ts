import type { Brush } from '../paint'
import { writeMiddle } from '../kit/letters'
import { oval, roundThing } from '../kit/shapes'
import { box, CREAM, outlined, picture, PLUM, scatter, shade, stamp, TEAL, YELLOW } from '../paint'

/** The candyfloss: a cart, a drum with or without a lid, and everything that has happened near it. */

const PINK = { light: '#FFD0E2', main: '#F79AC0', dark: '#D96A9A' }

/** The cart, 70 by 80. The parasol is over whoever is behind it. `frame` is 0 to 2, and the drum goes round. */
export function paintCart(hasGuard: boolean, frame: number) {
  return picture(70, 80, (brush) => {
    parasol(brush)
    brush.translate(0, -12)
    shade(brush, 2, 87, 54, 5, 0.28)
    drum(brush, hasGuard, frame)
    for (const x of [6, 36]) {
      roundThing(brush, '#7A4A33', x, 74, 16, 16)
      roundThing(brush, '#D9CFE8', x + 3, 77, 10, 10)
      roundThing(brush, YELLOW, x + 6, 80, 4, 4)
    }
    outlined(brush, PINK.main, 1, 58, 56, 22)
    box(brush, PINK.light, 2, 59, 54, 1)
    for (let stripe = 6; stripe < 54; stripe += 10)
      box(brush, '#FFF3DC', stripe, 60, 5, 19)
    outlined(brush, '#FFF3DC', 8, 63, 42, 11)
    writeMiddle(brush, 'floss', 8, 66, 42, '#C2406B')
    outlined(brush, '#D6995E', 0, 54, 58, 6)
    box(brush, '#F3CD95', 1, 55, 56, 1)
    if (hasGuard)
      sticks(brush)
  })
}

/** The sign on the front of it, and what is going round, for the dark. */
export function paintCartLit() {
  return picture(70, 80, (brush) => {
    writeMiddle(brush, 'floss', 8, 54, 42, '#FFE3EE')
    oval(brush, 'rgba(255, 208, 226, 0.8)', 12, 24, 13, 8)
  })
}

function parasol(brush: Brush) {
  box(brush, PLUM, 31, 14, 4, 30)
  box(brush, '#FFF3DC', 32, 14, 2, 30)
  for (let row = 0; row < 15; row++) {
    const half = Math.round(Math.sqrt(1 - ((14 - row) / 15) ** 2) * 26) + 1
    box(brush, PLUM, 28 - half - 1, 2 + row, half * 2 + 2, 1)
    for (let across = -half; across < half; across++)
      box(brush, Math.floor((across / half) * 3 + 6) % 2 === 0 ? PINK.main : '#FFF3DC', 28 + across, 2 + row, 1, 1)
  }
  for (let scallop = 0; scallop < 9; scallop++) {
    box(brush, PLUM, 1 + scallop * 6, 17, 6, 4)
    box(brush, scallop % 2 === 0 ? PINK.dark : '#E8D9C4', 2 + scallop * 6, 17, 4, 3)
  }
  roundThing(brush, YELLOW, 25, 0, 6, 5)
}

/** A steel bowl with pink going round in it. Without the guard, not much of it stays. */
function drum(brush: Brush, hasGuard: boolean, frame: number) {
  outlined(brush, '#C9CED8', 5, 44, 26, 11)
  box(brush, '#FFFFFF', 7, 46, 2, 8)
  box(brush, '#98A1B3', 26, 45, 4, 9)
  oval(brush, PLUM, 4, 40, 28, 8)
  oval(brush, '#E4EAF0', 5, 41, 26, 6)
  oval(brush, PINK.dark, 8, 42, 20, 4)
  for (let tuft = 0; tuft < 4; tuft++)
    box(brush, PINK.light, 10 + (tuft * 5 + frame * 2) % 17, 42 + tuft % 3, 3, 1)
  if (!hasGuard)
    return
  // The guard: clear, and doing exactly one job.
  for (let row = 0; row < 12; row++) {
    const half = Math.round(Math.sqrt(1 - ((11 - row) / 12) ** 2) * 13)
    box(brush, 'rgba(255, 255, 255, 0.42)', 18 - half, 31 + row, half * 2, 1)
    box(brush, '#8FA3C0', 18 - half - 1, 31 + row, 1, 1)
    box(brush, '#8FA3C0', 18 + half, 31 + row, 1, 1)
  }
  for (const [x, y, size] of [[10, 37, 7], [16, 35, 8], [20, 38, 6]] as const)
    oval(brush, x === 16 ? PINK.light : PINK.main, x + frame % 2, y, size, size - 1)
  box(brush, '#FFFFFF', 11, 34, 2, 4)
  outlined(brush, TEAL, 4, 42, 28, 4)
}

/** In a rack off the end, so you can see who is serving. It is just over the dog. */
function sticks(brush: Brush) {
  outlined(brush, '#D6995E', 52, 57, 17, 4)
  for (const [x, y] of [[51, 38], [59, 35]] as const) {
    box(brush, PLUM, x + 3, y + 9, 3, 12)
    box(brush, '#FFF3DC', x + 4, y + 9, 1, 12)
    roundThing(brush, PINK.main, x, y, 10, 12)
    oval(brush, PINK.light, x + 1, y + 1, 6, 6)
  }
}

/** What has come off it, on the planks: 128 by 56. */
export function paintPinkMess() {
  return picture(128, 56, (brush) => {
    for (let blob = 0; blob < 26; blob++) {
      const x = Math.floor(scatter(blob, 1, 733) * 116)
      const y = Math.floor(scatter(blob, 2, 733) * 48)
      const size = 3 + Math.floor(scatter(blob, 3, 733) * 7)
      oval(brush, PINK.main, x, y, size + 2, Math.ceil(size / 2) + 1)
      box(brush, PINK.light, x + 1, y + 1, Math.ceil(size / 2), 1)
    }
  })
}

/** On the wind, off it, and a long way off: 66 by 44. */
export function paintWisps(frame: number) {
  return picture(66, 44, (brush) => {
    for (let wisp = 0; wisp < 6; wisp++) {
      const along = ((wisp + frame / 4) / 6) % 1
      const x = Math.round(6 + along * 48)
      const y = Math.round(34 - Math.sin(along * Math.PI * 0.8) * 28 + (wisp % 2) * 5)
      const size = Math.round(9 - along * 5)
      oval(brush, PINK.main, x, y, size + 2, size)
      oval(brush, PINK.light, x + 1, y, size, size - 2)
    }
  })
}

const DOG = [
  '...KKKK........',
  '..KFFFFK.......',
  '.KDFFFFFK......',
  '.KDFEFFFFKK....',
  '.KDFFFFFFFNK...',
  '.KDDFFFFFFK....',
  '..KDFFFKKK..K..',
  '..KRRRRK...KFK.',
  '..KFFFFFK..KFK.',
  '.KFFFFFFFK.KFK.',
  '.KFFFFFFFFKFFK.',
  '.KFLFFFFFFFFK..',
  '.KFLFKFFFFFFK..',
  '.KFLFKFFKFFFK..',
  '.KFFKFFKFFFFK..',
  '.KKKKKKKKKKKK..',
]

/** Sitting, 15 by 18, and looking up at it. Two frames of tail. It was not always pink. */
export function paintDog(isPink: boolean, frame: number) {
  const coat = isPink ? { F: PINK.main, D: PINK.dark, L: PINK.light } : { F: '#E9CFA0', D: '#B98A58', L: CREAM }
  return mirroredDog(coat, frame, isPink)
}

function mirroredDog(coat: Record<string, string>, frame: number, isPink: boolean) {
  return picture(16, 19, (brush) => {
    shade(brush, 1, 15, 13, 4)
    // It faces the cart, which is to the left.
    brush.translate(16, 0)
    brush.scale(-1, 1)
    brush.translate(1, 1)
    const rows = frame % 2 === 0 ? DOG : DOG.map((row, index) => index > 5 && index < 10 ? `${row.slice(0, 10)}.${row.slice(10, 14)}` : row)
    stamp(brush, rows, { K: PLUM, E: PLUM, N: PLUM, R: '#4F6FD0', ...coat })
    if (!isPink) {
      // Nearly.
      box(brush, PINK.main, 4, 9, 2, 1)
      box(brush, PINK.main, 8, 11, 2, 1)
    }
  })
}
