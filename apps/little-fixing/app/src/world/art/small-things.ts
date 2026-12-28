import type { Brush } from './paint'
import { box, CREAM, outlined, picture, PLUM, shade } from './paint'

/** What goes with the small things from January to March: something to cover a patch with, and the ice on whatever has frozen. */

export type Tub = 'grit' | 'paint' | 'seeds' | 'polish'

const PAINTS: Record<Tub, (brush: Brush) => void> = {
  // A yellow bin with its lid up, and a scoop in it.
  grit(brush) {
    outlined(brush, '#C98622', 1, 0, 16, 5)
    outlined(brush, '#F2B53A', 1, 6, 16, 10)
    box(brush, '#A2683A', 3, 6, 12, 2)
    box(brush, CREAM, 11, 3, 2, 5)
    box(brush, '#C98622', 2, 13, 14, 2)
  },
  // A tin with a drip down it, and a roller across the top.
  paint(brush) {
    outlined(brush, '#D8D4DE', 3, 6, 12, 10)
    box(brush, '#1FA39A', 4, 7, 10, 2)
    box(brush, '#1FA39A', 6, 9, 2, 4)
    outlined(brush, CREAM, 1, 2, 10, 4)
    box(brush, PLUM, 11, 3, 5, 1)
  },
  // A tray of little pots.
  seeds(brush) {
    outlined(brush, '#A2683A', 0, 9, 18, 7)
    for (const x of [2, 7, 12]) {
      box(brush, '#5B3A22', x, 10, 4, 2)
      box(brush, '#6FAF4B', x + 1, 6, 1, 4)
      box(brush, '#A9C97C', x + 2, 6, 1, 2)
    }
  },
  // A pot of polish, and a cloth over the edge of it.
  polish(brush) {
    outlined(brush, '#E8604E', 4, 7, 11, 9)
    box(brush, '#F2B53A', 5, 8, 9, 2)
    outlined(brush, CREAM, 1, 5, 7, 7)
    box(brush, '#9FD3E6', 3, 7, 3, 1)
    box(brush, '#9FD3E6', 3, 9, 3, 1)
  },
}

/** One of them, on the ground. 18 by 18. */
export function paintTub(tub: Tub) {
  return picture(18, 18, (brush) => {
    shade(brush, 1, 15, 16, 3)
    PAINTS[tub](brush)
  })
}

/** Mags’s boat, upside down on two bits of wood, half painted, with the tin beside it. 46 by 24. */
export function paintBoat() {
  return picture(46, 24, (brush) => {
    shade(brush, 1, 20, 44, 4)
    for (const x of [5, 25])
      outlined(brush, '#A2683A', x, 17, 4, 6)
    for (let row = 0; row < 14; row++) {
      const lean = row < 9 ? Math.floor((8 - row) * 0.8) : 0
      box(brush, PLUM, lean, 4 + row, 34 - lean * 2, 1)
      if (row > 0 && row < 13)
        box(brush, row < 5 ? '#6FA9C9' : row === 5 ? CREAM : row > 10 ? '#A2683A' : '#C98622', lean + 1, 4 + row, 32 - lean * 2, 1)
    }
    outlined(brush, '#A2683A', 12, 2, 10, 3)
    outlined(brush, '#D8D4DE', 35, 12, 10, 10)
    box(brush, '#6FA9C9', 36, 13, 8, 2)
    box(brush, '#6FA9C9', 38, 15, 2, 3)
  })
}

/** Icicles, hanging off whatever it is. 14 by 9. */
export function paintIce() {
  return picture(14, 9, (brush) => {
    box(brush, '#FFFDF4', 0, 0, 14, 2)
    box(brush, '#BFE6F7', 0, 2, 14, 1)
    for (const [x, long] of [[0, 4], [3, 6], [6, 3], [9, 5], [12, 3]] as const) {
      box(brush, '#BFE6F7', x, 2, 2, long)
      box(brush, '#6FA9C9', x + 1, 2, 1, long + 1)
    }
  })
}
