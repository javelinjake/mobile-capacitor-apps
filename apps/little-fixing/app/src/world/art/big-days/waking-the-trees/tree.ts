import type { wakingGame } from '@ld/little-fixing-core'
import type { Brush } from '../../paint'
import type { Shape } from './limbs'
import { SNOW } from '../../kit/months'
import { line, oval, roundThing } from '../../kit/shapes'
import { box, CORAL, CREAM, outlined, picture, PLUM, scatter, YELLOW } from '../../paint'
import { grow, paintLimbs } from './limbs'

/** The three trees of an evening, as big as they look when it is dark and you are stood under one. */

type TreeId = wakingGame.TreeId
export type TreeState = 'asleep' | 'awake' | 'lies-in'

/** Its foot is in the middle of the bottom row, and the crown can go off the top of a low picture. */
export const TREE = { width: 224, height: 192, foot: 188 }
const MIDDLE = TREE.width / 2
/** Where the lantern hangs from: how far to the right of the middle, and how far up from the foot. */
export const LANTERN = { x: 34, small: 62, old: 66 }

const SHAPES: Record<TreeId, Shape> = {
  'slack-ma-girdle': { trunk: 32, thick: 17, reach: 27, forks: 3, spread: 0.72, salt: 3 },
  'peasgoods-nonsuch': { trunk: 30, thick: 19, reach: 26, forks: 3, spread: 0.8, salt: 11 },
  'catshead': { trunk: 31, thick: 18, reach: 26, forks: 3, spread: 0.66, salt: 23 },
  'pigs-snout': { trunk: 28, thick: 20, reach: 24, forks: 3, spread: 0.84, salt: 31 },
  'ten-commandments': { trunk: 36, thick: 16, reach: 27, forks: 3, spread: 0.52, salt: 43 },
  'hoary-morning': { trunk: 32, thick: 17, reach: 27, forks: 3, spread: 0.88, salt: 57 },
  'sops-in-wine': { trunk: 30, thick: 19, reach: 25, forks: 3, spread: 0.74, salt: 61 },
  'knobby-russet': { trunk: 31, thick: 18, reach: 26, forks: 3, spread: 0.78, salt: 73 },
  'bramley': { trunk: 50, thick: 30, reach: 40, forks: 4, spread: 0.7, salt: 87 },
}

const BARK = '#8A5A3E'
const HOLLOW = '#5F3A2B'

/** A knot in the bark that happens to look like an eye, shut or open. */
function eye(brush: Brush, x: number, y: number, isOpen: boolean, colour = '#6E4A2E') {
  roundThing(brush, isOpen ? CREAM : BARK, x - 3, y - 3, 7, 7)
  if (isOpen) {
    box(brush, colour, x - 1, y - 1, 3, 3)
    box(brush, PLUM, x, y - 1, 1, 3)
    box(brush, '#FFFFFF', x - 1, y - 1, 1, 1)
    return
  }
  box(brush, BARK, x - 2, y - 3, 5, 3)
  box(brush, PLUM, x - 2, y, 1, 1)
  box(brush, PLUM, x - 1, y + 1, 3, 1)
  box(brush, PLUM, x + 2, y, 1, 1)
}

type Face = (brush: Brush, y: number, isOpen: boolean) => void

/** The mouth most of them have: a crack in the bark, a bit longer once they are awake. */
function crack(brush: Brush, y: number, isOpen: boolean) {
  if (!isOpen)
    return box(brush, PLUM, MIDDLE - 1, y, 3, 1)
  box(brush, PLUM, MIDDLE - 3, y - 1, 1, 1)
  box(brush, PLUM, MIDDLE - 2, y, 5, 1)
  box(brush, PLUM, MIDDLE + 3, y - 1, 1, 1)
}

function eyes(apart: number, colour?: string): Face {
  return (brush, y, isOpen) => {
    eye(brush, MIDDLE - apart, y, isOpen, colour)
    eye(brush, MIDDLE + apart, y, isOpen, colour)
  }
}

