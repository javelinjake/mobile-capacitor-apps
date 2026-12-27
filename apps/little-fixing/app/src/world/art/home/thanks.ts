import type { Brush } from '../paint'
import { writeMiddle } from '../kit/letters'
import { box, CORAL, CREAM, outlined, picture, PLUM, TEAL, YELLOW } from '../paint'

/** What everybody gives you between them, once enough of them have had a present: a shelf in the post office, and a photograph. */

/** Pat’s own lettering, along the edge of a shelf with four things on it that nobody has signed. 56 by 22. */
export function paintThankYouShelf() {
  return picture(56, 22, (brush) => {
    // Jam, with a paper lid.
    outlined(brush, CORAL, 5, 4, 8, 9)
    box(brush, '#F58B7C', 6, 6, 2, 5)
    outlined(brush, CREAM, 4, 2, 10, 4)
    // A card, stood open.
    outlined(brush, CREAM, 17, 2, 9, 11)
    box(brush, CORAL, 19, 5, 2, 2)
    box(brush, CORAL, 22, 5, 2, 2)
    box(brush, CORAL, 20, 7, 3, 2)
    // Something from the allotments, in a pot.
    outlined(brush, '#C98A4B', 30, 8, 7, 5)
    box(brush, PLUM, 33, 3, 1, 5)
    outlined(brush, '#48B06E', 30, 3, 4, 4)
    outlined(brush, '#5FC07A', 34, 1, 4, 5)
    // A mug.
    outlined(brush, TEAL, 42, 5, 8, 8)
    outlined(brush, TEAL, 49, 7, 3, 4)
    box(brush, CREAM, 44, 8, 3, 2)
    outlined(brush, '#C98A4B', 0, 12, 56, 10)
    box(brush, '#E2AC6B', 1, 13, 54, 1)
    writeMiddle(brush, 'THANK YOU', 0, 15, 56, CREAM)
  })
}

const HATS = ['#4F6FA8', YELLOW, CORAL, '#FFFFFF', '#48B06E', '#8A5FC0', TEAL]
const FACES = ['#F2C39B', '#A8683F', '#E0A070', '#6E4630']

/** One of them, five across, with whatever they have on their head. */
function somebody(brush: Brush, index: number, x: number, y: number) {
  box(brush, PLUM, x, y + 1, 4, 5)
  box(brush, FACES[index % FACES.length]!, x + 1, y + 1, 2, 2)
  box(brush, HATS[index % HATS.length]!, x, y, 4, 1)
  box(brush, HATS[(index * 3 + 2) % HATS.length]!, x + 1, y + 3, 2, 3)
}

/** Everybody, in three rows, with the lighthouse behind them. There is a gap in the middle of the front, and somebody has drawn you in it. 32 by 26. */
export function paintEverybody() {
  return picture(32, 26, (brush) => {
    outlined(brush, '#C98A4B', 0, 0, 32, 26)
    outlined(brush, '#9ED3E6', 2, 2, 28, 22)
    box(brush, '#7FBF7A', 3, 15, 26, 8)
    box(brush, CREAM, 23, 3, 4, 9)
    box(brush, CORAL, 23, 6, 4, 2)
    for (const [row, count] of [5, 6, 5].entries()) {
      for (let index = 0; index < count; index++) {
        const x = 5 + index * 4 - (row === 1 ? 2 : 0) + (row === 2 && index > 1 ? 4 : 0)
        if (x < 27)
          somebody(brush, row * 7 + index, x, 7 + row * 5)
      }
    }
    // You, in felt tip.
    box(brush, '#FFFFFF', 13, 17, 4, 6)
    box(brush, TEAL, 13, 17, 4, 1)
    box(brush, CORAL, 14, 19, 1, 1)
    box(brush, YELLOW, 13, 20, 4, 3)
  })
}
