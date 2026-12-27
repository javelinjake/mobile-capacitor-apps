import type { Brush } from '../paint'
import { icon } from '../icons'
import { writeMiddle } from '../kit/letters'
import { line } from '../kit/shapes'
import { box, CORAL, CREAM, outlined, picture, PLUM, shade } from '../paint'

/** What is outside somebody’s door on a Wednesday, and the skip by the works. */

/** Whatever it is, on the step, and a bit of card behind it: PLEASE TAKE. 28 by 28. The corner of the card lifts in the wind. */
export function paintLeftOut(thing: string, frame: number) {
  return picture(28, 28, (brush) => {
    shade(brush, 3, 24, 22, 4)
    outlined(brush, CREAM, 0, 0, 28, 17)
    box(brush, '#E3CFA6', 1, 15, 26, 1)
    writeMiddle(brush, 'Please', 0, 2, 28, PLUM)
    writeMiddle(brush, 'Take', 0, 9, 28, CORAL)
    if (frame === 1) {
      brush.clearRect(24, 0, 4, 4)
      line(brush, PLUM, 23, 0, 27, 4)
      box(brush, '#D8C9AC', 24, 2, 2, 2)
    }
    // It stands in front of the bottom of the card, clear of the words.
    brush.drawImage(icon(`apart-${thing}`), 7, 14)
  })
}

/** Somebody else’s sign, sticking out of the top. */
function oldSign(brush: Brush, x: number, y: number, words: string) {
  outlined(brush, CREAM, x, y, 13, 11)
  box(brush, CORAL, x + 1, y + 1, 11, 1)
  box(brush, CORAL, x + 1, y + 9, 11, 1)
  writeMiddle(brush, words, x, y + 3, 13, PLUM)
}

/** A skip, 38 by 34, two tiles wide and a bit over. What somebody has thrown out this week is on the top. */
export function paintSkip(thing: string | null) {
  return picture(38, 34, (brush) => {
    shade(brush, 1, 30, 36, 4)
    oldSign(brush, 3, 5, 'No')
    oldSign(brush, 23, 7, 'No')
    outlined(brush, '#A2683A', 16, 9, 4, 12)
    if (thing)
      brush.drawImage(icon(`apart-${thing}`), 12, 2)
    // Its sides lean out, the way a skip’s do.
    for (let row = 0; row < 17; row++) {
      const lean = Math.floor(row / 3)
      box(brush, PLUM, lean, 15 + row, 38 - lean * 2, 1)
      if (row > 0 && row < 16) {
        box(brush, row < 4 ? '#FFD34D' : row > 13 ? '#C98622' : '#F2B53A', lean + 1, 15 + row, 36 - lean * 2, 1)
        box(brush, '#C98622', 8 + Math.floor(lean / 2), 15 + row, 1, 1)
        box(brush, '#C98622', 29 - Math.floor(lean / 2), 15 + row, 1, 1)
      }
    }
    box(brush, PLUM, 0, 18, 38, 1)
    writeMiddle(brush, 'Skip', 0, 21, 38, PLUM)
  })
}