/** What gives each of them away. */
const FACES: Record<TreeId, Face> = {
  // Its string has come undone, and nobody likes to say.
  'slack-ma-girdle': (brush, y, isOpen) => {
    eyes(4)(brush, y, isOpen)
    crack(brush, y + 7, isOpen)
    line(brush, CORAL, MIDDLE - 9, y + 12, MIDDLE + 9, y + 15, 2)
    line(brush, CORAL, MIDDLE + 5, y + 15, MIDDLE + 7, y + 22, 1)
    line(brush, CORAL, MIDDLE + 3, y + 15, MIDDLE + 3, y + 20, 1)
  },
  // It came by post, and it is still surprised.
  'peasgoods-nonsuch': (brush, y, isOpen) => {
    eyes(4, '#3B6E9E')(brush, y, isOpen)
    roundThing(brush, HOLLOW, MIDDLE - 2, y + 5, isOpen ? 6 : 4, isOpen ? 6 : 4)
    outlined(brush, CREAM, MIDDLE - 7, y + 13, 14, 8)
    box(brush, CORAL, MIDDLE + 2, y + 14, 3, 3)
    box(brush, '#98A1B3', MIDDLE - 5, y + 15, 5, 1)
    box(brush, '#98A1B3', MIDDLE - 5, y + 17, 4, 1)
  },
  'catshead': (brush, y, isOpen) => {
    for (const side of [-1, 1]) {
      line(brush, PLUM, MIDDLE + side * 8, y - 6, MIDDLE + side * 9, y - 13, 3)
      line(brush, BARK, MIDDLE + side * 8 + 1, y - 6, MIDDLE + side * 9 + 1, y - 11, 1)
      for (const [out, down] of [[6, 5], [7, 7]] as const)
        line(brush, PLUM, MIDDLE + side * out, y + down, MIDDLE + side * (out + 6), y + down + (down - 6), 1)
    }
    eyes(4, '#58B07A')(brush, y, isOpen)
    box(brush, PLUM, MIDDLE - 1, y + 5, 3, 2)
    crack(brush, y + 8, isOpen)
  },
  'pigs-snout': (brush, y, isOpen) => {
    eyes(5)(brush, y - 1, isOpen)
    roundThing(brush, '#C98A78', MIDDLE - 5, y + 4, 11, 8)
    box(brush, PLUM, MIDDLE - 2, y + 7, 2, 2)
    box(brush, PLUM, MIDDLE + 2, y + 7, 2, 2)
  },
  'ten-commandments': (brush, y, isOpen) => {
    eyes(4)(brush, y, isOpen)
    box(brush, PLUM, MIDDLE - 7, y - 5, 6, 1)
    box(brush, PLUM, MIDDLE + 2, y - 5, 6, 1)
    box(brush, PLUM, MIDDLE - 3, y + 7, 7, 1)
  },
  'hoary-morning': (brush, y, isOpen) => {
    eyes(4)(brush, y, isOpen)
    for (const side of [-4, 4]) {
      box(brush, HOLLOW, MIDDLE + side - 2, y + 4, 5, 1)
      box(brush, HOLLOW, MIDDLE + side - 1, y + 6, 3, 1)
    }
    box(brush, PLUM, MIDDLE - 2, y + 10, 5, 1)
  },
  'sops-in-wine': (brush, y, isOpen) => {
    eyes(4)(brush, y, isOpen)
    oval(brush, '#D9705F', MIDDLE - 9, y + 4, 5, 4)
    oval(brush, '#D9705F', MIDDLE + 5, y + 4, 5, 4)
    crack(brush, y + 8, isOpen)
  },
  // Only ever half awake. It has that in common with somebody.
  'knobby-russet': (brush, y, isOpen) => {
    eyes(4)(brush, y, isOpen)
    if (isOpen)
      box(brush, BARK, MIDDLE + 2, y - 2, 5, 2)
    for (const [x, down] of [[-10, -4], [8, 4], [-10, 8], [6, 14], [-7, 17]] as const)
      roundThing(brush, '#A8744C', MIDDLE + x, y + down, 5, 5)
    roundThing(brush, HOLLOW, MIDDLE - 1, y + 6, 4, isOpen ? 5 : 3)
  },
  'bramley': (brush, y, isOpen) => {
    eyes(7)(brush, y, isOpen)
    for (const side of [-1, 1]) {
      line(brush, SNOW.face, MIDDLE + side * 4, y - (isOpen ? 9 : 6), MIDDLE + side * 11, y - (isOpen ? 7 : 5), 2)
      line(brush, HOLLOW, MIDDLE + side * 11, y + 5, MIDDLE + side * 9, y + 9, 1)
    }
    roundThing(brush, BARK, MIDDLE - 2, y + 3, 5, 6)
    box(brush, PLUM, MIDDLE - 5, y + 13, 11, 1)
    if (isOpen) {
      box(brush, PLUM, MIDDLE - 7, y + 11, 2, 2)
      box(brush, PLUM, MIDDLE + 6, y + 11, 2, 2)
    }
  },
}

