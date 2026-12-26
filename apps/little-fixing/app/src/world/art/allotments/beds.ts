import type { Brush } from '../paint'
import { raisedBed, soil } from '../kit/ground'
import { wordsWide, writeMiddle } from '../kit/letters'
import { asEvergreen, plantedNow } from '../kit/months'
import { line, oval, pick, within } from '../kit/shapes'
import { vegetables } from '../kit/vegetables'
import { box, CORAL, CREAM, outlined, picture, PLUM, scatter, shade, YELLOW } from '../paint'

/** Everybody's own bit of ground. All but the compost and its steam go straight on to the grass. */

/** Fitz's onions and leeks, 48 by 142, in rows that set off straight and then think of something. */
export function fitzRows(brush: Brush, x: number, y: number) {
  soil(brush, x, y, 48, 142)
  box(brush, 'rgba(32, 18, 58, 0.24)', x, y + 142, 48, 2)
  for (let row = 0; row < 9; row++) {
    const top = y + 6 + row * 15
    const wander = (across: number) => Math.round(3 * Math.sin(across / 7 + row * 1.9))
    for (let across = 2; across < 46; across += 2) {
      box(brush, '#94633E', x + across, top + 8 + wander(across), 2, 1)
      box(brush, '#5F3B23', x + across, top + 10 + wander(across), 2, 2)
    }
    for (let plant = 0; plant < 6; plant++) {
      if (scatter(plant, row, 261) > 0.08)
        vegetables(brush, x + 3 + plant * 7, top + wander(plant * 7) - (row % 3 === 1 ? 2 : 0), 7, row % 3 === 1 ? 'leek' : 'onion', 0)
    }
  }
}

/** Wren's cabbages and the crows' : three rows behind the scarecrow, a place to walk, and one row in front. 166 by 84. */
export function cabbagePatch(brush: Brush, x: number, y: number) {
  soil(brush, x, y, 164, 84)
  for (let row = 0; row < 3; row++) {
    box(brush, '#5F3B23', x + 2, y + 15 + row * 14, 160, 2)
    for (let plant = 0; plant < 13; plant++) {
      const across = 4 + plant * 12 + (row % 2) * 3
      // Room for him to stand, and one that somebody has eaten.
      if ((row > 0 && across > 58 && across < 86) || (row === 0 && plant === 3) || across > 150)
        continue
      vegetables(brush, x + across, y + 5 + row * 14, 11, 'cabbage', 0)
    }
  }
  box(brush, '#94633E', x + 2, y + 51, 160, 1)
  for (let step = 0; step < 17; step++)
    box(brush, '#694226', x + 6 + step * 9, y + 54 + (step % 2) * 5, 3, 2)
  for (const across of [4, 16, 28, 116, 128, 140])
    vegetables(brush, x + across, y + 68, 11, 'cabbage', 0)
}

/** A label on a stick, with whose it is. */
function label(brush: Brush, words: string, x: number, y: number) {
  const wide = wordsWide(words) + 6
  outlined(brush, '#8A6B4A', x + Math.floor(wide / 2) - 1, y + 7, 3, 8)
  outlined(brush, '#FFF3DC', x, y, wide, 9)
  writeMiddle(brush, words, x, y + 2, wide, '#5B3426')
}

/** Len's leeks, 48 by 32, two rows and every one of them standing to attention. */
export function lensBed(brush: Brush, x: number, y: number) {
  raisedBed(brush, x, y, 48, 31)
  for (const [across, row] of [[4, 5], [4, 16]] as const)
    vegetables(brush, x + across, y + row, 41, 'leek', 0)
  label(brush, 'Len', x + 27, y + 21)
}

/** 64 by 32. */
export function pumpkinBed(brush: Brush, x: number, y: number) {
  raisedBed(brush, x, y, 64, 31)
  vegetables(brush, x + 11, y + 6, 48, 'pumpkin', 0)
  vegetables(brush, x + 4, y + 17, 56, 'pumpkin', 0)
}

