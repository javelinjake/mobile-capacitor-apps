import type { Brush } from '../paint'
import { tones } from '../kit/colours'
import { paintKettle } from '../kit/cookery'
import { writeMiddle } from '../kit/letters'
import { line, oval, roundThing } from '../kit/shapes'
import { box, CORAL, CREAM, outlined, picture, PLUM, shade, TEAL, YELLOW } from '../paint'

/** What the keeper left behind, all of it put away. He was only going out for the evening. */

const TIMBER = { light: '#DDA673', main: '#B87B50', dark: '#8A5A3C', deep: '#6E4530' }

/** “JUST IN CASE”, on two trestles, 108 by 44. */
export function paintDryBoat() {
  return picture(108, 46, (brush) => {
    shade(brush, 6, 41, 98, 5, 0.3)
    for (const leg of [22, 78]) {
      line(brush, PLUM, leg, 28, leg - 6, 44, 4)
      line(brush, PLUM, leg + 4, 28, leg + 10, 44, 4)
      line(brush, TIMBER.main, leg + 1, 28, leg - 5, 43, 2)
      line(brush, TIMBER.main, leg + 5, 28, leg + 11, 43, 2)
      outlined(brush, TIMBER.main, leg - 6, 27, 18, 5)
    }
    for (let row = 0; row < 24; row++) {
      const stern = Math.floor(row / 4)
      const bow = Math.floor((row / 24) ** 1.7 * 26)
      const wide = 106 - stern - bow
      box(brush, PLUM, stern, 5 + row, wide, 1)
      if (row === 0 || row === 23)
        continue
      const colour = row < 5 ? CREAM : row === 5 ? '#48BDAA' : row > 17 ? '#1E6B62' : row % 5 === 0 ? '#1E6B62' : '#2B8C7E'
      box(brush, colour, stern + 1, 5 + row, wide - 2, 1)
    }
    // Seats, and an oar each side.
    for (const seat of [22, 48, 72])
      outlined(brush, TIMBER.light, seat, 2, 12, 4)
    line(brush, PLUM, 8, 5, 62, 0, 3)
    line(brush, '#E9B479', 9, 5, 61, 1, 1)
    writeMiddle(brush, 'Just in case', 8, 12, 84, CREAM)
  })
}

/** Two bunks, 66 by 70, one made every day and one with a dent in it the size of a cat. */
export function paintBunks() {
  return picture(66, 72, (brush) => {
    shade(brush, 0, 67, 66, 5, 0.3)
    for (const bunk of [22, 54]) {
      outlined(brush, TIMBER.main, 2, bunk + 4, 62, 9)
      box(brush, TIMBER.light, 3, bunk + 5, 60, 1)
      outlined(brush, CREAM, 4, bunk - 1, 58, 6)
      outlined(brush, bunk === 22 ? '#4F6FD0' : CORAL, 20, bunk - 3, 42, 8)
      box(brush, bunk === 22 ? '#8FA3E8' : '#F78E7C', 21, bunk - 2, 40, 2)
      outlined(brush, '#FFFFFF', 6, bunk - 6, 14, 7)
      box(brush, '#D9CFE4', 7, bunk - 2, 12, 2)
    }
    // Where the cat has been, for some years.
    oval(brush, '#B23F3A', 32, 51, 18, 7)
    for (const hair of [35, 40, 44])
      box(brush, '#F0A05A', hair, 53, 2, 1)
    for (const post of [0, 61]) {
      outlined(brush, TIMBER.main, post, 8, 5, 62)
      box(brush, TIMBER.light, post + 1, 9, 1, 60)
      outlined(brush, '#E9B13F', post, 5, 5, 5)
    }
    // The ladder.
    for (const side of [48, 57])
      outlined(brush, TIMBER.light, side, 18, 3, 50)
    for (let rung = 26; rung < 66; rung += 9)
      outlined(brush, TIMBER.light, 49, rung, 10, 3)
  })
}

/** Side by side, facing the stairs: 18 by 14. */
export function paintBoots() {
  return picture(20, 15, (brush) => {
    shade(brush, 0, 12, 20, 3, 0.3)
    for (const x of [0, 9]) {
      outlined(brush, '#33456E', x + 3, 0, 7, 10)
      outlined(brush, '#33456E', x, 7, 10, 6)
      box(brush, '#4F6FA8', x + 4, 1, 2, 8)
      box(brush, CREAM, x + 4, 1, 5, 2)
      box(brush, '#1E2A48', x + 1, 11, 8, 1)
    }
  })
}