/** Half a barrel with hoops on, 44 across. */
function tub(brush: Brush, foot: number) {
  outlined(brush, '#A2683A', MIDDLE - 19, foot - 16, 38, 17)
  for (let stave = -16; stave < 18; stave += 6)
    box(brush, '#7A4A33', MIDDLE + stave, foot - 15, 1, 15)
  box(brush, '#C98A4E', MIDDLE - 18, foot - 15, 36, 1)
  box(brush, '#98A1B3', MIDDLE - 18, foot - 11, 36, 2)
  box(brush, '#98A1B3', MIDDLE - 18, foot - 4, 36, 2)
  outlined(brush, '#4A3028', MIDDLE - 21, foot - 19, 42, 5)
}

/** One of them, with everything on it but its lantern, which is lit and so goes over the dark. */
export function paintTree(id: TreeId, state: TreeState): HTMLCanvasElement {
  const isOld = id === 'bramley'
  const isAwake = state === 'awake'
  const foot = TREE.foot - (isOld ? 0 : 17)
  return picture(TREE.width, TREE.height, (brush) => {
    if (!isOld)
      tub(brush, TREE.foot)
    const grown = grow(MIDDLE, foot, SHAPES[id])
    paintLimbs(brush, grown, !isAwake)
    // One branch that goes straight out, for a lantern.
    const hook = TREE.foot - (isOld ? LANTERN.old : LANTERN.small)
    line(brush, PLUM, MIDDLE + 4, hook + 7, MIDDLE + LANTERN.x + 2, hook - 1, 4)
    line(brush, BARK, MIDDLE + 5, hook + 8, MIDDLE + LANTERN.x + 1, hook, 2)
    if (isAwake) {
      // Buds, already. They were only waiting to be asked.
      for (const [index, { x, y }] of grown.tips.entries()) {
        box(brush, PLUM, x - 1, y - 1, 3, 3)
        box(brush, scatter(index, 7, 3) > 0.45 ? '#A5DE8C' : '#FBC9DB', x, y - 1, 1, 2)
      }
    }
    else {
      oval(brush, SNOW.face, MIDDLE - 18, foot - 5, 36, 6)
      oval(brush, SNOW.top, MIDDLE - 16, foot - 5, 28, 3)
    }
    FACES[id](brush, foot - SHAPES[id].trunk + (isOld ? 18 : 12), isAwake)
  })
}

/** 11 by 17, hung by its ring. */
export function paintLantern(isLit: boolean): HTMLCanvasElement {
  return picture(11, 17, (brush) => {
    box(brush, PLUM, 4, 0, 3, 1)
    box(brush, PLUM, 3, 1, 1, 2)
    box(brush, PLUM, 7, 1, 1, 2)
    outlined(brush, '#C99A5B', 2, 3, 7, 3)
    outlined(brush, isLit ? '#FFE9A8' : '#7C87A8', 0, 5, 11, 10)
    outlined(brush, '#C99A5B', 1, 14, 9, 3)
    box(brush, PLUM, 3, 6, 1, 8)
    box(brush, PLUM, 7, 6, 1, 8)
    if (!isLit)
      return
    box(brush, YELLOW, 4, 8, 3, 5)
    box(brush, '#FFFFFF', 5, 9, 1, 3)
  })
}
