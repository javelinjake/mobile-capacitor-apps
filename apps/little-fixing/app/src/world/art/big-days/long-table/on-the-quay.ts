import { longTableGame } from '@ld/little-fixing-core'
import { partyNow } from '../../kit/big-days'
import { oval, roundThing } from '../../kit/shapes'
import { box, CORAL, CREAM, outlined, picture, PLUM, shade, YELLOW } from '../../paint'
import { tableFromTheSide } from './tables'

/** The same row in the village, as you walk up to it: this year’s own tables, as tall as they are, and level once somebody has seen to it. */

/** Eleven tiles of quay for eight tables. */
export const ROW_WIDE = 11 * 16
/** Room for what is on it, and from the ground to the top of the tallest. */
const [ON_IT, TALL] = [12, 18]

/** Half as steep as it is on the page, because here you are looking down on it. */
const lower = (rings: number) => Math.round(rings * 1.5)

const DISHES = [
  // Potatoes, peas, a jelly, bread, a pie, honey, a bowl of leaves and a cake.
  ['#E9C98A', '#FFF0C8'],
  ['#5FB36A', '#A5DE8C'],
  [CORAL, '#F78E7C'],
  ['#C98A4E', '#E9B479'],
  ['#D6995E', '#FFE08A'],
  ['#F0A92E', '#FFE08A'],
  ['#48B06E', '#7FD48E'],
  ['#FBC9DB', '#FFFFFF'],
] as const

/** `look` is the dice, the day and how it went, or `before`: all there is to know about how the row looks. */
export function paintRowOnTheQuay(look: string) {
  const [seed, day, how] = look.split('/') as [string, string, string]
  const { tables, needs } = longTableGame.longTableFor({ seed: Number(seed), day: Number(day) })
  const isLevel = how === 'gravy' || how === 'mats' || how === 'left'
  const each = Math.floor(ROW_WIDE / tables.length)
  const ground = ON_IT + TALL + 7
  return picture(ROW_WIDE, ground + 2, (brush) => {
    shade(brush, 0, ground - 3, ROW_WIDE, 5, 0.3)
    tables.forEach((id, index) => {
      const x = index * each
      const down = isLevel ? 0 : lower(needs[index]!)
      tableFromTheSide(brush, id, x, ON_IT + 4 + down, each - 1, ground, 0)
      // You see the top of it from here, with a cloth on.
      const [main, , , pale] = partyNow()
      outlined(brush, index % 2 === 0 ? pale : main, x, ON_IT - 3 + down, each - 1, 9)
      box(brush, 'rgba(255, 255, 255, 0.45)', x + 1, ON_IT - 2 + down, each - 3, 1)
      const [food, shine] = DISHES[index % DISHES.length]!
      roundThing(brush, CREAM, x + 4, ON_IT - 1 + down, 13, 6)
      if (how !== 'before' && index % 3 === 1)
        return
      roundThing(brush, food, x + 6, ON_IT - 4 + down, 9, 7)
      oval(brush, shine, x + 7, ON_IT - 3 + down, 4, 2)
    })
    if (how === 'spilt') {
      // It has dried in the sun by the time you have had some.
      oval(brush, '#8A5A3C', 60, ground - 5, 34, 5)
      oval(brush, '#A2683A', 64, ground - 4, 20, 2)
    }
  })
}

/** It holds forty, and it was a dustbin. */
export function paintPot(isEmpty: boolean) {
  return picture(18, 24, (brush) => {
    shade(brush, 0, 19, 18, 5, 0.3)
    outlined(brush, '#C9CED8', 1, 5, 16, 18)
    box(brush, '#EEF2F6', 3, 7, 2, 14)
    box(brush, '#98A1B3', 13, 7, 3, 15)
    for (const rib of [11, 16])
      box(brush, '#98A1B3', 2, rib, 14, 1)
    roundThing(brush, '#98A1B3', 0, 1, 18, 8)
    oval(brush, isEmpty ? '#5A5280' : '#7A4A2B', 2, 2, 14, 5)
    if (isEmpty)
      return
    oval(brush, '#A2683A', 4, 3, 7, 2)
    box(brush, PLUM, 11, 0, 2, 4)
    box(brush, YELLOW, 12, 0, 1, 3)
  })
}
