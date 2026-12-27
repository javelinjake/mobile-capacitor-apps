import { write } from '../../kit/letters'
import { box, CREAM, outlined, picture, PLUM, YELLOW } from '../../paint'

/** What is drawn on top of the street while you hide eggs in it, and while somebody walks past them. */

/** Where there is room for one: four corners of a square. The one that you are at has bigger ones. */
export function paintCorners(isHere: boolean): HTMLCanvasElement {
  const size = isHere ? 19 : 11
  const arm = isHere ? 5 : 3
  return picture(size, size, (brush) => {
    for (const [colour, off] of [[PLUM, 0], [isHere ? YELLOW : CREAM, 1]] as const) {
      const [far, long, thick] = [size - off, arm - off, isHere ? 3 - off * 2 : 2 - off]
      const other = off === 0 ? 0 : 1
      for (const [x, y] of [[other, other], [far - long, other], [other, far - thick], [far - long, far - thick]] as const)
        box(brush, colour, x, y, long, thick)
      for (const [x, y] of [[other, other], [far - thick, other], [other, far - long], [far - thick, far - long]] as const)
        box(brush, colour, x, y, thick, long)
    }
  })
}

/** Over somebody’s head: `!` for one they have found, `?` for one they are standing next to. 13 by 14. */
export function paintThought(mark: string): HTMLCanvasElement {
  return picture(13, 14, (brush) => {
    outlined(brush, CREAM, 0, 0, 13, 11)
    box(brush, PLUM, 5, 11, 3, 1)
    box(brush, CREAM, 5, 10, 3, 1)
    box(brush, PLUM, 6, 12, 1, 1)
    write(brush, mark, mark === '!' ? 6 : 5, 3, PLUM)
  })
}
