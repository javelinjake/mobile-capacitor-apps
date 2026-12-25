import type { Brush } from '../paint'
import { wordsWide, write } from '../kit/letters'
import { line } from '../kit/shapes'
import { box, CORAL, CREAM, outlined, picture, PLUM, shade } from '../paint'

/** The village sign, on its post in the middle of the row: LITTLE IXING, and then LITTLE FIXING. */

export const SIGN = { width: 64, height: 84 }
/** The board on the post, and the line each word starts on. */
const BOARD = { x: 2, y: 13, width: 60, height: 35 }
const LINES = [17, 32]
/** How far each letter has slipped since it was put up. The F is the only one that is straight. */
const SLIPPED = [[0, 1, 0, -1, 1, 0], [0, -1, 1, 0, 1, -1]]
const OLD = '#E3CFA2'
/** A lamp at each end of the board. */
const LAMPS = [12, 46]

const middle = (word: string) => BOARD.x + Math.floor((BOARD.width - wordsWide(word) * 2) / 2)

export function paintVillageSign(look: 'broken' | 'mended' | 'shining') {
  return picture(SIGN.width, SIGN.height, (brush) => {
    post(brush)
    outlined(brush, '#C99A5B', BOARD.x - 2, BOARD.y - 2, BOARD.width + 4, BOARD.height + 4)
    box(brush, '#E3B878', BOARD.x - 1, BOARD.y - 1, BOARD.width + 2, 1)
    outlined(brush, '#1F6E66', BOARD.x, BOARD.y, BOARD.width, BOARD.height)
    box(brush, '#2B8C7E', BOARD.x + 1, BOARD.y + 1, BOARD.width - 2, 2)
    box(brush, '#185A54', BOARD.x + 1, BOARD.y + BOARD.height - 3, BOARD.width - 2, 2)
    lamps(brush)
    letters(brush, 'Little', 0, OLD, '#134843')
    letters(brush, 'Fixing', 1, OLD, '#134843', letter => letter > 0)
    if (look === 'broken')
      whereItWas(brush)
    else
      letters(brush, 'Fixing', 1, '#FFFFFF', CORAL, letter => letter === 0)
    if (look === 'shining') {
      const x = middle('Fixing') + 5
      box(brush, '#FFFFFF', x, LINES[1]! - 3, 1, 5)
      box(brush, '#FFFFFF', x - 2, LINES[1]! - 1, 5, 1)
    }
  })
}

/** Its letters and its two lamps, alight. */
export function paintVillageSignLit() {
  return picture(SIGN.width, SIGN.height, (brush) => {
    box(brush, 'rgba(43, 140, 126, 0.9)', BOARD.x + 2, BOARD.y + 2, BOARD.width - 4, BOARD.height - 4)
    for (const x of LAMPS) {
      for (let row = 0; row < 18; row++)
        box(brush, `rgba(255, 233, 168, ${0.3 - row * 0.014})`, x - 1 - Math.floor(row / 2), BOARD.y + 1 + row, 8 + Math.floor(row / 2) * 2, 1)
      box(brush, '#FFF3C4', x, BOARD.y - 4, 6, 2)
    }
    letters(brush, 'Little', 0, '#FFE9B0')
    letters(brush, 'Fixing', 1, '#FFE9B0')
  })
}

/** One word, our own letters twice the size. */
function letters(brush: Brush, word: string, row: 0 | 1, colour: string, shadow?: string, isThere: (letter: number) => boolean = () => true) {
  let x = middle(word)
  for (const [index, letter] of [...word].entries()) {
    if (isThere(index)) {
      const y = LINES[row]! + SLIPPED[row]![index]!
      if (shadow)
        big(brush, letter, x + 1, y + 1, shadow)
      big(brush, letter, x, y, colour)
    }
    x += (wordsWide(letter) + 1) * 2
  }
}

