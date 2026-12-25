import type { Brush } from '../paint'
import { tones } from '../kit/colours'
import { mug } from '../kit/cupboards'
import { writeMiddle } from '../kit/letters'
import { paintWorkbench } from '../kit/machines'
import { line, oval, roundThing } from '../kit/shapes'
import { paintCrate } from '../kit/small-things'
import { box, CORAL, CREAM, outlined, picture, PLUM, shade, TEAL, YELLOW } from '../paint'

/** Small things about the works: what somebody left, and what has been put out since. */

const IRON = tones('iron')
const STEEL = tones('steel')

/** The clocking-in clock: a face, a slot, and a rack of cards beside it. Painted on the wall, 14 by 32, and the rack 10 more. */
export function timeClock(brush: Brush, x: number, y: number) {
  outlined(brush, tones('walnut').main, x, y, 15, 34)
  box(brush, tones('walnut').light, x + 1, y + 1, 13, 1)
  roundThing(brush, CREAM, x + 2, y + 2, 11, 11)
  line(brush, PLUM, x + 7, y + 7, x + 7, y + 4)
  line(brush, PLUM, x + 7, y + 7, x + 10, y + 8)
  outlined(brush, '#E9B13F', x + 3, y + 16, 9, 6)
  box(brush, PLUM, x + 5, y + 18, 5, 1)
  // Everybody's card, still in.
  outlined(brush, tones('walnut').shade, x + 17, y + 2, 10, 28)
  for (let card = 0; card < 5; card++) {
    box(brush, card === 3 ? '#FFE08A' : CREAM, x + 19, y + 5 + card * 5, 6, 3)
    box(brush, '#B9A98F', x + 19, y + 7 + card * 5, 6, 1)
  }
}

/** Mugs on their hooks, and a shelf of plates. Painted on the canteen wall, 62 wide. */
export function cupShelf(brush: Brush, x: number, y: number) {
  outlined(brush, tones('honey').main, x, y + 9, 64, 4)
  const colours = [CREAM, CORAL, TEAL, YELLOW, '#8FA3E8', CREAM, CORAL, '#8FA3E8']
  for (const [index, colour] of colours.entries()) {
    if (index === 5)
      continue
    mug(brush, colour, x + 2 + index * 8, y + 2)
  }
  shade(brush, x + 1, y + 13, 62, 2, 0.2)
}

/** Coats on the hooks again, and the cap that never left. 44 by 30. */
export function paintHooks(areCoatsIn: boolean) {
  return picture(44, 32, (brush) => {
    outlined(brush, tones('honey').shade, 0, 0, 44, 5)
    for (const hook of [5, 15, 25, 35])
      box(brush, '#FFE08A', hook, 2, 2, 4)
    // The cap.
    box(brush, PLUM, 21, 5, 11, 5)
    box(brush, '#7D74A8', 22, 5, 8, 3)
    box(brush, '#A79FCB', 23, 5, 3, 1)
    box(brush, '#5A5280', 21, 8, 11, 1)
    if (!areCoatsIn)
      return
    for (const [x, tone, tall] of [[1, 'coral', 23], [11, 'teal', 26], [33, 'yellow', 21]] as const) {
      const cloth = tones(tone)
      outlined(brush, cloth.main, x, 5, 10, tall)
      box(brush, cloth.light, x + 1, 8, 1, tall - 5)
      box(brush, cloth.shade, x + 7, 8, 2, tall - 5)
      box(brush, cloth.shade, x + 4, 8, 1, tall - 5)
    }
  })
}