/** 48 by 32. She collects broken things, and this is to see what comes up. */
export function wrensBed(brush: Brush, x: number, y: number) {
  raisedBed(brush, x, y, 48, 31)
  for (const [across, down] of [[8, 13], [19, 13], [30, 13], [40, 13]] as const)
    oval(brush, '#694226', x + across - 4, y + down, 9, 5)
  for (const across of [8, 40]) {
    // A screw.
    outlined(brush, '#C9CED8', x + across - 3, y + 4, 7, 4)
    box(brush, PLUM, x + across - 2, y + 8, 5, 7)
    for (const thread of [9, 11, 13])
      box(brush, '#A9B4C2', x + across - 1, y + thread, 3, 1)
  }
  // A spring.
  for (const coil of [3, 6, 9, 12])
    line(brush, coil % 2 === 0 ? YELLOW : '#C98622', x + 16, y + coil + 2, x + 22, y + coil, 2)
  // The spoon, which has done best.
  outlined(brush, '#DDE4EC', x + 27, y - 8, 8, 11)
  box(brush, '#FFFFFF', x + 28, y - 6, 2, 5)
  outlined(brush, '#C9CED8', x + 29, y + 1, 4, 14)
  label(brush, 'Wren', x + 13, y + 20)
}

/** A long low bank of lavender, 112 by 24. */
export function paintLavender() {
  return picture(112, 24, (brush) => {
    box(brush, '#7A4F30', 0, 17, 112, 5)
    box(brush, '#5F3B23', 0, 21, 112, 1)
    shade(brush, 0, 22, 112, 2)
    const isOver = plantedNow('lavender') === 'over'
    for (const row of [0, 1, 2]) {
      for (let stem = 0; stem < 28; stem++) {
        const across = stem * 4 + (row % 2) * 2
        const top = row * 5 + Math.floor(scatter(stem, row, 265) * 3)
        if (across > 108)
          continue
        asEvergreen(() => {
          box(brush, '#5B9A3F', across + 1, top + 5, 1, 6)
          box(brush, '#2F8A57', across, top + 7, 3, 4)
        })
        // Cut, and hung up in Joyce's shed to dry.
        if (isOver) {
          box(brush, '#8FA886', across, top + 5, 3, 2)
          continue
        }
        box(brush, pick(['#8E7AC8', '#A48FE0', '#7C69B4'], stem, row, 266), across, top, 3, 5)
        box(brush, '#C9B8F2', across, top + (stem % 2), 1, 2)
      }
    }
  })
}

/** The compost, 50 by 38: three boards, a heap, and a plaque. */
export function paintHeap() {
  return picture(50, 40, (brush) => {
    shade(brush, 0, 34, 50, 6, 0.3)
    for (const board of [8, 15])
      outlined(brush, '#8A6B4A', 3, board, 44, 8)
    for (const post of [1, 43])
      outlined(brush, '#A2784A', post, 4, 6, 34)
    within(brush, 0, 0, 50, 30, () => {
      oval(brush, PLUM, 5, 2, 40, 54)
      oval(brush, '#6A4226', 6, 3, 38, 52)
      oval(brush, '#7A4F30', 8, 4, 28, 38)
    })
    for (const [x, y, colour] of [[16, 9, '#94633E'], [26, 7, '#A5CC6A'], [31, 13, CORAL], [13, 16, YELLOW], [22, 14, '#48B06E'], [36, 19, '#94633E'], [28, 20, CREAM], [10, 22, '#94633E'], [19, 21, CORAL], [38, 24, '#A5CC6A']] as const) {
      box(brush, colour, x, y, 4, 1)
      box(brush, colour, x + 1, y + 1, 2, 1)
    }
    // A banana skin, on the top like a crown.
    line(brush, YELLOW, 21, 4, 24, 1, 2)
    line(brush, YELLOW, 25, 1, 28, 5, 2)
    outlined(brush, '#A2784A', 2, 27, 46, 11)
    box(brush, '#C99A5B', 3, 28, 44, 1)
    outlined(brush, YELLOW, 14, 28, 22, 9)
    box(brush, '#FFE08A', 15, 29, 20, 1)
    for (const [x, wide] of [[17, 7], [26, 6]] as const)
      box(brush, '#7A5531', x, 31, wide, 1)
    box(brush, '#7A5531', 19, 34, 12, 1)
  })
}

/** It is warm in there. 20 by 22, three frames. */
export function paintSteam(frame: number) {
  return picture(24, 24, (brush) => {
    for (const [x, lift] of [[4, 0], [14, 1]] as const) {
      const step = (frame + lift) % 3
      for (const [index, size] of [3, 4, 3].entries())
        oval(brush, `rgba(255, 255, 255, ${0.55 - index * 0.12 - step * 0.05})`, x + Math.round(2 * Math.sin(index * 1.8 + step)), 18 - index * 6 - step * 2, size, size)
    }
  })
}
