import type { Brush } from '../../paint'
import { paintTeapot } from '../../kit/cookery'
import { oval } from '../../kit/shapes'
import { box, CORAL, CREAM, outlined, picture, PLUM, shade, YELLOW } from '../../paint'
import { drawWaiting } from './cracker'
import { candle, gravy, potatoes, roast, sprouts } from './table'

/** The three tables in one cloth, and the lights round the soup board, as they are on the café’s own floor. */

const LONG = 130
/** Low enough to see everybody’s chin over it. */
const [TOP, HEM] = [24, 43]

/** Where there is nobody behind it. */
const BETWEEN = [[32, potatoes], [75, roast], [98, sprouts], [111, candle], [121, gravy]] as const

/** Eight tiles of it, laid. Once you have pulled yours there are clean plates, and bits of cracker the whole way down. */
export function paintLongTable(isAfter: boolean) {
  return picture(LONG, 54, (brush) => {
    shade(brush, 1, 50, LONG - 2, 4, 0.3)
    outlined(brush, '#B8383C', 0, TOP, LONG, 52 - TOP)
    box(brush, '#CF5550', 1, TOP + 1, LONG - 2, 1)
    // Three tables, and you can feel where each one stops.
    for (const join of [48, 88])
      box(brush, '#8E2A34', join, TOP + 1, 1, HEM - TOP - 1)
    box(brush, PLUM, 1, HEM, LONG - 2, 1)
    box(brush, CREAM, 1, HEM - 1, LONG - 2, 1)
    for (let x = 4; x < LONG - 5; x += 9)
      box(brush, 'rgba(32, 18, 58, 0.18)', x, HEM + 1, 2, 7)
    for (let place = 0; place < 9; place++)
      plate(brush, 5 + place * 14, TOP + 12, isAfter)
    for (const [x, dish] of BETWEEN)
      dish(brush, x, TOP + 8)
    // The one that is on there all year, in its own place.
    brush.drawImage(paintTeapot({ tone: 'blue' }), 5, 19)
    if (!isAfter)
      return [36, 92].forEach((x, index) => drawWaiting(brush, x, TOP + 11, index * 3))
    for (let bit = 0; bit < 20; bit++)
      box(brush, [CORAL, YELLOW, '#6FD0BE', '#C9B6F0'][bit % 4]!, 4 + bit * 37 % 122, TOP + 2 + bit * 23 % 16, 2, 1)
  })
}

/** The first three tiles of it on their own, which go over a table that is there all year. */
export const paintTableEnd = (isAfter: boolean) => picture(50, 54, brush => brush.drawImage(paintLongTable(isAfter), 0, 0))

function plate(brush: Brush, x: number, y: number, isEmpty: boolean) {
  oval(brush, PLUM, x - 1, y - 1, 12, 7)
  oval(brush, '#FFFFFF', x, y, 10, 5)
  if (isEmpty)
    return box(brush, '#E4DACB', x + 3, y + 2, 4, 1)
  box(brush, '#58B07A', x + 2, y + 1, 2, 2)
  box(brush, '#E0A552', x + 5, y + 1, 3, 2)
}

/** Four hundred, if you believe her, round a board that is 26 by 36. */
export function paintBoardLights() {
  const colours = [CORAL, YELLOW, '#8FD6CC', '#FFFFFF', '#C9B6F0']
  return picture(32, 42, (brush) => {
    for (let dot = 0; dot < 40; dot++) {
      const along = dot * 3.4
      const [x, y] = along < 30 ? [along, dot % 2] : along < 68 ? [29 + dot % 2, along - 30] : along < 98 ? [98 - along, 38 + dot % 2] : [dot % 2, 136 - along]
      box(brush, colours[dot % 5]!, Math.round(x), Math.round(y), 2, 2)
    }
  })
}