/** The bench by the lockers, with the iron press on it, or the clean square where it stood. 34 by 48. */
export function paintPressBench(hasPress: boolean) {
  return picture(34, 48, (brush) => {
    brush.drawImage(paintWorkbench({ wide: 34, vice: false, clutter: false }), 0, 14)
    if (!hasPress) {
      oval(brush, 'rgba(240, 234, 250, 0.55)', 2, 19, 30, 9)
      box(brush, '#D6995E', 10, 20, 14, 7)
      box(brush, '#E9B479', 10, 20, 14, 1)
      return
    }
    // About the size of a toaster.
    shade(brush, 8, 27, 19, 2, 0.4)
    outlined(brush, IRON.main, 8, 20, 18, 8)
    box(brush, IRON.light, 9, 21, 16, 1)
    box(brush, '#FFE08A', 11, 24, 2, 2)
    box(brush, '#FFE08A', 20, 24, 2, 2)
    outlined(brush, IRON.shade, 10, 6, 4, 15)
    outlined(brush, IRON.main, 10, 4, 15, 7)
    box(brush, IRON.light, 11, 5, 13, 1)
    outlined(brush, STEEL.main, 18, 10, 5, 6)
    // Its handle, and a biscuit with two letters in it.
    line(brush, PLUM, 24, 5, 30, 0, 3)
    box(brush, CORAL, 29, 0, 3, 3)
    roundThing(brush, '#E9C78F', 16, 16, 9, 5)
    box(brush, '#8A5A3C', 19, 18, 1, 1)
    box(brush, '#8A5A3C', 21, 18, 1, 1)
  })
}

/** Four crates, and one of them is the right way up. 40 by 50. */
export function paintCrates() {
  return picture(38, 48, (brush) => {
    const crate = paintCrate()
    brush.drawImage(crate, 0, 28)
    brush.drawImage(crate, 18, 28)
    brush.drawImage(crate, 3, 13)
    // Hinges spilling out of the one on its side.
    outlined(brush, tones('honey').main, 21, 14, 16, 16)
    box(brush, '#5B3426', 23, 16, 12, 12)
    for (const [x, y] of [[25, 24], [29, 22], [31, 25], [26, 20]] as const) {
      box(brush, STEEL.main, x, y, 4, 3)
      box(brush, STEEL.dark, x + 2, y, 1, 3)
    }
    // The arrows, one each way.
    for (const [x, y, isUp] of [[9, 38, false], [27, 38, true], [12, 23, false]] as const) {
      box(brush, PLUM, x, y, 1, 5)
      box(brush, PLUM, x - 1, isUp ? y + 1 : y + 3, 3, 1)
    }
  })
}

/** Sand, sand, and sandwiches. 34 by 32. */
export function paintFireBuckets() {
  return picture(34, 36, (brush) => {
    shade(brush, 1, 32, 32, 4)
    outlined(brush, tones('chestnut').shade, 2, 0, 3, 34)
    outlined(brush, tones('chestnut').shade, 29, 0, 3, 34)
    outlined(brush, tones('chestnut').main, 0, 3, 34, 4)
    outlined(brush, tones('chestnut').main, 0, 28, 34, 4)
    for (const [index, x] of [1, 12, 23].entries()) {
      box(brush, PLUM, x + 4, 5, 2, 4)
      for (let row = 0; row < 12; row++) {
        const inset = Math.floor(row / 5)
        box(brush, PLUM, x + inset, 9 + row, 10 - inset * 2, 1)
        if (row > 0 && row < 11)
          box(brush, row < 3 ? '#F78E7C' : CORAL, x + 1 + inset, 9 + row, 8 - inset * 2, 1)
      }
      box(brush, index === 2 ? CREAM : '#E9C78F', x + 2, 8, 6, 2)
      if (index === 2)
        box(brush, '#48B06E', x + 2, 9, 6, 1)
      writeMiddle(brush, index === 2 ? 'S' : 'S', x, 13, 10, CREAM)
    }
  })
}

