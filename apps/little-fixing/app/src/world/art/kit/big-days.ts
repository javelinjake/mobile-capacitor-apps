import type { Month } from '@ld/little-fixing-core'
import type { Brush } from '../paint'
import { box, CORAL, CREAM, outlined, picture, PLUM, shade, TEAL, YELLOW } from '../paint'
import { bigWords } from '../quests/bits'
import { wordsWide } from './letters'
import { dressNow } from './months'
import { hangs, oval, roundThing } from './shapes'

/**
 * What a place is dressed in for a big day: flags, a banner, tables with a cloth on, a tea urn. All of it is in the colours of the
 * month it is painted for, so the same table is pink and green in May and red and green in December.
 */

/** Four for each month: the cloth, what goes with it, a bright one, and a pale one. */
const PARTY: Record<Month, readonly [string, string, string, string]> = {
  May: ['#E77BA4', '#58B07A', YELLOW, CREAM],
  June: ['#4F8FCB', CORAL, YELLOW, '#FFFFFF'],
  July: [CORAL, '#4F8FCB', YELLOW, '#FFFFFF'],
  August: [TEAL, YELLOW, CORAL, CREAM],
  September: ['#C4603C', '#7A9A3C', YELLOW, CREAM],
  October: ['#E07A2E', '#5A5280', YELLOW, CREAM],
  November: ['#33456E', CORAL, YELLOW, CREAM],
  December: ['#B8383C', '#2B7A58', YELLOW, '#FFFFFF'],
  January: ['#5A5280', '#5FC4E8', YELLOW, '#FFFFFF'],
  February: ['#C4628C', '#8B83B0', YELLOW, CREAM],
  March: ['#6D5FB0', '#58B07A', YELLOW, CREAM],
  April: ['#58B07A', '#E77BA4', YELLOW, '#FFFFFF'],
}

/** This month’s, in the order above. */
export const partyNow = () => PARTY[dressNow().month]

const SHADED = 'rgba(32, 18, 58, 0.18)'
const LIT = 'rgba(255, 255, 255, 0.4)'

/** Flags on a string, any width, `sag + 11` tall. For between two poles, two lamps, or a lamp and somebody’s window. */
export function paintPartyFlags(wide: number, sag = 6) {
  const colours = partyNow()
  return picture(wide, sag + 11, (brush) => {
    for (let x = 0; x < wide; x++)
      box(brush, PLUM, x, hangs(x / wide, sag), 1, 1)
    for (let flag = 0; flag * 10 + 11 < wide; flag++) {
      const x = 4 + flag * 10
      const y = 1 + hangs((x + 3) / wide, sag)
      for (let row = 0; row < 8; row++) {
        const inset = Math.floor(row / 2)
        box(brush, PLUM, x + inset - 1, y + row, 9 - inset * 2, 1)
        if (row < 7)
          box(brush, colours[flag % colours.length]!, x + inset, y + row, 7 - inset * 2, 1)
      }
      box(brush, LIT, x, y, 7, 1)
    }
  })
}

/** A striped pole to tie things to, with a knob on the top. 6 wide. */
export function paintPartyPole(tall = 56) {
  const [main, , , pale] = partyNow()
  return picture(8, tall + 2, (brush) => {
    shade(brush, 0, tall - 1, 8, 3, 0.3)
    outlined(brush, pale, 2, 3, 4, tall - 2)
    for (let stripe = 4; stripe < tall - 4; stripe += 8)
      box(brush, main, 3, stripe, 2, 4)
    roundThing(brush, YELLOW, 1, 0, 6, 6)
  })
}

export const bannerWide = (words: readonly string[], size = 1) => Math.max(...words.map(wordsWide)) * size + 16

/** What day it is, on a cloth between two poles: a row of words each, `size` times as big as a sign. Its poles stand on the bottom row. */
export function paintBanner(words: readonly string[], { size = 1, tall = 46 }: { size?: number, tall?: number } = {}) {
  const [main, other, bright] = partyNow()
  const wide = bannerWide(words, size)
  const deep = words.length * (5 * size + 4) + 5
  return picture(wide, tall + 2, (brush) => {
    shade(brush, 0, tall - 1, 8, 3, 0.3)
    shade(brush, wide - 8, tall - 1, 8, 3, 0.3)
    for (const x of [1, wide - 5]) {
      outlined(brush, '#C99A5B', x, 2, 4, tall - 1)
      roundThing(brush, bright, x - 1, 0, 6, 5)
    }
    outlined(brush, main, 4, 3, wide - 8, deep)
    box(brush, LIT, 5, 4, wide - 10, 1)
    box(brush, SHADED, 5, deep, wide - 10, 2)
    // A fringe, and where it is tied.
    for (let x = 6; x < wide - 7; x += 4)
      box(brush, other, x, deep + 3, 2, 2)
    words.forEach((row, index) => bigWords(brush, row, Math.floor((wide - wordsWide(row) * size) / 2), 6 + index * (5 * size + 4), size))
  })
}

