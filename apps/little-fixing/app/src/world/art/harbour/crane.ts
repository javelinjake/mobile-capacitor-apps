import type { Brush } from '../paint'
import { line, roundThing } from '../kit/shapes'
import { box, CORAL, CREAM, outlined, picture, PLUM, shade, YELLOW } from '../paint'

/** The crane at the end of the old quay, 124 by 98: its mast is 26 along, and its arm goes out over the water to the right. */

const DARK = '#C98622'
const LIGHT = '#FFD877'
/** Along the arm: how far the crate can be from the picture's left. */
export const CRANE = { width: 124, height: 98, arm: 16 }

export function paintCrane(isMended: boolean) {
  return picture(CRANE.width, CRANE.height, (brush) => {
    shade(brush, 6, 94, 40, 4, 0.3)
    outlined(brush, '#33456E', 8, 84, 34, 13)
    box(brush, '#4F6FA8', 9, 85, 32, 2)
    for (const bolt of [12, 36])
      box(brush, '#8FAEDC', bolt, 91, 2, 2)
    mast(brush)
    arm(brush)
    cab(brush, isMended)
    if (isMended) {
      // What was in the crate, all this time.
      outlined(brush, '#C99A5B', 0, 82, 17, 15)
      box(brush, '#5B3426', 1, 83, 15, 3)
      for (const [x, y] of [[2, 77], [6, 75], [10, 78]] as const) {
        outlined(brush, '#FFFFFF', x, y, 6, 8)
        box(brush, '#8E8598', x + 2, y + 3, 2, 1)
      }
      outlined(brush, '#E3B878', 0, 85, 17, 6)
      outlined(brush, '#C99A5B', 0, 90, 17, 7)
    }
  })
}

function mast(brush: Brush) {
  outlined(brush, YELLOW, 20, 12, 12, 73)
  box(brush, LIGHT, 21, 13, 2, 71)
  box(brush, DARK, 28, 13, 3, 71)
  for (let y = 40; y < 82; y += 10) {
    box(brush, PLUM, 21, y, 10, 1)
    line(brush, DARK, 22, y + 9, 29, y + 1)
  }
}

/** The arm, with the weight that balances it at the left. */
function arm(brush: Brush) {
  line(brush, PLUM, 26, 2, 116, 14)
  line(brush, PLUM, 24, 2, 3, 14)
  outlined(brush, YELLOW, 22, 0, 7, 16)
  outlined(brush, YELLOW, 2, 13, 120, 9)
  box(brush, LIGHT, 3, 14, 118, 1)
  box(brush, DARK, 3, 19, 118, 2)
  for (let x = 38; x < 118; x += 9) {
    line(brush, DARK, x, 18, x + 4, 15)
    line(brush, DARK, x + 4, 15, x + 8, 18)
  }
  outlined(brush, '#33456E', 0, 12, 14, 15)
  box(brush, '#4F6FA8', 1, 13, 12, 2)
  outlined(brush, CORAL, 117, 13, 6, 9)
}

function cab(brush: Brush, isMended: boolean) {
  outlined(brush, '#33456E', 12, 22, 28, 22)
  box(brush, '#4F6FA8', 13, 23, 26, 2)
  outlined(brush, isMended ? '#A9D6E8' : '#5A6A8E', 20, 27, 17, 12)
  box(brush, isMended ? '#EAF8FA' : '#7383A6', 21, 28, 6, 4)
  if (isMended) {
    box(brush, CORAL, 15, 28, 3, 3)
    box(brush, '#5BE0A0', 15, 33, 3, 3)
  }
  else {
    // A form, stuck to the glass. It is about the crane.
    outlined(brush, '#FFFFFF', 26, 28, 9, 11)
    box(brush, CORAL, 28, 30, 5, 1)
    for (const row of [32, 34, 36])
      box(brush, '#8E8598', 28, row, row === 36 ? 3 : 5, 1)
    box(brush, '#7A4650', 15, 28, 3, 3)
  }
}

/** The cab's window after dark. */
export function craneLit(brush: Brush, x: number, y: number) {
  box(brush, '#FFD98A', x + 21, y + 28, 15, 10)
  box(brush, '#FFF3C4', x + 21, y + 28, 6, 4)
}

/** How long the cable can be, from the arm to the hook. */
export const CABLES = [22, 26, 30, 34, 38, 42] as const

/** The hook and its crate on a cable this long, 26 by 26 and the cable. The top is where it meets the arm. */
export function paintCrate(cable: number, lean: -1 | 0 | 1 = 0) {
  return picture(26, cable + 28, (brush) => {
    outlined(brush, '#33456E', 8, 0, 10, 5)
    line(brush, PLUM, 12, 4, 12 + lean, cable, 2)
    const x = 3 + lean * 2
    roundThing(brush, YELLOW, x + 6, cable - 2, 8, 8)
    // Four ropes, from the hook to the corners.
    line(brush, '#8A6B4A', x + 10, cable + 4, x + 1, cable + 11)
    line(brush, '#8A6B4A', x + 10, cable + 4, x + 18, cable + 11)
    outlined(brush, '#C99A5B', x, cable + 10, 20, 17)
    box(brush, '#E3B878', x + 1, cable + 11, 18, 2)
    for (const slat of [15, 20])
      box(brush, '#7A5531', x + 1, cable + slat, 18, 1)
    for (const side of [2, 15])
      box(brush, '#A2784A', x + side, cable + 13, 3, 13)
    outlined(brush, CREAM, x + 7, cable + 15, 7, 7)
    box(brush, CORAL, x + 10, cable + 16, 1, 3)
    box(brush, CORAL, x + 10, cable + 20, 1, 1)
  })
}