/** A bucket, with the rain in it, or a drop just landing. 14 by 14. */
export function paintBucket(isSplashing: boolean) {
  return picture(16, 17, (brush) => {
    shade(brush, 1, 14, 14, 3)
    for (let row = 0; row < 11; row++) {
      const inset = 1 + Math.floor(row / 4)
      box(brush, PLUM, inset, 5 + row, 14 - inset * 2 + 2, 1)
      if (row > 0 && row < 10)
        box(brush, '#98A1B3', inset + 1, 5 + row, 12 - inset * 2 + 2, 1)
    }
    box(brush, '#C9CED8', 3, 9, 2, 5)
    roundThing(brush, '#7FA8D8', 1, 3, 14, 6)
    box(brush, '#CFE3F7', 5, 5, 4, 1)
    if (isSplashing) {
      box(brush, '#E6F1FB', 4, 0, 1, 2)
      box(brush, '#E6F1FB', 11, 1, 1, 2)
      box(brush, '#E6F1FB', 6, 4, 4, 1)
    }
  })
}

/** Rain coming in, in long drops. Two looks of it. 40 by 96. */
export function paintRain(frame: number) {
  return picture(40, 104, (brush) => {
    for (let drop = 0; drop < 11; drop++) {
      const x = (drop * 17 + 5) % 38
      const y = (drop * 37 + frame * 26) % 96
      box(brush, 'rgba(214, 228, 248, 0.75)', x, y, 1, 7)
      box(brush, 'rgba(255, 255, 255, 0.9)', x, y + 5, 1, 2)
    }
  })
}

/** What the buckets miss. 44 by 26. */
export function paintPuddle() {
  return picture(48, 34, (brush) => {
    oval(brush, 'rgba(74, 92, 158, 0.55)', 2, 2, 40, 24)
    oval(brush, 'rgba(74, 92, 158, 0.55)', 24, 18, 22, 14)
    oval(brush, 'rgba(160, 190, 232, 0.6)', 8, 6, 26, 14)
    box(brush, 'rgba(255, 255, 255, 0.7)', 13, 9, 9, 1)
    box(brush, 'rgba(255, 255, 255, 0.7)', 28, 21, 7, 1)
  })
}

/** The square of sun, or of moon, that comes in once the skylight is mended. 60 by 56. */
export function paintSunSquare() {
  return picture(66, 58, (brush) => {
    for (let row = 0; row < 58; row++) {
      if (row % 29 === 28)
        continue
      const lean = Math.round(row * 0.28)
      for (const pane of [0, 17, 34])
        box(brush, '#FFF3C4', lean + pane, row, 15, 1)
    }
  })
}

/** Out of a cupboard, and into the only sun in the building. 20 by 26. */
export function paintDeckchair() {
  return picture(20, 26, (brush) => {
    shade(brush, 1, 23, 18, 3)
    for (const x of [1, 16]) {
      line(brush, PLUM, x, 1, x, 23, 3)
      box(brush, '#E9B479', x + 1, 2, 1, 21)
    }
    box(brush, PLUM, 3, 1, 14, 20)
    for (let stripe = 0; stripe < 12; stripe += 4) {
      box(brush, CORAL, 4 + stripe, 2, 2, 18)
      box(brush, CREAM, 6 + stripe, 2, 2, 18)
    }
    shade(brush, 4, 14, 12, 6, 0.18)
    box(brush, PLUM, 3, 13, 14, 1)
  })
}

/** Ida's chalks, in the tin a cake came in, and the one she has nearly finished. 16 by 15. */
export function paintChalks() {
  return picture(16, 17, (brush) => {
    shade(brush, 1, 13, 14, 4)
    for (const [x, y, colour] of [[2, 2, CREAM], [5, 0, YELLOW], [8, 3, CREAM], [11, 1, CORAL]] as const)
      outlined(brush, colour, x, y, 4, 9)
    outlined(brush, TEAL, 1, 6, 14, 9)
    box(brush, '#8FE3D9', 2, 7, 12, 1)
    box(brush, CREAM, 4, 9, 8, 3)
    outlined(brush, YELLOW, 10, 13, 6, 4)
  })
}