function big(brush: Brush, letter: string, x: number, y: number, colour: string) {
  brush.save()
  brush.translate(x, y)
  brush.scale(2, 2)
  write(brush, letter, 0, 0, colour)
  brush.restore()
}

/** The board is cleaner where the F was, with the hole its screw went in. */
function whereItWas(brush: Brush) {
  const x = middle('Fixing')
  big(brush, 'F', x, LINES[1]!, '#2A7F75')
  box(brush, PLUM, x + 2, LINES[1]! + 4, 2, 2)
}

/** On a pipe, looking down at the words. */
function lamps(brush: Brush) {
  for (const x of LAMPS) {
    box(brush, PLUM, x + 2, BOARD.y - 9, 2, 8)
    outlined(brush, '#33456E', x - 1, BOARD.y - 8, 8, 5)
    box(brush, '#6F8FCB', x, BOARD.y - 7, 6, 1)
  }
}

function post(brush: Brush) {
  const x = SIGN.width / 2 - 3
  shade(brush, x - 9, SIGN.height - 4, 25, 4, 0.3)
  outlined(brush, '#7A4A33', x, BOARD.y, 7, SIGN.height - BOARD.y - 1)
  box(brush, '#9C6242', x + 1, BOARD.y, 2, SIGN.height - BOARD.y - 3)
  for (const [from, to] of [[x - 11, x], [x + 17, x + 6]] as const) {
    line(brush, PLUM, from, 51, to, 62, 3)
    line(brush, '#9C6242', from + 1, 51, to + 1, 62)
  }
  // Stones round the foot of it, and what has come up between them.
  for (const [along, wide] of [[-8, 7], [0, 8], [7, 7]] as const) {
    outlined(brush, '#C2B6A6', x + along, SIGN.height - 7, wide, 6)
    box(brush, '#D9CFC0', x + along + 1, SIGN.height - 6, wide - 2, 1)
  }
  for (const [along, petal] of [[-12, CORAL], [-10, CREAM], [16, '#FFE08A'], [18, CORAL]] as const) {
    box(brush, '#2F8A57', x + along, SIGN.height - 8, 2, 6)
    box(brush, petal, x + along, SIGN.height - 10, 2, 2)
  }
}

/** Wren's ladder, which reaches the bottom of the board and no further. 16 by 38. */
export function paintLadder() {
  return picture(16, 38, (brush) => {
    shade(brush, 0, 34, 14, 4)
    for (const side of [0, 9]) {
      line(brush, PLUM, side, 34, side + 3, 0, 3)
      line(brush, '#D9A05E', side + 1, 34, side + 4, 1)
    }
    for (let rung = 5; rung < 33; rung += 7) {
      const x = Math.round(3 - rung / 34 * 3)
      box(brush, PLUM, x + 2, rung, 8, 3)
      box(brush, '#E3B878', x + 2, rung + 1, 8, 1)
    }
  })
}

const GULLS = [
  [
    '....KKK.....',
    '...KWWWK....',
    '...KWKWWK...',
    '.OOKWWWWK...',
    '...KWWWWKKK.',
    '...KWWWGGGGK',
    '....KWWWGGK.',
    '.....KKKK...',
    '.....O.O....',
  ],
  [
    '....KKK.....',
    '...KWWWK....',
    '..KWWKWK....',
    '..KWWWWKOO..',
    '...KWWWWKKK.',
    '...KWWWGGGGK',
    '....KWWWGGK.',
    '.....KKKK...',
    '.....O.O....',
  ],
]

/** A seagull, 12 by 9, looking one way and then the other. */
export function paintGull(frame = 0) {
  const colours: Record<string, string> = { K: PLUM, W: '#FFFFFF', G: '#A9B4C2', O: '#F2B53A' }
  return picture(12, 9, (brush) => {
    GULLS[frame % 2]!.forEach((row, y) => [...row].forEach((letter, x) => {
      if (colours[letter])
        box(brush, colours[letter], x, y, 1, 1)
    }))
  })
}
