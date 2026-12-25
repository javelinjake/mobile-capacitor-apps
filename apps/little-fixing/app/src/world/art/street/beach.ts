import type { Brush } from '../paint'
import { writeMiddle } from '../kit/letters'
import { hangs, line, oval } from '../kit/shapes'
import { box, CORAL, CREAM, outlined, picture, PLUM, shade, TEAL, YELLOW } from '../paint'

/** What is on the beach below the high street, and out on the water. */

const HUT = { width: 27, height: 42, step: 29 }
const HUTS = [
  { colour: '#4F8FCB', dark: '#3C74AD', door: CREAM },
  { colour: CORAL, dark: '#C94A3B', door: '#FFF3DC' },
  { colour: YELLOW, dark: '#D4932A', door: CREAM },
]
export const HUTS_WIDE = HUT.step * HUTS.length

/** Three beach huts, side by side and facing the sea. 87 by 42. */
export function paintBeachHuts() {
  return picture(HUTS_WIDE, HUT.height, (brush) => {
    HUTS.forEach((hut, index) => beachHut(brush, index * HUT.step, hut, index + 1))
  })
}

function beachHut(brush: Brush, x: number, { colour, dark, door }: typeof HUTS[number], number: number) {
  const { width, height } = HUT
  shade(brush, x + 1, height - 4, width + 1, 4, 0.22)
  // Boards going up, coloured and cream.
  outlined(brush, colour, x + 2, 13, width - 4, height - 16)
  for (let along = 3; along < width - 4; along += 6)
    box(brush, CREAM, x + along, 13, 3, height - 17)
  // The gable, a row at a time, with a white edge.
  for (let row = 0; row < 14; row++) {
    const half = row + 1
    const middle = x + Math.floor(width / 2)
    box(brush, PLUM, middle - half, row + 1, half * 2 + 1, 1)
    if (row > 0)
      box(brush, '#FFFFFF', middle - half + 1, row + 1, half * 2 - 1, 1)
    if (row > 3)
      box(brush, row === 4 ? dark : colour, middle - half + 4, row + 1, half * 2 - 7, 1)
  }
  box(brush, PLUM, x, 15, 3, 2)
  box(brush, PLUM, x + width - 3, 15, 3, 2)
  box(brush, dark, x + 3, 16, width - 6, 1)
  // Two doors, with a window in each.
  outlined(brush, door, x + 7, 20, 13, height - 24)
  box(brush, 'rgba(32, 18, 58, 0.4)', x + 13, 21, 1, height - 26)
  for (const pane of [x + 9, x + 15]) {
    box(brush, '#6FA9C9', pane, 23, 3, 5)
    box(brush, '#A9D6E8', pane, 23, 2, 2)
  }
  box(brush, colour, x + 8, height - 8, 11, 3)
  box(brush, '#C98622', x + 11, 31, 2, 1)
  box(brush, '#C98622', x + 14, 31, 2, 1)
  // Its number, on a plate where the gable is widest.
  box(brush, '#FFFFFF', x + 11, 9, 5, 7)
  writeMiddle(brush, String(number), x + 11, 10, 5, '#33456E')
  // Standing clear of the sand.
  outlined(brush, '#A2784A', x + 4, height - 5, 19, 4)
}

/** Little lights along the front of the huts, for `paintLit`. Give it the huts' own corner. */
export function hutLights(brush: Brush, x: number, feet: number) {
  const top = feet - HUT.height
  for (let bulb = 0; bulb <= 28; bulb++) {
    const along = bulb / 28
    const sag = hangs((along * 3) % 1, 4)
    box(brush, [CORAL, '#FFE08A', '#8FE0D6'][bulb % 3]!, x + Math.round(along * (HUTS_WIDE - 3)), top + 17 + sag, 1, 1)
  }
}

/** Three deckchairs for hire, folded, leaning on the railings. 36 by 28. */
export function paintFoldedDeckchairs() {
  return picture(38, 28, (brush) => {
    shade(brush, 0, 25, 37, 3)
    for (const [x, y, cloth] of [[0, 3, '#4F6FD0'], [13, 1, CORAL], [26, 4, TEAL]] as const)
      foldedDeckchair(brush, x, y, 27 - y, cloth)
  })
}

