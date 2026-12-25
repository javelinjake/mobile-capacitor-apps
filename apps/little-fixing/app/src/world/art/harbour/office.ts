import type { Front } from '../kit/buildings'
import type { Brush } from '../paint'
import { write, writeMiddle } from '../kit/letters'
import { roof } from '../kit/roofs'
import { line, oval, roundThing } from '../kit/shapes'
import { PAINTS } from '../kit/signs'
import { box, CORAL, CREAM, outlined, picture, PLUM, YELLOW } from '../paint'

/** Noor's end of the old quay: the office, its clock, and the crane. */

export const OFFICE_X = 144

/** Cream boards and a red roof. The clock goes on the bare bit of wall at the right. 96 across, and the door is 14 along. */
export const office: Front = {
  width: 96,
  height: 64,
  wall: 'cream',
  finish: 'boards',
  foot: 'stone',
  roof: { colour: 'red', deep: 26, lean: 7 },
  fascias: [{ x: 4, y: 5, width: 56, words: 'Harbour', board: PAINTS.navy }],
  windows: [],
  doors: [{ x: 14, colour: PAINTS.teal, isGlazed: true, hasStep: true }],
}

/** A little room on the roof to see the whole harbour from. 28 wide; `feet` is where it meets the tiles. */
export function paintLookout(brush: Brush, x: number, feet: number) {
  outlined(brush, CREAM, x, feet - 20, 28, 21)
  box(brush, '#D8C9AC', x + 22, feet - 19, 5, 19)
  outlined(brush, '#6FA9C9', x + 3, feet - 15, 22, 11)
  box(brush, '#A9D6E8', x + 4, feet - 14, 8, 4)
  for (const bar of [10, 17])
    box(brush, PLUM, x + bar, feet - 15, 1, 11)
  roof(brush, x - 3, feet - 31, 34, { colour: 'red', deep: 13, lean: 5 })
}

/** What the lookout's windows look like with a lamp on. */
export function lookoutLit(brush: Brush, x: number, feet: number) {
  for (const [from, wide] of [[4, 6], [11, 6], [18, 6]] as const)
    box(brush, '#FFD98A', x + from, feet - 14, wide, 9)
  box(brush, '#FFF3C4', x + 4, feet - 14, 6, 4)
}

/** How many places the tide clock's hand can point: a tide is twelve hours and 25 minutes. */
export const TIDES = 16
const FACE = 31

/**
 * The tide clock, 37 by 44: high water at the top, low at the bottom, and the sea painted across the middle. With no hand there
 * is only the pin, and a slate that says SOON.
 */
export function paintTideClock(hand: number | null, frame = 0) {
  return picture(37, 44, (brush) => {
    roundThing(brush, '#33456E', 1, 0, 35, 35)
    oval(brush, '#6F8FCB', 3, 1, 31, 31)
    oval(brush, CREAM, 3, 2, FACE, FACE)
    // Below half way is the sea.
    for (let x = 0; x < FACE; x++) {
      const half = Math.sqrt(15.5 ** 2 - (x + 0.5 - 15.5) ** 2)
      const top = 18 + Math.round(1.2 * Math.sin((x + frame * 4) / 2.6))
      const foot = 2 + Math.round(15.5 + half) - 1
      if (foot > top) {
        box(brush, '#6FA9C9', 3 + x, top, 1, foot - top)
        box(brush, '#D3EEF6', 3 + x, top, 1, 1)
      }
    }
    for (let mark = 0; mark < 12; mark++) {
      const angle = mark / 12 * Math.PI * 2
      const isBig = mark % 3 === 0
      box(brush, isBig ? CORAL : '#8A5A3C', Math.round(18 + Math.sin(angle) * 13), Math.round(17 - Math.cos(angle) * 13), isBig ? 2 : 1, isBig ? 2 : 1)
    }
    if (hand !== null) {
      const angle = hand / TIDES * Math.PI * 2
      line(brush, PLUM, 18, 17, Math.round(18 + Math.sin(angle) * 11), Math.round(17 - Math.cos(angle) * 11), 2)
      line(brush, CORAL, 18, 17, Math.round(18 + Math.sin(angle) * 8), Math.round(17 - Math.cos(angle) * 8), 1)
    }
    roundThing(brush, hand === null ? '#8E8598' : YELLOW, 16, 15, 5, 5)
    outlined(brush, hand === null ? '#4A4358' : '#33456E', 5, 34, 27, 10)
    if (hand === null)
      write(brush, 'soon', 9, 37, '#D8C9AC')
    else
      writeMiddle(brush, 'tide', 5, 37, 27, '#FFF3DC')
  })
}
