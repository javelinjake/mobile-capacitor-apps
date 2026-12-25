import type { Brush } from '../paint'
import { paintSteam } from '../kit/cookery'
import { box, CORAL, CREAM, outlined, picture, PLUM, shade, TEAL, YELLOW } from '../paint'

/** What Bex asks you to mend in your own room, before and after: the printer that walks, and the shelf of jumpers. */

const TEA = '#8A5A3C'

/** Everything on the desk that has to put up with the printer, laid over the front of it. 46 by 30, the mug first. */
export function paintPrinterFeet(look: 'hard' | 'soft' | 'softer') {
  return picture(46, 30, (brush) => {
    if (look === 'hard')
      hardFeet(brush)
    else
      softFeet(brush, look === 'soft' ? 0 : 1)
  })
}

/** Four hard feet, and the marks they have made since it stood an inch to the right. The tea went first. */
function hardFeet(brush: Brush) {
  for (const foot of [12, 32]) {
    box(brush, PLUM, foot, 24, 4, 2)
    box(brush, '#7D74A8', foot + 1, 24, 2, 1)
  }
  for (const [x, y, long] of [[38, 12, 5], [39, 16, 5], [38, 20, 6], [39, 24, 4]] as const)
    box(brush, '#7A4A2B', x, y, long, 1)
  // A mug on its side, and what was in it.
  box(brush, TEA, 6, 26, 13, 2)
  box(brush, TEA, 13, 28, 3, 2)
  box(brush, '#B07A50', 11, 26, 5, 1)
  outlined(brush, TEAL, 0, 21, 9, 7)
  box(brush, '#5FD0C2', 1, 22, 7, 1)
  box(brush, PLUM, 7, 22, 2, 5)
  box(brush, TEA, 7, 23, 1, 3)
}

/** It stands on four fat rubber feet, and a mug can stand beside it. */
function softFeet(brush: Brush, frame: number) {
  for (const foot of [12, 32]) {
    outlined(brush, CORAL, foot, 22, 9, 5)
    box(brush, '#F78E7C', foot + 1, 23, 7, 1)
  }
  outlined(brush, TEAL, 0, 22, 4, 5)
  outlined(brush, TEAL, 2, 21, 7, 8)
  box(brush, TEA, 3, 22, 5, 1)
  box(brush, '#5FD0C2', 3, 24, 1, 4)
  brush.drawImage(paintSteam(frame), 2, 10)
}

/** The noise it makes on a hard desk, at each side of it. 38 by 16. */
export function paintRattle(frame: number) {
  return picture(38, 16, (brush) => {
    const out = frame % 2
    for (const [x, way] of [[3, -1], [34, 1]] as const) {
      for (const [y, long] of [[2, 2], [8, 3], [14, 2]] as const)
        box(brush, CREAM, x + way * out - (way < 0 ? long - 1 : 0), y, long, 1)
    }
  })
}

const JUMPERS = [CORAL, '#48BDAA', '#8FA3E8', YELLOW, '#F093B4', '#48B06E']

/** One jumper, folded, 9 by 4. */
function folded(brush: Brush, colour: string, x: number, y: number) {
  box(brush, colour, x, y, 9, 4)
  box(brush, 'rgba(255, 255, 255, 0.35)', x, y, 9, 1)
  shade(brush, x, y + 3, 9, 1, 0.34)
}

/** The cupboard with your room in it before you were, 32 by 56. Bex's jumpers never left. */
export function paintJumperCupboard(look: 'broken' | 'folded' | 'slipping' | 'slipped') {
  return picture(32, 56, (brush) => {
    shade(brush, 1, 52, 30, 4)
    outlined(brush, '#4F8FCB', 0, 0, 32, 54)
    box(brush, '#7DB2E0', 1, 1, 30, 2)
    box(brush, '#33669B', 1, 50, 30, 3)
    box(brush, PLUM, 3, 5, 26, 45)
    box(brush, '#43261F', 4, 6, 24, 43)
    shade(brush, 4, 6, 24, 3, 0.4)
    // The top shelf has never let anybody down. It has a hatbox on it.
    outlined(brush, CREAM, 8, 9, 14, 8)
    box(brush, '#F093B4', 9, 12, 12, 2)
    box(brush, '#D6995E', 4, 17, 24, 2)
    box(brush, '#7A4A2B', 4, 19, 24, 1)
    if (look === 'broken')
      letGo(brush)
    else
      levelShelf(brush, look === 'folded' ? 0 : look === 'slipping' ? 3 : 6)
  })
}

