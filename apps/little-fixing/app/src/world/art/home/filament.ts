import type { Brush } from '../paint'
import { icon } from '../icons'
import { oval } from '../kit/shapes'
import { box, CREAM, outlined, picture, PLUM, shade } from '../paint'

/** What the van brings, and where the special ones go. */

const CARD = { lit: '#F0C998', lid: '#E2B07A', side: '#C2905A', low: '#9A6A3A' }
const TALL = 13

/** A long flat box with a spool printed on the side, and the van's green tape round it. */
function oneBox(brush: Brush, x: number, y: number) {
  outlined(brush, CARD.lid, x, y, 22, TALL + 3)
  box(brush, CARD.lit, x + 1, y + 1, 20, 1)
  box(brush, CARD.side, x + 1, y + 6, 20, TALL - 5)
  box(brush, CARD.low, x + 1, y + TALL, 20, 2)
  box(brush, '#48B06E', x + 3, y + 1, 3, 5)
  box(brush, '#2F8A57', x + 3, y + 6, 3, 4)
  // The spool, side on, and a label with your name spelt right.
  oval(brush, PLUM, x + 13, y + 7, 7, 7)
  oval(brush, CARD.lid, x + 15, y + 9, 3, 3)
  box(brush, CREAM, x + 7, y + 8, 5, 4)
  box(brush, '#8B83B0', x + 8, y + 9, 3, 1)
}

/** Parcels on the step, one on top of another. More than three is still a pile of three. */
export function paintDelivery(count: number) {
  const boxes = Math.min(3, Math.max(1, count))
  const high = TALL + 3 + (boxes - 1) * 10
  return picture(24, high + 1, (brush) => {
    shade(brush, 1, high - 2, 23, 3)
    for (let up = 0; up < boxes; up++)
      oneBox(brush, up % 2, high - TALL - 3 - up * 10)
  })
}

/** How far apart they stand on the rail. */
const APART = 12
/** The spools in a finish, standing on a rail of their own, 14 for each. `finishes` are their ids, and nothing has one that is used up. */
export function paintFinishRack(finishes: string[]) {
  const wide = APART * finishes.length + 4
  return picture(wide, 17, (brush) => {
    outlined(brush, '#A2683A', 0, 12, wide, 4)
    box(brush, '#D6995E', 1, 13, wide - 2, 1)
    finishes.forEach((finish, index) => brush.drawImage(icon(`spool-${finish}`), 1 + index * APART, 0))
  })
}
