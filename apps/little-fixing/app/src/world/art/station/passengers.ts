import { box, outlined, picture, PLUM, shade } from '../paint'
import { paintVisitor } from '../people'

/** People off the train, 20 by 32. One takes a picture of the flowers, and one is looking at a very small man. */

export function paintPhotographer(look: string) {
  return picture(20, 32, (brush) => {
    shade(brush, 3, 28, 14, 4)
    brush.drawImage(paintVisitor(1).down.stand, 3, 5)
    const y = look === 'lowers' ? 20 : 12
    outlined(brush, '#33456E', 5, y, 10, 7)
    box(brush, '#4F6FA8', 6, y + 1, 8, 1)
    outlined(brush, '#A9D6E8', 8, y + 1, 5, 5)
    box(brush, PLUM, 6, y - 1, 3, 1)
    if (look === 'flash') {
      box(brush, '#FFFFFF', 6, y - 2, 3, 3)
      box(brush, '#FFFFFF', 7, y - 5, 1, 9)
      box(brush, '#FFFFFF', 3, y - 1, 9, 1)
    }
  })
}

export function paintPeerer(look: string) {
  return picture(20, 32, (brush) => {
    shade(brush, 3, 28, 14, 4)
    // On tiptoe, for a better look.
    brush.drawImage(paintVisitor(4).up.stand, 3, look === 'tiptoe' ? 3 : 5)
  })
}
