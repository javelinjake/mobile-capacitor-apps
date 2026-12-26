import { writeMiddle } from '../kit/letters'
import { box, CORAL, outlined, picture, PLUM, YELLOW } from '../paint'

/** Two small things you are given: a sign for your stall, and a card with one word on it. */

/** Olwen’s own lettering, in real gold, which is yellow. Every capital is a different size of shout. 76 by 17. */
export function paintStallSign() {
  return picture(76, 17, (brush) => {
    outlined(brush, YELLOW, 0, 0, 76, 17)
    outlined(brush, '#33456E', 2, 2, 72, 13)
    box(brush, '#4F6FA8', 3, 3, 70, 1)
    writeMiddle(brush, 'THINGS!', 2, 6, 72, '#FFE08A')
    for (const x of [8, 64]) {
      box(brush, CORAL, x, 6, 4, 4)
      box(brush, '#FFE08A', x + 1, 7, 2, 2)
    }
  })
}

/** Propped on the seat with the good spring in it. */
export function paintTakenCard() {
  return picture(30, 11, (brush) => {
    outlined(brush, '#FFF3DC', 0, 0, 30, 10)
    box(brush, '#D8C9AC', 1, 8, 28, 1)
    writeMiddle(brush, 'TAKEN', 0, 3, 30, PLUM)
  })
}