function foldedDeckchair(brush: Brush, x: number, y: number, tall: number, cloth: string) {
  // Four legs, crossed at the bottom, because it is folded and not a cupboard.
  for (const [from, to] of [[1, 3], [9, 7]] as const) {
    line(brush, PLUM, x + from - 1, y + tall - 2, x + to - 1, y + 14, 3)
    line(brush, '#D9A05E', x + from, y + tall - 2, x + to, y + 14)
  }
  for (const side of [0, 8]) {
    outlined(brush, '#D9A05E', x + side, y, 3, tall)
    box(brush, '#F0C485', x + side + 1, y + 1, 1, tall - 3)
  }
  box(brush, PLUM, x + 1, y + 1, 9, 17)
  for (let stripe = 0; stripe < 3; stripe++)
    box(brush, stripe === 1 ? CREAM : cloth, x + 2 + stripe * 2 + (stripe > 1 ? 1 : 0), y + 3, stripe === 1 ? 3 : 2, 14)
  box(brush, 'rgba(32, 18, 58, 0.18)', x + 2, y + 14, 7, 3)
  outlined(brush, '#D9A05E', x - 0, y, 11, 3)
}

/** A small boat with a big idea of itself. 26 by 30, its bottom row in the water. */
export function paintSailingBoat(frame: number) {
  return picture(28, 31, (brush) => {
    // The mast, and two sails full of wind.
    box(brush, PLUM, 14, 0, 2, 23)
    for (let row = 0; row < 18; row++) {
      const wide = Math.ceil((row + 1) * 0.62)
      box(brush, PLUM, 13 - wide, 2 + row, wide + 1, 1)
      box(brush, row > 5 && row < 9 ? CORAL : '#FFFFFF', 14 - wide, 2 + row, Math.max(0, wide - 1), 1)
      if (row > 3) {
        const jib = Math.ceil((row - 3) * 0.5)
        box(brush, PLUM, 16, 2 + row, jib + 1, 1)
        box(brush, '#F1E6D2', 16, 2 + row, jib, 1)
      }
    }
    box(brush, PLUM, 2, 20, 12, 1)
    // The hull.
    for (let row = 0; row < 6; row++) {
      box(brush, PLUM, 1 + row, 21 + row, 26 - row * 2, 1)
      box(brush, row === 0 ? CREAM : '#2B8C7E', 2 + row, 21 + row, Math.max(0, 24 - row * 2), 1)
    }
    // What it pushes in front of it, and leaves behind.
    const push = frame % 2
    box(brush, '#FFFFFF', 0 + push, 26, 5, 1)
    box(brush, '#D8F3F8', 6, 28 - push, 16, 1)
    box(brush, '#FFFFFF', 22 - push, 27, 5, 1)
  })
}

/** The lamp at its masthead, for when it is late home. */
export function paintSailingBoatLit() {
  return picture(28, 31, (brush) => {
    box(brush, '#FFF3C4', 13, 0, 4, 3)
    for (const [row, wide] of [[27, 4], [29, 2]] as const)
      box(brush, 'rgba(255, 233, 168, 0.7)', 15 - Math.floor(wide / 2), row, wide, 1)
  })
}

/** A ball on a rope, 11 by 12, to show where it gets deep. */
export function paintBuoy() {
  return picture(12, 14, (brush) => {
    oval(brush, 'rgba(255, 255, 255, 0.7)', 0, 10, 12, 4)
    oval(brush, PLUM, 1, 2, 10, 10)
    oval(brush, CORAL, 2, 3, 8, 8)
    box(brush, CREAM, 2, 6, 8, 2)
    box(brush, '#F7A596', 4, 4, 2, 1)
    box(brush, PLUM, 5, 0, 2, 3)
    box(brush, '#A9E0EC', 1, 11, 10, 1)
  })
}
