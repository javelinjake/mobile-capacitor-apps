import type { Brush } from '../paint'
import { tones } from '../kit/colours'
import { paintCup, paintCupPile, paintPlate, paintTeapot } from '../kit/cookery'
import { paintCounter } from '../kit/counters'
import { paintBench, paintStool, paintTable } from '../kit/furniture'
import { oval, roundThing } from '../kit/shapes'
import { box, CORAL, CREAM, outlined, picture, PLUM, shade } from '../paint'
import { paintVisitor } from '../people'

/** The canteen: under dust, and then with tea at ten and three. */

/** The counter, 96 by 39 and what stands on it. The urn is a sprite of its own. */
export function paintCanteenCounter(isOpen: boolean) {
  const on = isOpen
    ? [{ what: paintCupPile(), x: 38 }, { what: paintPlate('bun'), x: 68, y: 9 }, { what: paintPlate('cake'), x: 81, y: 9 }]
    : [{ what: paintCupPile(), x: 40 }]
  return picture(96, 60, (brush) => {
    const counter = paintCounter({ wide: 96, front: 'cream', worktop: 'steel', on })
    brush.drawImage(counter, 0, 60 - counter.height)
    if (!isOpen)
      dust(brush, 60 - 36, 96)
  })
}

function dust(brush: Brush, y: number, wide: number) {
  box(brush, 'rgba(232, 226, 242, 0.4)', 1, y, wide - 2, 9)
}

/** The size of a small pony. It has a dent, and there is a mug under it, tap or no tap. 30 by 42. */
export function paintBigUrn(hasTap: boolean) {
  const steel = tones('steel')
  const brass = tones('brass')
  return picture(32, 42, (brush) => {
    outlined(brush, PLUM, 12, 0, 7, 5)
    roundThing(brush, brass.main, 13, 0, 5, 4)
    outlined(brush, steel.shade, 4, 4, 23, 7)
    box(brush, steel.light, 7, 5, 11, 1)
    outlined(brush, steel.main, 1, 9, 29, 26)
    box(brush, steel.light, 3, 10, 5, 23)
    box(brush, '#FFFFFF', 4, 12, 1, 18)
    box(brush, steel.shade, 21, 10, 4, 24)
    box(brush, steel.dark, 25, 10, 4, 24)
    for (const band of [13, 31])
      box(brush, brass.main, 2, band, 27, 2)
    for (const side of [0, 27])
      outlined(brush, brass.shade, side, 17, 4, 7)
    // The dent anybody would know anywhere.
    oval(brush, steel.shade, 8, 17, 7, 6)
    box(brush, steel.light, 9, 22, 6, 1)
    outlined(brush, '#3A3458', 3, 34, 25, 7)
    if (hasTap) {
      outlined(brush, brass.main, 13, 24, 5, 9)
      outlined(brush, CORAL, 11, 21, 9, 4)
      box(brush, '#5BE0A0', 24, 37, 2, 2)
    }
    else {
      box(brush, PLUM, 14, 25, 3, 3)
    }
    // Her mug.
    roundThing(brush, '#4F8FCB', 12, 34, 8, 8)
    box(brush, '#7DB2E0', 13, 35, 2, 5)
    box(brush, PLUM, 19, 36, 2, 4)
    if (hasTap)
      box(brush, '#A2683A', 14, 35, 4, 1)
  })
}

export type Table = 'dusty' | 'laid'

/** One long table. Its benches are sprites of their own, so people can sit between. 66 by 30. */
export function paintLongTable(look: Table, isDominoes: boolean) {
  return picture(66, 34, (brush) => {
    const table = paintTable({ wide: 66, deep: 20, tone: 'steel' })
    brush.drawImage(table, 0, 34 - table.height)
    const y = 34 - table.height
    if (look === 'dusty') {
      box(brush, 'rgba(232, 226, 242, 0.5)', 1, y + 1, 64, 15)
      for (const [x, down] of [[8, 3], [15, 7], [24, 4], [31, 8], [40, 3], [47, 7], [56, 4]] as const)
        ring(brush, x, y + down)
      // The stools are up, all but one.
      if (!isDominoes) {
        for (const x of [4, 24, 48])
          brush.drawImage(upsideDown(paintStool({ seat: 'teal' })), x, y - 7)
      }
    }
    if (isDominoes)
      dominoes(brush, 14, y + 6, look === 'laid')
    if (look !== 'laid')
      return
    brush.drawImage(paintCup({ saucer: 'teal' }), 4, y + 1)
    brush.drawImage(paintCup({ tone: 'coral' }), 50, y + 6)
    if (!isDominoes) {
      brush.drawImage(paintTeapot({ tone: 'yellow' }), 24, y - 5)
      brush.drawImage(paintPlate('biscuits'), 38, y + 1)
      ring(brush, 17, y + 8)
    }
  })
}

function upsideDown(stool: HTMLCanvasElement) {
  return picture(stool.width, 15, (brush) => {
    brush.translate(0, 15)
    brush.scale(1, -1)
    brush.drawImage(stool, 0, 0)
  })
}

function ring(brush: Brush, x: number, y: number) {
  oval(brush, '#8A6A72', x, y, 7, 5)
  oval(brush, '#B9BCCB', x + 1, y + 1, 5, 3)
}

function dominoes(brush: Brush, x: number, y: number, isOver: boolean) {
  const laid = isOver ? 6 : 4
  for (let tile = 0; tile < laid; tile++) {
    const isAcross = tile % 3 !== 1
    const [left, down] = [x + tile * 6, y + (tile % 3 === 1 ? -2 : 0)]
    box(brush, PLUM, left, down, isAcross ? 7 : 4, isAcross ? 4 : 7)
    box(brush, CREAM, left + 1, down + 1, isAcross ? 5 : 2, isAcross ? 2 : 5)
    box(brush, PLUM, left + 2, down + 1, 1, 1)
  }
}

/** The bench on the far side of a table, or on this side. 60 by 16. */
export const paintLongBench = () => paintBench({ wide: 60, tone: 'honey' })

/** Somebody sitting down to their tea: from the front behind the table, or from the back on this side of it. */
export function paintSitting(index: number, isBack: boolean, frame: 'still' | 'sip') {
  const person = paintVisitor(index)[isBack ? 'up' : 'down'].stand
  return picture(16, 24, (brush) => {
    // Down to the lap: the rest is under the table, or behind the bench.
    brush.drawImage(person, 0, 0, person.width, 20, 1, isBack ? 2 : 4, person.width, 20)
    if (frame === 'sip' && !isBack) {
      box(brush, PLUM, 5, 15, 6, 5)
      box(brush, CREAM, 6, 16, 4, 3)
    }
  })
}

/** Trays, and what is left of the pie. 18 by 40. */
export function paintTrays(isOpen: boolean) {
  const steel = tones('steel')
  return picture(18, 42, (brush) => {
    shade(brush, 1, 38, 16, 4)
    for (const post of [1, 14])
      outlined(brush, steel.shade, post, 0, 3, 40)
    for (let tray = 0; tray < 5; tray++) {
      outlined(brush, tray % 2 === 0 ? tones('coral').main : tones('teal').main, 0, 3 + tray * 7, 18, 4)
      if (isOpen && tray % 2 === 0)
        roundThing(brush, '#D6995E', 5, tray * 7, 8, 5)
    }
  })
}
