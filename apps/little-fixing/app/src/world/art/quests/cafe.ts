import { line } from '../kit/shapes'
import { box, CORAL, CREAM, outlined, picture, PLUM, shade, YELLOW } from '../paint'

/** The visitors’ book on its stand, 20 by 28. In bits it is held together with string. On its rings it lies open, with a label or a pen. */
export function paintVisitorsBook(look: 'broken' | 'mended' | 'visitor' | 'blank') {
  return picture(20, 28, (brush) => {
    shade(brush, 3, 25, 14, 3)
    outlined(brush, '#8A5A3C', 8, 12, 4, 14)
    outlined(brush, '#A2683A', 5, 24, 10, 3)
    outlined(brush, '#A2683A', 1, 9, 18, 5)
    if (look === 'broken') {
      for (const [sheet, x] of [2, 6, 3, 5].entries())
        outlined(brush, sheet % 2 === 0 ? CREAM : '#E6D9B8', x, 7 - sheet * 2, 13, 5)
      box(brush, CORAL, 10, 0, 1, 11)
      box(brush, CORAL, 8, 0, 5, 1)
      return
    }
    outlined(brush, '#33456E', 0, 2, 20, 10)
    outlined(brush, CREAM, 1, 1, 9, 9)
    outlined(brush, CREAM, 10, 1, 9, 9)
    for (const row of [3, 5, 7]) {
      box(brush, '#4B6BE0', 3, row, 4, 1)
      box(brush, '#4B6BE0', 12, row, row === 3 && look !== 'mended' ? 2 : 4, 1)
      box(brush, PLUM, 8, row - 1, 4, 2)
      box(brush, CORAL, 9, row - 1, 2, 1)
    }
    if (look === 'visitor') {
      // The tag off a suitcase, on a string.
      box(brush, PLUM, 15, 12, 1, 4)
      outlined(brush, YELLOW, 11, 15, 9, 6)
      box(brush, '#8A661A', 13, 17, 5, 1)
      box(brush, CORAL, 16, 2, 2, 2)
    }
    if (look === 'blank') {
      // Her pen, and a full bottle of ink. The box beside her name has nothing in it.
      box(brush, PLUM, 15, 2, 4, 4)
      box(brush, '#FFFFFF', 16, 3, 2, 2)
      outlined(brush, '#4B6BE0', 14, 9, 6, 5)
      box(brush, CREAM, 15, 10, 4, 1)
      line(brush, PLUM, 16, 9, 19, 4)
    }
  })
}