/** What can stand on a party table: it is given where the back edge of the cloth is. */
export type OnATable = (brush: Brush, x: number, y: number) => void

/**
 * A long table with a cloth to the ground, `wide` across. Everything is `up` pixels lower than the top of the picture, to
 * leave room for what is on it. It is one tile deep: stand it on the bottom row of its tile.
 */
export function paintPartyTable(wide: number, { up = 12, things = [] }: { up?: number, things?: readonly (readonly [x: number, thing: OnATable])[] } = {}) {
  const [main, other, , pale] = partyNow()
  return picture(wide, up + 25, (brush) => {
    shade(brush, 0, up + 20, wide, 5, 0.3)
    outlined(brush, pale, 0, up, wide, 23)
    box(brush, '#FFFFFF', 1, up + 1, wide - 2, 2)
    // Checks on the top, and the cloth falling over the front in folds.
    for (let x = 2; x < wide - 3; x += 6)
      box(brush, main, x, up + 3, 3, 3)
    for (let x = 5; x < wide - 3; x += 6)
      box(brush, main, x, up + 6, 3, 3)
    box(brush, PLUM, 1, up + 9, wide - 2, 1)
    box(brush, main, 1, up + 10, wide - 2, 3)
    box(brush, other, 1, up + 19, wide - 2, 1)
    for (let x = 5; x < wide - 3; x += 9)
      box(brush, SHADED, x, up + 10, 2, 12)
    for (const [x, thing] of things)
      thing(brush, x, up + 6)
  })
}

/** Tea for everybody, 13 by 17: sits on a table at `y`. */
export const urn: OnATable = (brush, x, y) => {
  outlined(brush, '#C9CED8', x, y - 14, 13, 17)
  box(brush, '#EEF2F6', x + 2, y - 13, 2, 14)
  box(brush, '#98A1B3', x + 9, y - 13, 3, 14)
  outlined(brush, '#98A1B3', x + 1, y - 17, 11, 4)
  box(brush, PLUM, x + 5, y - 19, 3, 2)
  box(brush, PLUM, x + 5, y - 2, 3, 2)
  box(brush, CORAL, x + 5, y - 4, 3, 2)
}

/** Three mugs that do not match. */
export const mugs: OnATable = (brush, x, y) => {
  for (const [index, colour] of [CORAL, TEAL, YELLOW].entries()) {
    outlined(brush, colour, x + index * 7, y - 3 + (index % 2), 6, 6)
    box(brush, LIT, x + 1 + index * 7, y - 2 + (index % 2), 1, 4)
  }
}

/** A cake with a slice out of it already. */
export const cake: OnATable = (brush, x, y) => {
  roundThing(brush, CREAM, x, y, 18, 5)
  outlined(brush, '#C98A62', x + 2, y - 6, 11, 8)
  box(brush, '#FBC9DB', x + 3, y - 6, 9, 3)
  box(brush, '#FFF3DC', x + 3, y - 2, 9, 1)
  box(brush, CORAL, x + 6, y - 8, 2, 2)
}

/** A bag somebody has brought something in, with one thing sticking out of the top. */
export function bag(colour: string): OnATable {
  return (brush, x, y) => {
    outlined(brush, colour, x, y - 8, 11, 11)
    box(brush, LIT, x + 1, y - 7, 9, 1)
    box(brush, SHADED, x + 7, y - 7, 3, 9)
    box(brush, PLUM, x + 3, y - 11, 1, 3)
    box(brush, PLUM, x + 7, y - 11, 1, 3)
    box(brush, PLUM, x + 3, y - 11, 5, 1)
  }
}

/** A stool or two that somebody carried out. 12 by 11. */
export function paintPartyStool() {
  const [main] = partyNow()
  return picture(12, 12, (brush) => {
    shade(brush, 0, 9, 12, 3, 0.25)
    for (const leg of [2, 8])
      outlined(brush, '#A2683A', leg, 4, 3, 7)
    roundThing(brush, main, 0, 0, 12, 7)
    oval(brush, LIT, 2, 1, 7, 3)
  })
}
