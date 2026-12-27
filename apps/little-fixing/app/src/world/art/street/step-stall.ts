import { icon } from '../icons'
import { counterTall, paintCounter } from '../kit/counters'
import { writeMiddle } from '../kit/letters'
import { box, CREAM, outlined, picture, PLUM } from '../paint'

/** Pat’s own table, out on the step on a Saturday until your stall has somewhere better to be. */

const WIDE = 34
/** Two rows of two is all there is room for. The rest is in the box underneath. */
const ON_THE_STEP = 4

/** `goods` are the ids of what is on it. Until it opens there is a card instead, to say that it will. */
export function paintStepTable(isOpen: boolean, goods: readonly string[] = []) {
  const on = goods.slice(0, ON_THE_STEP).map((id, index) => ({ what: icon(id), x: 1 + index % 2 * 15 + Math.floor(index / 2) * 2, y: 4 + Math.floor(index / 2) * 7 }))
  const table = paintCounter({ wide: WIDE, front: 'chestnut', worktop: 'honey', on: isOpen ? on : [] })
  const top = counterTall(isOpen ? on : []) - counterTall([])
  return picture(WIDE, table.height, (brush) => {
    brush.drawImage(table, 0, 0)
    // The cloth from the post office kitchen. It is the good one.
    box(brush, '#E98AA8', 1, top + 14, WIDE - 2, 9)
    for (let square = 1; square < WIDE - 2; square += 6)
      box(brush, '#FFF3DC', square, top + 14, 3, 9)
    box(brush, PLUM, 1, top + 23, WIDE - 2, 1)
    if (isOpen)
      return
    outlined(brush, CREAM, 2, top + 1, WIDE - 4, 11)
    writeMiddle(brush, 'Later', 2, top + 4, WIDE - 4, '#B23F3A')
  })
}
