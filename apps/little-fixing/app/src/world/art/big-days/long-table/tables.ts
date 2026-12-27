import type { longTableGame } from '@ld/little-fixing-core'
import type { Tone } from '../../kit/colours'
import type { Brush } from '../../paint'
import { tones } from '../../kit/colours'
import { line, roundThing } from '../../kit/shapes'
import { box, CORAL, CREAM, outlined, PLUM } from '../../paint'

/** Everybody’s own table, from the side: for the row on the quay and the same row on the page. */

export type TableId = longTableGame.TableId
/** What is under the top: from `y` down to `bottom`, `wide` across. As short as 7, or as tall as anybody likes. */
type Under = (brush: Brush, x: number, y: number, wide: number, bottom: number) => void

/** Two legs, one at each side. */
function legs(tone: Tone, thick = 3): Under {
  return (brush, x, y, wide, bottom) => {
    const { main, light } = tones(tone)
    for (const leg of [x + 1, x + wide - thick - 3]) {
      outlined(brush, main, leg, y - 1, thick + 2, bottom - y + 1)
      box(brush, light, leg + 1, y, 1, bottom - y - 1)
    }
  }
}

/** Two legs that cross, for anything that folds up. */
function crossed(colour: string): Under {
  return (brush, x, y, wide, bottom) => {
    line(brush, PLUM, x + 2, y, x + wide - 5, bottom - 2, 3)
    line(brush, PLUM, x + wide - 5, y, x + 2, bottom - 2, 3)
    line(brush, colour, x + 3, y, x + wide - 4, bottom - 2)
    line(brush, colour, x + wide - 4, y, x + 3, bottom - 2)
  }
}

/** A box or a barrel: it fills the whole space, whatever that is. */
const filled = (put: (brush: Brush, x: number, y: number, wide: number, tall: number) => void): Under => (brush, x, y, wide, bottom) => put(brush, x + 2, y - 1, wide - 4, bottom - y + 1)

