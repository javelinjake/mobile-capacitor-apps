import type { FinishId } from '@ld/little-fixing-core'
import type { Brush } from '../paint'
import { FINISH_TONES } from '../icons/finished'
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

/** How far apart they stand, and how wide a full row is: the same as the shelf they are on top of. */
const APART = 8
const ROW = { wide: 32, tall: 10 }
/** Round the row, for the light to spill into. */
const SPILL = 6

/** The Beach on the shelf, when the last lot came out lumpy. */
export const LUMPY_BEACH = 'lumpy beach'
type OnTheShelf = FinishId | typeof LUMPY_BEACH

function smallSpool(brush: Brush, spool: OnTheShelf, x: number, y: number) {
  const finish = spool === LUMPY_BEACH ? 'beach' : spool
  const [bright, light, main, dark] = FINISH_TONES[finish]
  outlined(brush, dark, x, y, APART, ROW.tall)
  box(brush, main, x + 1, y + 1, 6, 8)
  box(brush, light, x + 2, y + 1, 4, 8)
  // A shine, a grain, nothing at all, and a few bits of shell.
  if (finish === 'silk')
    box(brush, bright, x + 2, y + 1, 1, 8)
  if (finish === 'wood')
    [2, 5, 7].forEach(row => box(brush, main, x + 2, y + row, 4, 1))
  if (finish === 'beach')
    [[2, 2], [5, 4], [3, 7]].forEach(([across, down]) => box(brush, main, x + across!, y + down!, 1, 1))
  // It will not lie flat, and it sticks out at the sides.
  if (spool === LUMPY_BEACH)
    [[1, 1, 3], [4, 2, 4], [0, 6, 3], [5, 7, 3]].forEach(([across, down, size]) => box(brush, '#6B4B38', x + across!, y + down!, size! - 1, size! - 1))
  box(brush, PLUM, x + 3, y + 4, 2, 3)
}

const readRow = (row: string) => row.split('/') as OnTheShelf[]

/** The spools in a finish, in a row along the top of the shelf by your printers. `row` is their ids with a stroke between. 32 by 10. */
export const paintFinishes = (row: string) => picture(ROW.wide, ROW.tall, brush => readRow(row).forEach((finish, index) => smallSpool(brush, finish, index * APART, 0)))

/** The one that glows, and the light it gives. 6 bigger all round than the row. */
export function paintGlowing(row: string) {
  return picture(ROW.wide + SPILL * 2, ROW.tall + SPILL * 2, (brush) => {
    const x = SPILL + readRow(row).indexOf('glow') * APART
    for (const [out, strength] of [[6, 0.14], [4, 0.18], [2, 0.26]] as const)
      oval(brush, `rgba(201, 245, 140, ${strength})`, x - out, SPILL - out, APART + out * 2, ROW.tall + out * 2)
    smallSpool(brush, 'glow', x, SPILL)
  })
}
