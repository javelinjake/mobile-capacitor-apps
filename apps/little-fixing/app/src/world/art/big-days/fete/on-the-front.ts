import type { Brush } from '../../paint'
import { cake, paintPartyTable, partyNow, urn } from '../../kit/big-days'
import { writeMiddle } from '../../kit/letters'
import { oval, roundThing } from '../../kit/shapes'
import { awning } from '../../kit/signs'
import { box, CORAL, CREAM, outlined, picture, PLUM, shade, YELLOW } from '../../paint'
import { paintRingLying } from './cushion'
import { paintPrize } from './prizes'

/** The Fete as it stands along the front: three stalls with a striped top each, and a table of cakes. */

/** From the ground to the top of the awning. Whoever is behind it can be seen between that and the table. */
export const STALL_TALL = 62
const [TOP, TABLE] = [15, 39]

/** There is a street lamp in front of the left of the hoopla, and it has been there longer. */
const PAST_THE_LAMP = 28

type OnIt = (brush: Brush, wide: number, table: number) => void

/** `sign` is on the cloth, in the middle of what is right of `from`, and `on` is what stands on the table, from its back edge at `table`. */
function paintStall(wide: number, colour: 0 | 1 | 2, sign: string, on: OnIt, from = 0) {
  const party = partyNow()
  const main = party[colour]!
  return picture(wide, STALL_TALL + 2, (brush) => {
    shade(brush, 0, STALL_TALL - 3, wide, 5, 0.3)
    for (const post of [0, wide - 4]) {
      outlined(brush, party[3], post, TOP - 2, 4, STALL_TALL - TOP + 1)
      for (let y = TOP + 3; y < STALL_TALL - 6; y += 8)
        box(brush, main, post + 1, y, 2, 4)
    }
    outlined(brush, party[3], 0, TABLE, wide, STALL_TALL - TABLE)
    box(brush, '#FFFFFF', 1, TABLE + 1, wide - 2, 5)
    box(brush, PLUM, 1, TABLE + 7, wide - 2, 1)
    box(brush, main, 1, TABLE + 8, wide - 2, 3)
    for (let x = 6; x < wide - 3; x += 9)
      box(brush, 'rgba(32, 18, 58, 0.18)', x, TABLE + 8, 2, 14)
    writeMiddle(brush, sign, from, TABLE + 14, wide - from, PLUM)
    on(brush, wide, TABLE + 5)
    awning(brush, 0, 0, wide, main, TOP - 1, party[3])
  })
}

/** Something long on it, or a dent. */
export function paintCushionStall(isOver: boolean) {
  return paintStall(48, 1, 'HOW LONG?', (brush, wide, table) => {
    roundThing(brush, '#7A4FA8', 6, table - 6, wide - 12, 9)
    for (const corner of [5, wide - 9])
      roundThing(brush, YELLOW, corner, table - 1, 4, 4)
    if (isOver)
      return oval(brush, '#5B3684', 13, table - 4, wide - 26, 3)
    outlined(brush, '#C9973F', 12, table - 7, wide - 24, 4)
    roundThing(brush, '#D9A84E', 10, table - 9, 8, 8)
  })
}

export function paintHooplaStall(isOver: boolean) {
  return paintStall(64, 0, 'HOOPLA', (brush, _wide, table) => {
    const [, other, bright] = partyNow()
    for (const [index, prize] of (['duck', 'teapot', 'gnome'] as const).entries()) {
      const x = 13 + index * 19
      if (isOver) {
      // Fallen over, which was the idea.
        outlined(brush, index % 2 ? bright : other, x - 6, table - 4, 12, 6)
        continue
      }
      outlined(brush, index % 2 ? bright : other, x - 5, table - 4, 11, 6)
      paintPrize(brush, prize, x, table - 3)
    }
    paintRingLying(brush, isOver ? 20 : 24, table - (isOver ? 6 : 3), 17, 7, true)
  }, PAST_THE_LAMP)
}

export function paintBearStall(isOver: boolean) {
  return paintStall(48, 2, 'NAME ME', (brush, wide, table) => {
    const middle = Math.floor(wide / 2) + 9
    const [main, pale, dark] = ['#B9783F', '#F2D3A2', '#8F5729']
    roundThing(brush, main, middle - 9, table - 13, 18, 16)
    oval(brush, pale, middle - 5, table - 9, 10, 10)
    for (const ear of [-8, 3])
      roundThing(brush, main, middle + ear, table - 26, 6, 6)
    roundThing(brush, main, middle - 8, table - 25, 16, 14)
    roundThing(brush, pale, middle - 4, table - 18, 8, 6)
    box(brush, PLUM, middle - 1, table - 17, 3, 2)
    for (const eye of [-5, 4])
      box(brush, PLUM, middle + eye, table - 20, 2, 2)
    box(brush, dark, middle - 7, table + 1, 14, 1)
    box(brush, CORAL, middle - 4, table - 12, 8, 2)
    if (isOver) {
      outlined(brush, CREAM, middle - 6, table - 9, 12, 7)
      box(brush, PLUM, middle - 4, table - 6, 8, 1)
    }
  })
}

/** What Bex has been up all night with. By the end there is one left, and it is a rock cake. */
export function paintCakes(isOver: boolean) {
  return paintPartyTable(48, { up: 20, things: isOver
    ? [[4, urn], [22, (brush, x, y) => {
        roundThing(brush, CREAM, x, y, 18, 5)
        roundThing(brush, '#8F5729', x + 5, y - 5, 9, 7)
      }]]
    : [[2, urn], [16, cake], [33, (brush, x, y) => {
        roundThing(brush, CREAM, x - 1, y, 15, 5)
        for (const [across, up, colour] of [[0, 4, '#FBC9DB'], [5, 4, YELLOW], [3, 8, '#8FD6CC'], [8, 5, CORAL]] as const) {
          roundThing(brush, '#C98A62', x + across, y - up + 1, 6, 6)
          box(brush, colour, x + across + 1, y - up + 1, 4, 2)
        }
      }]] })
}
