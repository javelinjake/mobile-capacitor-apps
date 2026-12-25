import { tones } from '../kit/colours'
import { writeMiddle } from '../kit/letters'
import { paintConveyor, paintDustSheet } from '../kit/machines'
import { roundThing } from '../kit/shapes'
import { paintBox, paintParcelPacked } from '../kit/small-things'
import { box, CORAL, CREAM, mirrored, outlined, picture, PLUM, shade, YELLOW } from '../paint'
import { BELT } from './shape'

/** Where the parcels go out: the belt, what is on it, and what is still under sheets. */

/** The belt, with the end that has lost its roller at the left, where you walk up to it. */
export const paintBelt = (hasRoller: boolean, frame: number) => mirrored(paintConveyor({ wide: BELT.wide, frame, hasRoller }))

/** The hatch the boxes come out of, in the right-hand wall, with strips of rubber across it. 34 by 52. */
export function paintHatch() {
  const iron = tones('iron')
  return picture(34, 54, (brush) => {
    outlined(brush, iron.main, 0, 0, 34, 53)
    box(brush, iron.light, 1, 1, 32, 2)
    box(brush, iron.shade, 1, 11, 32, 3)
    box(brush, PLUM, 0, 14, 30, 28)
    for (let strip = 0; strip < 5; strip++) {
      box(brush, strip % 2 === 0 ? '#5F6078' : '#4A4A62', 1 + strip * 6, 14, 5, 23 + (strip * 3) % 4)
      box(brush, '#8D91B0', 1 + strip * 6, 14, 1, 20)
    }
    for (let stripe = 2; stripe < 30; stripe += 8) {
      box(brush, YELLOW, stripe, 5, 4, 4)
      box(brush, PLUM, stripe + 4, 5, 4, 4)
    }
  })
}

export type Load = 'big' | 'small' | 'packed' | 'sandwich'
export const LOADS: Load[] = ['big', 'packed', 'small', 'packed', 'big']

/** What comes down it. */
export function paintLoad(load: Load) {
  if (load === 'packed')
    return paintParcelPacked()
  if (load === 'sandwich')
    return paintSandwich()
  return load === 'big' ? paintBox({ wide: 18, tall: 16 }) : paintBox({ wide: 14, tall: 12 })
}

/** Somebody's lunch, to see. On a plate, because they are not an animal. 16 by 10. */
function paintSandwich() {
  return picture(18, 12, (brush) => {
    box(brush, PLUM, 1, 7, 16, 4)
    box(brush, PLUM, 0, 8, 18, 2)
    box(brush, '#FFFDF4', 1, 8, 16, 2)
    outlined(brush, '#F7E3BC', 3, 0, 12, 9)
    box(brush, '#C98B56', 4, 1, 10, 1)
    box(brush, '#48B06E', 4, 4, 10, 1)
    box(brush, CORAL, 4, 5, 10, 1)
    box(brush, '#E8D3A6', 4, 6, 10, 2)
  })
}

/** The cage at the end, that the boxes roll into. Emptier before the belt goes round. 22 by 44. */
export function paintCage(isFull: boolean) {
  const steel = tones('steel')
  return picture(20, 46, (brush) => {
    shade(brush, 1, 42, 18, 4)
    if (isFull) {
      brush.drawImage(paintBox({ wide: 15, tall: 13 }), 3, 27)
      brush.drawImage(paintParcelPacked({ string: '#2B9C8F' }), 2, 17)
      brush.drawImage(paintBox({ wide: 13, tall: 11 }), 4, 7)
    }
    for (const y of [4, 14, 24, 34, 41])
      box(brush, steel.shade, 1, y, 18, 1)
    for (const x of [0, 6, 12, 18]) {
      box(brush, PLUM, x, 2, 2, 41)
      box(brush, steel.main, x, 3, 1, 38)
    }
    for (const x of [1, 14])
      box(brush, PLUM, x, 42, 4, 3)
  })
}

/** Machines that are not there. The sheets have held the shape out of habit. Three of them, 82 by 80. */
export function paintSheets() {
  return picture(82, 86, (brush) => {
    brush.drawImage(paintDustSheet({ wide: 46, tall: 44 }), 34, 0)
    brush.drawImage(paintDustSheet({ wide: 34, tall: 36 }), 0, 16)
    brush.drawImage(paintDustSheet({ wide: 52, tall: 40 }), 26, 46)
    brush.drawImage(paintBox({ wide: 20, tall: 18 }), 2, 62)
    brush.drawImage(paintBox({ wide: 16, tall: 14 }), 4, 48)
    // A label on a string.
    box(brush, PLUM, 60, 62, 1, 5)
    outlined(brush, CREAM, 50, 66, 21, 9)
    writeMiddle(brush, 'Gone', 50, 68, 21, PLUM)
  })
}

/** A sheet over a table of printers that have not come yet. `wide` by 40. */
export function paintTableSheet(wide: number, salt: number) {
  return picture(wide, 44, (brush) => {
    const first = Math.round(wide * (0.42 + (salt % 3) * 0.08))
    brush.drawImage(paintDustSheet({ wide: first, tall: 36 + (salt * 5) % 8 }), 0, 44 - (36 + (salt * 5) % 8))
    brush.drawImage(paintDustSheet({ wide: wide - first - 3, tall: 40 - (salt * 3) % 7 }), first + 3, 44 - (40 - (salt * 3) % 7))
  })
}

/** A little iron truck on the rails, 40 by 32: rusty and empty, or with parcels to take to the door. */
export function paintLittleTruck(isFull: boolean) {
  const iron = tones('iron')
  return picture(40, 34, (brush) => {
    shade(brush, 2, 30, 36, 4, 0.3)
    if (isFull) {
      brush.drawImage(paintBox({ wide: 15, tall: 13 }), 4, 1)
      brush.drawImage(paintParcelPacked({ string: '#2B9C8F' }), 20, 4)
    }
    for (const x of [5, 24]) {
      roundThing(brush, '#3A3458', x, 21, 11, 11)
      roundThing(brush, '#9A92B4', x + 3, 24, 5, 5)
    }
    outlined(brush, iron.shade, 3, 22, 34, 4)
    outlined(brush, '#B9714F', 0, 11, 40, 13)
    box(brush, '#E3A27F', 1, 12, 38, 1)
    box(brush, '#8A4A39', 1, 20, 38, 3)
    for (const strap of [6, 31]) {
      box(brush, iron.main, strap, 11, 3, 13)
      box(brush, iron.light, strap, 11, 1, 13)
    }
    writeMiddle(brush, 'M F', 9, 15, 22, '#FFE0B3')
  })
}
