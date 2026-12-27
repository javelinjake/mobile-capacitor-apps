import type { Brush } from '../paint'
import { apart } from '@ld/little-fixing-core'
import { icon } from '../icons'
import { box, outlined, picture, PLUM, shade, YELLOW } from '../paint'

/** The bench Bex puts up in your room, for taking things apart, and the jar on the end of it. */

/** How many screws and springs the jar holds: all there are to have. */
const FULL = apart.THINGS.length * apart.FOR_THE_JAR
export const JAR_LEVELS = 10
/** One goes in, and there is something to see. After that it goes up as it fills. */
export const levelOf = (jar: number) => jar === 0 ? 0 : Math.min(JAR_LEVELS, 1 + Math.floor(jar / FULL * (JAR_LEVELS - 1)))

/** A few things that have come off, in a row, in front of whatever they came off. */
const OFF = [['#A9B4C0', 14], ['#F2B53A', 17], ['#E8604E', 20]] as const

function jar(brush: Brush, level: number) {
  outlined(brush, '#BFE0EA', 23, 7, 9, 13)
  outlined(brush, YELLOW, 24, 4, 7, 4)
  for (let row = 0; row < level; row++) {
    box(brush, row % 2 === 0 ? '#7D74A8' : '#A9B4C0', 24, 18 - row, 7, 1)
    box(brush, PLUM, 25 + (row * 3) % 5, 18 - row, 1, 1)
    box(brush, '#D9E2E8', 24 + (row * 5) % 6, 18 - row, 1, 1)
  }
  box(brush, '#EAF7FB', 25, 9, 1, 6)
}

/** The puzzle tin: flat, with a lid, and the jar has to stand on it. */
const TIN = { x: 21, y: 15, width: 12, height: 6 }

/** 34 by 38. `thing` is what is waiting on it, `isBegun` whether some of that is off already, and `hasTin` whether the puzzles are here. */
export function paintWorkbench(thing: string | null, isBegun: boolean, level: number, hasTin = false) {
  return picture(34, 38, (brush) => {
    shade(brush, 1, 34, 32, 4)
    // A lamp to see by, clipped to the back of it.
    outlined(brush, '#C99A5B', 0, 18, 34, 7)
    box(brush, '#E3B878', 1, 19, 32, 3)
    box(brush, '#48BDAA', 2, 19, 20, 3)
    for (const leg of [2, 28])
      outlined(brush, '#8A6238', leg, 24, 4, 13)
    outlined(brush, '#8A6238', 5, 30, 24, 3)
    if (thing)
      brush.drawImage(icon(`apart-${thing}`), 5, 6)
    if (isBegun) {
      for (const [colour, x] of OFF)
        box(brush, colour, x, 20, 2, 1)
    }
    if (hasTin) {
      outlined(brush, '#4F8FCB', TIN.x, TIN.y, TIN.width, TIN.height)
      box(brush, '#9FD3E6', TIN.x + 1, TIN.y + 1, TIN.width - 2, 1)
      box(brush, YELLOW, TIN.x + 4, TIN.y + 3, 4, 2)
      // Up on top of the lid.
      brush.translate(0, 2 - TIN.height)
    }
    jar(brush, level)
  })
}