/** One peg out of four has held. */
function letGo(brush: Brush) {
  for (let across = 0; across < 24; across++) {
    const down = Math.floor(across * 0.72)
    box(brush, '#E9B479', 4 + across, 23 + down, 1, 1)
    box(brush, '#A2683A', 4 + across, 24 + down, 1, 2)
  }
  box(brush, PLUM, 5, 22, 2, 2)
  for (const y of [32, 42])
    box(brush, PLUM, 26, y, 2, 1)
  // Whatever was on it, where it stopped.
  for (const [x, y, wide, colour] of [[4, 45, 12, 0], [9, 42, 12, 3], [15, 44, 12, 2], [5, 41, 7, 1], [18, 40, 9, 4]] as const) {
    box(brush, JUMPERS[colour]!, x, y, wide, 49 - y)
    box(brush, 'rgba(255, 255, 255, 0.35)', x, y, wide, 1)
  }
  for (const x of [10, 17, 22])
    shade(brush, x, 45, 1, 4, 0.4)
}

/** Level, with everything folded. One sleeve does what it likes: `out` is how far it has got. */
function levelShelf(brush: Brush, out: number) {
  for (const [pile, x] of [5, 18].entries()) {
    for (let fold = 0; fold < 3; fold++)
      folded(brush, JUMPERS[(pile * 3 + fold) % 6]!, x, 31 - fold * 4)
  }
  box(brush, '#E9B479', 4, 35, 24, 1)
  box(brush, '#D6995E', 4, 36, 24, 1)
  box(brush, '#7A4A2B', 4, 37, 24, 1)
  for (const x of [5, 25])
    box(brush, CREAM, x, 37, 2, 2)
  if (out > 0) {
    box(brush, JUMPERS[3]!, 22, 33, 3, 2 + out)
    box(brush, CREAM, 22, 34 + out, 3, 1)
  }
  // Two pairs of boots, one of them yours.
  for (const [x, colour] of [[6, '#48B06E'], [11, '#48B06E'], [18, CORAL], [23, CORAL]] as const) {
    outlined(brush, colour, x, 41, 5, 8)
    box(brush, PLUM, x + 1, 47, 3, 1)
  }
}

/** The ones that got further. You can walk on them, but nobody does. 38 by 18. */
export function paintJumpersOut() {
  return picture(38, 18, (brush) => {
    jumperOnFloor(brush, 1, 2, JUMPERS[5]!, '#2F8A57')
    jumperOnFloor(brush, 20, 5, JUMPERS[0]!, '#B23F3A')
    // One sock, on its way to the bathroom.
    outlined(brush, CREAM, 15, 12, 7, 4)
    box(brush, CORAL, 16, 13, 1, 2)
  })
}

/** Arms out, where it fell. */
function jumperOnFloor(brush: Brush, x: number, y: number, colour: string, dark: string) {
  outlined(brush, colour, x, y + 1, 16, 5)
  outlined(brush, colour, x + 3, y, 10, 10)
  box(brush, colour, x + 2, y + 2, 12, 3)
  box(brush, PLUM, x + 6, y, 4, 2)
  box(brush, dark, x + 4, y + 7, 8, 2)
}

/** A box of screws, open, where a second printer would go. 14 by 13. */
export function paintScrews() {
  return picture(14, 13, (brush) => {
    outlined(brush, '#E2B07A', 0, 0, 14, 13)
    box(brush, '#B9834D', 1, 6, 12, 6)
    box(brush, '#FBE9C7', 5, 1, 4, 8)
  })
}