const TABLES: Record<TableId, { top: Tone, under: Under }> = {
  kitchen: { top: 'honey', under: (brush, x, y, wide, bottom) => {
    legs('honey')(brush, x, y, wide, bottom)
    outlined(brush, tones('honey').light, x + 4, y - 1, wide - 8, 6)
    box(brush, PLUM, x + Math.floor(wide / 2) - 1, y + 1, 2, 1)
  } },
  cafe: { top: 'cream', under: (brush, x, y, wide, bottom) => {
    const middle = x + Math.floor(wide / 2)
    outlined(brush, tones('iron').main, middle - 2, y - 1, 4, bottom - y)
    outlined(brush, tones('iron').main, middle - 7, bottom - 3, 14, 3)
  } },
  desk: { top: 'chestnut', under: (brush, x, y, wide, bottom) => {
    legs('chestnut')(brush, x, y, wide, bottom)
    const deep = Math.min(9, bottom - y - 1)
    outlined(brush, tones('chestnut').main, x + wide - 10, y - 1, 9, deep)
    box(brush, tones('brass').main, x + wide - 7, y + 1, 3, 1)
    box(brush, tones('brass').main, x + wide - 7, y + Math.min(5, deep - 3), 3, 1)
  } },
  potting: { top: 'green', under: (brush, x, y, wide, bottom) => {
    legs('green')(brush, x, y, wide, bottom)
    box(brush, PLUM, x + 4, bottom - 6, wide - 8, 3)
    box(brush, tones('green').shade, x + 4, bottom - 5, wide - 8, 1)
  } },
  vice: { top: 'walnut', under: (brush, x, y, wide, bottom) => {
    legs('walnut', 4)(brush, x, y, wide, bottom)
    outlined(brush, tones('steel').main, x + 3, y - 1, 7, 6)
    box(brush, PLUM, x + 1, y + 2, 2, 1)
  } },
  barrel: { top: 'chestnut', under: filled((brush, x, y, wide, tall) => {
    outlined(brush, '#A2683A', x + 1, y, wide - 2, tall)
    box(brush, PLUM, x, y + 2, 1, tall - 4)
    box(brush, PLUM, x + wide - 1, y + 2, 1, tall - 4)
    for (const stave of [4, 8, 12])
      box(brush, '#7A4A2B', x + stave, y + 1, 1, tall - 2)
    for (const hoop of [2, tall - 5])
      box(brush, '#98A1B3', x + 1, y + hoop, wide - 2, 2)
  }) },
  crates: { top: 'honey', under: filled((brush, x, y, wide, tall) => {
    outlined(brush, '#D9A86C', x, y, wide, tall)
    for (let slat = 4; slat < tall - 1; slat += 4)
      box(brush, '#8A5A3C', x + 1, y + slat, wide - 2, 1)
    box(brush, PLUM, x + 5, y + 1, 1, tall - 2)
    box(brush, PLUM, x + wide - 6, y + 1, 1, tall - 2)
  }) },
  card: { top: 'teal', under: crossed('#C9CED8') },
  trestle: { top: 'honey', under: (brush, x, y, wide, bottom) => {
    const middle = x + Math.floor(wide / 2) - 1
    for (const to of [x + 1, x + wide - 4]) {
      line(brush, PLUM, middle, y, to, bottom - 2, 3)
      line(brush, '#E9B479', middle + 1, y, to + 1, bottom - 2)
    }
    box(brush, PLUM, x + 5, bottom - Math.min(6, bottom - y - 1), wide - 10, 1)
  } },
  sewing: { top: 'walnut', under: (brush, x, y, wide, bottom) => {
    legs('iron', 1)(brush, x, y, wide, bottom)
    const size = Math.min(11, bottom - y - 1)
    roundThing(brush, tones('iron').light, x + Math.floor((wide - size) / 2), bottom - size - 1, size, size)
    roundThing(brush, CREAM, x + Math.floor((wide - size) / 2) + 2, bottom - size + 1, size - 4, size - 4)
    box(brush, PLUM, x + 3, bottom - 2, wide - 6, 1)
  } },
  ironing: { top: 'blue', under: crossed('#EEF2F6') },
  school: { top: 'yellow', under: (brush, x, y, wide, bottom) => {
    legs('steel', 1)(brush, x, y, wide, bottom)
    outlined(brush, tones('yellow').shade, x + 3, y - 1, wide - 6, 5)
    outlined(brush, CORAL, x + 6, y + 1, 6, 3)
  } },
}

export const RING_TALL = 3
/** Yours are what you printed them in. Dov’s are washers. */
export const RING_COLOURS = { yours: { light: '#F78E7C', main: CORAL }, dovs: { light: '#EEF2F6', main: '#A9B1C2' } } as const
export type Whose = keyof typeof RING_COLOURS

export function ring(brush: Brush, x: number, y: number, whose: Whose, wide = 7) {
  box(brush, PLUM, x, y, wide, RING_TALL)
  box(brush, RING_COLOURS[whose].main, x + 1, y, wide - 2, RING_TALL - 1)
  box(brush, RING_COLOURS[whose].light, x + 1, y, 2, 1)
}

/**
 * One of them, with its top at `y` and its feet on the ground at `ground`, stood on as many rings as you like. The rings hold it
 * up, so the legs are only as long as they ever were.
 */
export function tableFromTheSide(brush: Brush, id: TableId, x: number, y: number, wide: number, ground: number, rings = 0, whose: Whose = 'yours') {
  const { top, under } = TABLES[id]
  const { light, main } = tones(top)
  const feet = ground - rings * RING_TALL
  under(brush, x, y + 3, wide, feet)
  outlined(brush, main, x, y, wide, 4)
  box(brush, light, x + 1, y + 1, wide - 2, 1)
  for (let one = 0; one < rings; one++) {
    for (const at of id === 'cafe' ? [x + Math.floor(wide / 2) - 4] : [x, x + wide - 7])
      ring(brush, at, ground - (one + 1) * RING_TALL, whose, id === 'cafe' ? 8 : 7)
  }
}
