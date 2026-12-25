import type { Brush } from '../paint'
import { wordsWide, write } from '../kit/letters'
import { box, CREAM, picture, PLUM } from '../paint'

/** Said in more than one of the side quests’ files. */

/** Our own alphabet, `size` times as big, standing up: a plum line round every letter and a shaded side to it. */
export function bigWords(brush: Brush, words: string, x: number, y: number, size: number, { face = CREAM, side = '#C9B78E' }: { face?: string, side?: string } = {}) {
  const flat = (colour: string) => picture(wordsWide(words), 5, small => write(small, words, 0, 0, colour))
  const put = (canvas: HTMLCanvasElement, across: number, down: number) => brush.drawImage(canvas, 0, 0, canvas.width, 5, x + across, y + down, canvas.width * size, 5 * size)
  const outline = flat(PLUM)
  for (const [across, down] of [[-1, 0], [1, 0], [0, -1], [0, 1], [0, 2], [1, 2], [2, 1]] as const)
    put(outline, across, down)
  put(flat(side), 0, 1)
  put(flat(face), 0, 0)
}

/** Books standing up, or lying in a pile when `isPiled`. */
const SPINES = ['#4F6FD0', '#E8604E', '#F2B53A', '#48BDAA', '#8B83B0', '#F093B4', '#48B06E'] as const

export function standingBooks(brush: Brush, x: number, base: number, count: number, salt = 0) {
  let across = x
  for (let index = 0; index < count; index++) {
    const [wide, tall] = [2 + (index + salt) % 2, 6 + (index * 5 + salt) % 3]
    box(brush, PLUM, across, base - tall - 1, wide + 1, tall + 1)
    box(brush, SPINES[(index * 3 + salt) % SPINES.length]!, across, base - tall, wide, tall)
    box(brush, CREAM, across, base - tall + 2, wide, 1)
    across += wide + 1
  }
}

export function piledBooks(brush: Brush, x: number, base: number, count: number, salt = 0) {
  for (let index = 0; index < count; index++) {
    const lean = (index * 7 + salt) % 3
    box(brush, PLUM, x + lean - 1, base - index * 3 - 4, 11, 4)
    box(brush, SPINES[(index * 3 + salt) % SPINES.length]!, x + lean, base - index * 3 - 3, 9, 2)
    box(brush, CREAM, x + lean + 8, base - index * 3 - 3, 1, 2)
  }
}

/** A note of music. */
export function note(brush: Brush, x: number, y: number, colour: string) {
  box(brush, PLUM, x - 1, y + 3, 5, 5)
  box(brush, PLUM, x + 2, y - 1, 5, 6)
  box(brush, colour, x, y + 4, 3, 3)
  box(brush, colour, x + 2, y, 1, 5)
  box(brush, colour, x + 3, y, 3, 2)
}
