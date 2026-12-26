import type { Who } from '@ld/little-fixing-core'
import type { Brush } from '../../paint'
import { wordsWide, write } from '../../kit/letters'
import { line, oval, roundThing } from '../../kit/shapes'
import { box, CORAL, CREAM, outlined, PLUM, YELLOW } from '../../paint'

/** What everybody has brought to bang, held out in front of them. */

export type Instrument = 'pan' | 'rattle' | 'saucepan' | 'lid' | 'small-lid' | 'bell' | 'dinner-bell' | 'drum' | 'jug' | 'spoons' | 'toast' | 'whistle'

export const HELD: Partial<Record<Who, Instrument>> = {
  'Fitz': 'pan',
  'Joyce': 'jug',
  'Len': 'lid',
  'Pat': 'bell',
  'Mrs Lall': 'dinner-bell',
  'Marta': 'spoons',
  'Dev': 'toast',
  'Ida': 'small-lid',
  'Bea': 'drum',
  'Wren': 'whistle',
}

const DRAW: Record<Instrument, (brush: Brush, x: number, y: number) => void> = {
  'pan': (brush, x, y) => {
    outlined(brush, '#5A6172', x, y, 8, 7)
    box(brush, '#8D95A8', x + 1, y + 1, 6, 1)
    line(brush, PLUM, x + 7, y + 2, x + 11, y + 1, 2)
    line(brush, '#C98A4E', x + 2, y - 6, x + 5, y - 1, 1)
  },
  'saucepan': (brush, x, y) => {
    outlined(brush, '#C9CED8', x, y, 8, 7)
    box(brush, '#FFFFFF', x + 1, y + 1, 5, 1)
    line(brush, PLUM, x - 3, y + 3, x, y + 2, 2)
    line(brush, '#C98A4E', x + 4, y - 6, x + 3, y - 1, 1)
  },
  'rattle': (brush, x, y) => {
    outlined(brush, '#C99A5B', x + 2, y + 5, 4, 8)
    outlined(brush, CORAL, x, y - 3, 8, 9)
    box(brush, '#FFB0A2', x + 1, y - 2, 2, 6)
    box(brush, CREAM, x + 1, y + 1, 6, 1)
  },
  'lid': (brush, x, y) => {
    roundThing(brush, '#98A1B3', x - 3, y - 3, 13, 12)
    oval(brush, '#C9CED8', x - 1, y - 1, 7, 6)
    box(brush, PLUM, x + 2, y + 1, 3, 3)
  },
  'small-lid': (brush, x, y) => {
    roundThing(brush, '#C9CED8', x - 1, y, 9, 8)
    box(brush, PLUM, x + 2, y + 3, 2, 2)
  },
  'bell': (brush, x, y) => {
    roundThing(brush, '#C9CED8', x + 1, y + 2, 6, 5)
    box(brush, PLUM, x + 3, y, 2, 2)
  },
  'dinner-bell': (brush, x, y) => {
    outlined(brush, '#7A4A33', x + 2, y - 3, 3, 5)
    outlined(brush, YELLOW, x + 1, y + 1, 5, 4)
    outlined(brush, YELLOW, x, y + 4, 7, 4)
  },
  'drum': (brush, x, y) => {
    outlined(brush, CORAL, x - 6, y - 1, 13, 11)
    roundThing(brush, CREAM, x - 6, y - 3, 13, 6)
    for (const lace of [-4, -1, 2, 5])
      box(brush, YELLOW, x + lace, y + 4, 1, 5)
  },
  'jug': (brush, x, y) => {
    outlined(brush, '#4F8FCB', x, y, 7, 9)
    box(brush, '#9CC6EE', x + 1, y + 1, 1, 7)
    box(brush, '#C98A4E', x + 1, y, 5, 1)
  },
  'spoons': (brush, x, y) => {
    line(brush, '#C98A4E', x + 1, y + 5, x + 3, y - 3, 1)
    line(brush, '#C98A4E', x + 4, y + 5, x + 5, y - 3, 1)
    roundThing(brush, '#C98A4E', x + 1, y - 6, 4, 5)
    roundThing(brush, '#C98A4E', x + 4, y - 6, 4, 5)
  },
  'toast': (brush, x, y) => {
    outlined(brush, '#E9B479', x, y, 8, 8)
    box(brush, '#C98A4E', x + 1, y + 1, 6, 1)
    box(brush, '#FFF3DC', x + 2, y + 3, 4, 3)
  },
  'whistle': (brush, x, y) => {
    outlined(brush, YELLOW, x - 2, y - 4, 6, 4)
    outlined(brush, '#4F8FCB', x + 2, y + 3, 7, 7)
  },
}

export const held = (brush: Brush, what: Instrument, x: number, y: number) => DRAW[what](brush, x, y)

/** What it says as it is hit, on a star, for anybody who has the sound off. */
export function bang(brush: Brush, x: number, y: number, says: string) {
  const wide = wordsWide(says)
  for (const [across, down] of [[-6, -5], [6, -5], [-8, 0], [8, 0], [-5, 5], [5, 5]] as const)
    line(brush, YELLOW, x + Math.sign(across) * (wide / 2) + across * 0.5, y + down * 0.8, x + Math.sign(across) * (wide / 2) + across, y + down * 1.5, 1)
  outlined(brush, YELLOW, x - Math.ceil(wide / 2) - 3, y - 5, wide + 6, 11)
  write(brush, says, x - Math.ceil(wide / 2), y - 2, PLUM)
}
