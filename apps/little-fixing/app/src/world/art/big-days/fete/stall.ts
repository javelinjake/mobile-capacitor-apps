import type { feteGame } from '@ld/little-fixing-core'
import type { Brush } from '../../paint'
import { feteGame as game } from '@ld/little-fixing-core'
import { partyNow } from '../../kit/big-days'
import { pick, roundThing } from '../../kit/shapes'
import { box, CREAM, outlined, PLUM } from '../../paint'

/** What the three stalls at the Fete have between them: an awning with a frill, the high street behind, and your rosettes pinned up. */

export const LIT = 'rgba(255, 255, 255, 0.45)'
export const SHADED = 'rgba(32, 18, 58, 0.2)'
/** As much as shows of somebody standing behind a table. */
export const ELBOWS = 19

export const awningTall = (height: number) => Math.max(11, Math.min(20, Math.round(height * 0.11)))

/** Stripes with a scalloped edge, right across the top of the picture. */
export function paintAwning(brush: Brush, width: number, tall: number) {
  const [main, , , pale] = partyNow()
  const stripe = 12
  for (let x = 0; x < width; x += stripe) {
    const colour = (x / stripe) % 2 === 0 ? main : pale
    box(brush, colour, x, 0, stripe, tall - 3)
    box(brush, SHADED, x, tall - 6, stripe, 1)
    // The frill: each stripe has a round end of its own.
    box(brush, PLUM, x, tall - 3, stripe, 2)
    box(brush, PLUM, x + 2, tall - 1, stripe - 4, 1)
    box(brush, colour, x + 1, tall - 4, stripe - 2, 3)
    box(brush, colour, x + 3, tall - 1, stripe - 6, 1)
  }
  box(brush, LIT, 0, 0, width, 1)
}

const FRONTS = ['#F6D9A8', '#F0B8A2', '#BFE0D8', '#F7E7C4', '#C9D8EE', '#E3CDE4'] as const
const ROOFS = ['#C4603C', '#8E6A86', '#B8583C', '#7C8AA8'] as const

/** The other side of the road: somebody’s front, and somebody else’s, with their windows open because it is July. */
export function paintAcrossTheRoad(brush: Brush, width: number, top: number, bottom: number, salt = 0) {
  box(brush, '#A9DCF3', 0, top, width, bottom - top)
  for (let x = -6, house = 0; x < width; house++) {
    const wide = 36 + (house * 7 + salt * 5) % 3 * 8
    const eaves = top + Math.max(0, Math.round((bottom - top) * 0.2)) + (house + salt) % 2 * 5
    box(brush, PLUM, x, eaves, wide, bottom - eaves)
    box(brush, pick(FRONTS, house, salt), x, eaves + 1, wide - 1, bottom - eaves)
    if (eaves - top > 9) {
      for (let row = 0; row < 8; row++)
        box(brush, row === 0 ? PLUM : pick(ROOFS, house, salt + 1), x + 4 - Math.floor(row / 2), eaves - 7 + row, wide - 8 + Math.floor(row / 2) * 2, 1)
    }
    for (let y = eaves + 6; y + 12 < bottom + 6; y += 19) {
      for (const at of [6, wide - 17]) {
        outlined(brush, '#FFFDF4', x + at, y, 11, 13)
        box(brush, '#7FB7D6', x + at + 2, y + 2, 7, 9)
        box(brush, '#CDE8F2', x + at + 2, y + 2, 3, 4)
        box(brush, '#FFFDF4', x + at + 5, y + 2, 1, 9)
      }
    }
    x += wide
  }
}

/** One of the three, 9 across: blue with a tail when you have won it, and a chalk ring where it would go when you have not. */
function paintRosette(brush: Brush, x: number, y: number, how: 'won' | 'lost' | undefined) {
  if (how !== 'won') {
    roundThing(brush, how === 'lost' ? '#C9BFD0' : '#8D82A3', x, y, 9, 9)
    roundThing(brush, CREAM, x + 2, y + 2, 5, 5)
    if (how === 'lost')
      box(brush, PLUM, x + 3, y + 4, 3, 1)
    return
  }
  for (const [across, down] of [[1, 8], [5, 8]] as const)
    outlined(brush, '#3E74BC', x + across, y + down, 4, 6)
  roundThing(brush, '#4F8FCB', x - 1, y - 1, 11, 11)
  box(brush, LIT, x + 1, y + 1, 3, 1)
  roundThing(brush, '#FFFFFF', x + 2, y + 2, 5, 5)
}

/** All of them, in the order of the stalls, along the frill on the left. The × has the other end. */
export function paintRosettes(brush: Brush, rosettes: feteGame.Rosettes, tall: number) {
  game.STALLS.forEach((stall, index) => paintRosette(brush, 5 + index * 14, Math.max(1, Math.floor(tall / 2) - 6), rosettes[stall]))
}

/** Somebody behind a table, from the elbows up. */
export function paintAtTheTable(brush: Brush, person: HTMLCanvasElement, x: number, table: number, hop = 0) {
  const shown = Math.min(person.height, ELBOWS + hop)
  brush.drawImage(person, 0, 0, person.width, shown, x, table - shown, person.width, shown)
}