/** A table for four, 76 by 38, seen from the side, with four plates and four of everything. Somebody dusts it, later. */
export function paintTableForFour(isClean: boolean) {
  return picture(76, 40, (brush) => {
    shade(brush, 2, 35, 72, 5, 0.3)
    chairBehind(brush, 20)
    chairBehind(brush, 44)
    outlined(brush, TIMBER.dark, 16, 23, 5, 15)
    outlined(brush, TIMBER.dark, 55, 23, 5, 15)
    outlined(brush, isClean ? '#F7F0E6' : '#CFC6D2', 8, 16, 60, 9)
    for (let square = 0; square < 14; square++)
      box(brush, isClean ? '#E8604E' : '#B08A9A', 10 + square * 4, square % 2 * 3 + 17, 2, 3)
    chairEnd(brush, 0, false)
    chairEnd(brush, 63, true)
    for (const [index, x] of [13, 26, 40, 53].entries()) {
      oval(brush, PLUM, x, 13, 11, 5)
      oval(brush, isClean ? '#FFFFFF' : '#D6CFD8', x + 1, 13, 9, 3)
      outlined(brush, [CORAL, TEAL, YELLOW, '#8FA3E8'][index]!, x + 3, 8, 5, 6)
    }
    // A candle in a bottle, down to the last inch.
    outlined(brush, '#2B8C7E', 35, 8, 5, 8)
    box(brush, CREAM, 37, 5, 1, 3)
  })
}

function chairBehind(brush: Brush, x: number) {
  outlined(brush, TIMBER.main, x, 0, 13, 18)
  box(brush, '#4B3A52', x + 3, 3, 7, 6)
  box(brush, TIMBER.light, x + 1, 1, 11, 1)
}

function chairEnd(brush: Brush, x: number, isFlipped: boolean) {
  const back = isFlipped ? x + 9 : x
  outlined(brush, TIMBER.main, back, 6, 4, 32)
  outlined(brush, TIMBER.main, x, 23, 13, 5)
  outlined(brush, TIMBER.main, isFlipped ? x : x + 9, 26, 4, 12)
  box(brush, TIMBER.light, back + 1, 7, 1, 30)
}

/** The stove, with its pipe going up through the ceiling, and a kettle with a dent: 34 by 88. */
export function paintStove() {
  return picture(34, 92, (brush) => {
    shade(brush, 0, 87, 34, 5, 0.3)
    outlined(brush, '#4A4768', 20, 0, 9, 56)
    box(brush, '#6E6A92', 21, 0, 2, 55)
    for (const collar of [12, 38])
      outlined(brush, '#6E6A92', 19, collar, 11, 4)
    outlined(brush, '#3F3C5C', 2, 54, 30, 34)
    box(brush, '#6E6A92', 3, 55, 28, 2)
    outlined(brush, '#57537A', 0, 50, 34, 6)
    box(brush, '#8A86AE', 1, 51, 32, 1)
    outlined(brush, '#2A2844', 6, 62, 16, 12)
    for (const slot of [9, 13, 17])
      box(brush, '#F08A3C', slot, 65, 2, 6)
    outlined(brush, '#E9B13F', 25, 65, 4, 4)
    outlined(brush, '#57537A', 5, 78, 24, 6)
    brush.drawImage(paintKettle({ tone: 'enamel' }), 2, 39)
    box(brush, '#8B83B0', 11, 44, 3, 2)
  })
}

/** Three drums of lamp oil, all full, 50 by 28. */
export function paintDrums() {
  return picture(52, 30, (brush) => {
    shade(brush, 0, 25, 52, 5, 0.3)
    for (const [index, x] of [0, 17, 34].entries()) {
      const { main, light, shade: dark } = tones((['coral', 'yellow', 'teal'] as const)[index]!)
      outlined(brush, main, x, 3, 17, 25)
      box(brush, light, x + 2, 4, 3, 23)
      box(brush, dark, x + 12, 4, 4, 23)
      for (const hoop of [9, 19])
        box(brush, PLUM, x, hoop, 17, 1)
      oval(brush, PLUM, x, 0, 17, 7)
      oval(brush, light, x + 1, 1, 15, 5)
      box(brush, PLUM, x + 10, 2, 3, 2)
      box(brush, CREAM, x + 5, 12, 6, 5)
      box(brush, PLUM, x + 7, 13, 2, 3)
    }
  })
}

/** His desk, standing up, with the logbook open on it and a pen in the gutter: 36 by 40. */
export function paintLogbook(hasLine: boolean) {
  return picture(38, 42, (brush) => {
    shade(brush, 2, 37, 34, 5, 0.3)
    for (const leg of [4, 29])
      outlined(brush, TIMBER.dark, leg, 20, 5, 20)
    outlined(brush, TIMBER.dark, 4, 30, 30, 4)
    outlined(brush, TIMBER.main, 1, 12, 36, 12)
    box(brush, TIMBER.light, 2, 13, 34, 1)
    outlined(brush, '#4F6FD0', 3, 4, 32, 14)
    for (const page of [4, 19]) {
      box(brush, '#FFFDF4', page, 4, 15, 12)
      for (let row = 0; row < (page === 4 ? 4 : 0); row++)
        box(brush, '#8E86A8', page + 2, 6 + row * 2, 7, 1)
    }
    box(brush, '#D9CFE4', 18, 4, 2, 12)
    if (hasLine)
      box(brush, '#B23F3A', 21, 6, 8, 1)
    line(brush, PLUM, 28, 14, 34, 8, 2)
    outlined(brush, '#263557', 30, 0, 6, 7)
  })
}

