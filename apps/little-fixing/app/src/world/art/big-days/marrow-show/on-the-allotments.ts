import type { Grower } from '@ld/little-fixing-core'
import { paintPartyTable, partyNow } from '../../kit/big-days'
import { wordsWide, write, writeMiddle } from '../../kit/letters'
import { oval, roundThing } from '../../kit/shapes'
import { box, CORAL, CREAM, outlined, picture, PLUM, shade, YELLOW } from '../../paint'
import { drawMarrow, drawRosette } from './marrow'

/** The Marrow Show as it stands on the grass: six on a white cloth, a board with a lot of dittos on it, and the soup. */

/** Whose they are changes every year. How they look from over by the beans does not. */
const SIX: readonly [Grower, length: number, middle: number][] = [['Kit', 300, 100], ['Fitz', 420, 140], ['Bex', 450, 150], ['Wren', 390, 150], ['Len', 480, 130], ['Pat', 330, 110]]
const SCALE = 0.044
/** From the top of the picture to the back of the cloth, with a rosette standing up in it. */
const UP = 13

export function paintMarrowTable(isOver: boolean) {
  const wide = 9 * 16
  const [main] = partyNow()
  return picture(wide, UP + 25, (brush) => {
    shade(brush, 0, UP + 20, wide, 5, 0.3)
    outlined(brush, '#FFFFFF', 0, UP, wide, 23)
    box(brush, '#EFE9F4', 1, UP + 9, wide - 2, 13)
    box(brush, '#D9CFE4', 1, UP + 9, wide - 2, 1)
    box(brush, main, 1, UP + 19, wide - 2, 2)
    for (let fold = 8; fold < wide - 4; fold += 12)
      box(brush, '#DED5E8', fold, UP + 11, 1, 8)
    SIX.forEach(([who, length, middle], index) => {
      const x = 4 + index * 23
      drawMarrow(brush, who, { length, middle, stalk: middle / 2 }, x, UP + 7, SCALE)
      outlined(brush, CREAM, x + 6, UP + 11, 9, 6)
      box(brush, '#B9A68A', x + 8, UP + 13, 5, 1)
    })
    if (isOver)
      [2, 1, 4].forEach((at, place) => drawRosette(brush, place, 4 + at * 23 + 16, UP - 5))
  })
}

/** Who has won, and next to it who came second, which somebody got tired of writing. */
export function paintWinners(isOver: boolean) {
  const wide = 40
  return picture(wide, 46, (brush) => {
    shade(brush, 2, 42, wide - 4, 4, 0.3)
    for (const leg of [5, wide - 9])
      outlined(brush, '#8A5A3C', leg, 26, 4, 18)
    outlined(brush, '#8A5A3C', 0, 5, wide, 30)
    box(brush, '#3E6B57', 2, 7, wide - 4, 26)
    box(brush, '#335A49', 2, 30, wide - 4, 3)
    writeMiddle(brush, '1ST 2ND', 0, 9, wide, YELLOW)
    for (let row = 0; row < 3; row++) {
      box(brush, '#CFE0D4', 5, 18 + row * 5, 7 + (row * 5) % 7, 1)
      if (row === 0)
        write(brush, 'FITZ', wide - 6 - wordsWide('FITZ'), 16, CREAM)
      else if (row === 1 || isOver)
        write(brush, '’’', 27, 17 + row * 5, CREAM)
    }
    roundThing(brush, CORAL, wide / 2 - 5, 0, 10, 9)
    roundThing(brush, YELLOW, wide / 2 - 3, 2, 6, 5)
  })
}

/** Marrow soup. There is no other sort today. */
export function paintSoup(isOver: boolean) {
  return paintPartyTable(48, { up: 16, things: [
    [5, (brush, x, y) => {
      outlined(brush, '#C9CED8', x, y - 11, 20, 13)
      box(brush, '#98A1B3', x + 14, y - 10, 5, 11)
      box(brush, '#EEF2F6', x + 2, y - 9, 2, 9)
      for (const side of [-3, 19])
        outlined(brush, '#98A1B3', x + side, y - 8, 4, 4)
      oval(brush, PLUM, x, y - 14, 20, 6)
      oval(brush, '#9CC65A', x + 1, y - 13, 18, 4)
      box(brush, '#C9E08C', x + 5, y - 12, 4, 1)
      // A ladle, as long as it has not all gone.
      outlined(brush, '#D9A86C', x + (isOver ? 12 : 9), y - 21, 3, 10)
    }],
    [29, (brush, x, y) => {
      for (let bowl = 0; bowl < (isOver ? 1 : 3); bowl++) {
        outlined(brush, CREAM, x, y - 2 - bowl * 3, 12, 4)
        box(brush, CORAL, x + 1, y - 1 - bowl * 3, 10, 1)
      }
    }],
  ] })
}
