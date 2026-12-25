import type { Brush } from '../paint'
import { box } from '../paint'

/** Our own alphabet for signs: capitals, digits and a few marks, five pixels tall. Small letters come out as capitals. */

const LETTERS: Record<string, string> = {
  'A': '.#. #.# ### #.# #.#',
  'B': '##. #.# ##. #.# ##.',
  'C': '.## #.. #.. #.. .##',
  'D': '##. #.# #.# #.# ##.',
  'E': '### #.. ##. #.. ###',
  'F': '### #.. ##. #.. #..',
  'G': '.### #... #.## #..# .###',
  'H': '#.# #.# ### #.# #.#',
  'I': '# # # # #',
  'J': '..# ..# ..# #.# .#.',
  'K': '#.# #.# ##. #.# #.#',
  'L': '#.. #.. #.. #.. ###',
  'M': '#...# ##.## #.#.# #...# #...#',
  'N': '#..# ##.# #.## #..# #..#',
  'O': '.##. #..# #..# #..# .##.',
  'P': '##. #.# ##. #.. #..',
  'Q': '.##. #..# #..# #.## .###',
  'R': '##. #.# ##. #.# #.#',
  'S': '.## #.. .#. ..# ##.',
  'T': '### .#. .#. .#. .#.',
  'U': '#.# #.# #.# #.# ###',
  'V': '#.# #.# #.# #.# .#.',
  'W': '#...# #...# #.#.# ##.## #...#',
  'X': '#.# #.# .#. #.# #.#',
  'Y': '#.# #.# .#. .#. .#.',
  'Z': '### ..# .#. #.. ###',
  '0': '### #.# #.# #.# ###',
  '1': '.# ## .# .# .#',
  '2': '##. ..# .#. #.. ###',
  '3': '##. ..# .#. ..# ##.',
  '4': '#.# #.# ### ..# ..#',
  '5': '### #.. ##. ..# ##.',
  '6': '.## #.. ### #.# ###',
  '7': '### ..# .#. .#. .#.',
  '8': '### #.# ### #.# ###',
  '9': '### #.# ### ..# ##.',
  '.': '. . . . #',
  ',': '.. .. .. .# #.',
  '’': '.# #. .. .. ..',
  '!': '# # # . #',
  '?': '##. ..# .#. ... .#.',
  '&': '.#.. #.#. .#.. #.#. .#.#',
  '-': '... ... ### ... ...',
  ':': '. # . # .',
  '+': '... .#. ### .#. ...',
  '£': '.## .#. ### .#. ###',
  '<': '..#.. .#... ##### .#... ..#..',
  '>': '..#.. ...#. ##### ...#. ..#..',
}

const SPACE = 2
const rowsOf = (letter: string) => LETTERS[letter]?.split(' ')
const widthOf = (letter: string) => rowsOf(letter)?.[0]!.length ?? SPACE

/** How wide some words are on a sign, one pixel between letters. They are always 5 tall. `<` and `>` are arrows. */
export function wordsWide(words: string): number {
  return [...words.toUpperCase()].reduce((sum, letter) => sum + widthOf(letter) + 1, -1)
}

/** Words on a sign, from their top left. */
export function write(brush: Brush, words: string, x: number, y: number, colour: string) {
  let across = x
  for (const letter of words.toUpperCase()) {
    rowsOf(letter)?.forEach((row, down) => {
      for (let dot = 0; dot < row.length; dot++) {
        if (row[dot] === '#')
          box(brush, colour, across + dot, y + down, 1, 1)
      }
    })
    across += widthOf(letter) + 1
  }
}

/** Words in the middle of a board this wide. */
export function writeMiddle(brush: Brush, words: string, x: number, y: number, width: number, colour: string) {
  write(brush, words, x + Math.floor((width - wordsWide(words)) / 2), y, colour)
}