/** Coils on pegs, all the same way round but for one, which has a label on it: 40 by 48. */
export function paintRopes() {
  return picture(42, 52, (brush) => {
    outlined(brush, TIMBER.main, 0, 0, 42, 5)
    box(brush, TIMBER.light, 1, 1, 40, 1)
    for (const [index, x] of [1, 15, 28].entries()) {
      const long = 24 + index * 3
      box(brush, YELLOW, x + 5, 3, 2, 4)
      for (const inset of [0, 3]) {
        roundThing(brush, inset ? '#C9A070' : '#E8CFA0', x + inset, 6 + inset, 12 - inset * 2, long - inset * 2)
      }
      oval(brush, '#8E84A6', x + 5, 13, 3, long - 13)
      // The turns go down to the right, except on the one that has been apologised for.
      for (let turn = 0; turn < 5; turn++)
        line(brush, '#A87B48', x + (index === 1 ? 10 : 1), 9 + turn * 4, x + (index === 1 ? 8 : 3), 11 + turn * 4)
    }
    outlined(brush, CREAM, 13, 32, 17, 9)
    box(brush, '#8E86A8', 16, 35, 11, 1)
    box(brush, '#8E86A8', 16, 37, 7, 1)
    line(brush, PLUM, 21, 28, 21, 32)
    shade(brush, 2, 48, 38, 4, 0.3)
    outlined(brush, '#E8CFA0', 6, 42, 26, 8)
    box(brush, '#C9A070', 7, 45, 24, 1)
    box(brush, '#8A6236', 14, 43, 10, 2)
  })
}

/** Two crates and a lamp glass or six, 36 by 40. */
export function paintSpares() {
  return picture(34, 42, (brush) => {
    shade(brush, 0, 37, 34, 5, 0.3)
    for (const [x, y, wide] of [[0, 20, 32], [4, 4, 24]] as const) {
      outlined(brush, '#C99A5B', x, y, wide, 19)
      box(brush, '#E3BC7E', x + 1, y + 1, wide - 2, 2)
      box(brush, '#8A6236', x + 1, y + 9, wide - 2, 1)
      for (const slat of [4, wide - 7])
        outlined(brush, '#A87B48', x + slat, y, 4, 19)
    }
    outlined(brush, CREAM, 11, 26, 11, 6)
    for (const glass of [8, 14, 20])
      outlined(brush, '#C9E6F2', glass, 0, 5, 6)
  })
}

/** The weight that used to turn the lens, on its chain, right down as far as it goes: 14 by 60. */
export function paintWeight() {
  return picture(14, 62, (brush) => {
    for (let link = 0; link < 34; link += 4)
      outlined(brush, '#8F86A6', 5 + link / 4 % 2, link, 3, 5)
    outlined(brush, '#4A4768', 1, 34, 12, 26)
    box(brush, '#6E6A92', 2, 35, 3, 24)
    box(brush, '#2F2C48', 10, 35, 2, 24)
    outlined(brush, '#E9B13F', 3, 30, 8, 6)
  })
}

/** A shelf for a lamp, that has a cat on it: 34 by 12. */
export function paintCatShelf() {
  return picture(34, 14, (brush) => {
    outlined(brush, TIMBER.main, 0, 0, 34, 5)
    box(brush, TIMBER.light, 1, 1, 32, 1)
    for (const bracket of [4, 26]) {
      outlined(brush, '#33456E', bracket, 4, 4, 9)
      box(brush, '#4F6FA8', bracket + 1, 5, 1, 7)
    }
  })
}

/** A lifebelt on the wall, 24 by 24, and his other coat, 18 by 30. */
export function paintLifebelt() {
  return picture(24, 24, (brush) => {
    roundThing(brush, CREAM, 0, 0, 24, 24)
    for (const [x, y, wide, tall] of [[9, 1, 6, 6], [9, 17, 6, 6], [1, 9, 6, 6], [17, 9, 6, 6]] as const)
      box(brush, CORAL, x, y, wide, tall)
    oval(brush, PLUM, 6, 6, 12, 12)
    oval(brush, '#A79DB8', 7, 7, 10, 10)
  })
}

export function paintOilskin() {
  return picture(18, 34, (brush) => {
    outlined(brush, '#E9B13F', 7, 0, 4, 4)
    outlined(brush, YELLOW, 2, 3, 14, 28)
    box(brush, '#FFE08A', 3, 4, 3, 26)
    box(brush, '#C98622', 12, 6, 3, 24)
    outlined(brush, YELLOW, 0, 6, 4, 16)
    outlined(brush, YELLOW, 14, 6, 4, 16)
    for (const toggle of [10, 16, 22])
      box(brush, PLUM, 8, toggle, 2, 2)
  })
}
