import type { SightId } from '@ld/little-fixing-core'
import type { Brush } from '../../paint'
import { line, oval, roundThing } from '../../kit/shapes'
import { box, CORAL, CREAM, outlined, picture, PLUM, YELLOW } from '../../paint'

/** Things that go by on the mill pond. Each has two pictures, in a box of the same size, with the water at the bottom of it. */

export const SIGHT_PICTURE = { width: 60, height: 30 }

const SHINE = '#CDEDE0'

/** The ring round anything that floats. It breathes a little. */
function ring(brush: Brush, x: number, y: number, width: number, isWide: boolean) {
  const out = isWide ? 2 : 0
  box(brush, SHINE, x - out, y, width + out * 2, 1)
  box(brush, 'rgba(32, 18, 58, 0.25)', x + 1, y + 1, width - 2, 1)
}

function duck(brush: Brush, x: number, y: number, isBig: boolean, isUp: boolean) {
  const top = y - (isUp ? 1 : 0)
  if (!isBig) {
    outlined(brush, YELLOW, x, top - 4, 7, 5)
    box(brush, YELLOW, x + 1, top - 6, 3, 3)
    box(brush, '#E8604E', x - 1, top - 4, 2, 1)
    box(brush, PLUM, x + 1, top - 5, 1, 1)
    ring(brush, x, y + 1, 7, isUp)
    return
  }
  outlined(brush, '#A2683A', x + 3, top - 7, 14, 8)
  box(brush, '#C99A5B', x + 7, top - 5, 7, 3)
  outlined(brush, '#2F8A57', x, top - 13, 8, 8)
  box(brush, CREAM, x + 3, top - 6, 5, 1)
  outlined(brush, YELLOW, x - 3, top - 10, 5, 3)
  box(brush, PLUM, x + 2, top - 11, 1, 2)
  ring(brush, x + 2, y + 1, 16, isUp)
}

function scattered(brush: Brush, colours: readonly string[], isUp: boolean) {
  for (const [index, [x, y]] of ([[4, 12], [13, 20], [20, 9], [27, 17], [34, 24], [40, 12], [48, 19], [54, 9], [9, 25]] as const).entries()) {
    const up = (index % 2 === 0) === isUp ? 1 : 0
    outlined(brush, colours[index % colours.length]!, x, y - up, 6, 4)
    box(brush, SHINE, x, y + 4, 5, 1)
  }
}

const PAINTS: Record<SightId, (brush: Brush, isUp: boolean) => void> = {
  'ducklings': (brush, isUp) => {
    duck(brush, 4, 25, true, isUp)
    for (const [index, x] of [25, 34, 43, 52].entries())
      duck(brush, x, 25, false, (index % 2 === 0) === isUp)
  },
  'fish': (brush, isUp) => {
    if (isUp) {
      oval(brush, PLUM, 22, 5, 17, 10)
      oval(brush, '#98A1B3', 23, 6, 15, 8)
      box(brush, '#EEF2F6', 25, 11, 10, 2)
      outlined(brush, '#C9764E', 17, 6, 6, 8)
      box(brush, PLUM, 34, 8, 2, 2)
      box(brush, SHINE, 21, 22, 2, 3)
      box(brush, SHINE, 37, 21, 2, 4)
      ring(brush, 24, 27, 12, false)
      return
    }
    for (const [x, y, width] of [[20, 24, 20], [25, 21, 10], [16, 27, 28]] as const)
      box(brush, SHINE, x, y, width, 1)
  },
  'paper-boat': (brush, isUp) => {
    const y = isUp ? 0 : 1
    for (let row = 0; row < 11; row++)
      box(brush, row === 0 ? PLUM : CREAM, 30 - row, 6 + row + y, row * 2 + 1, 1)
    line(brush, PLUM, 30, 6 + y, 19, 17 + y)
    line(brush, PLUM, 30, 6 + y, 41, 17 + y)
    for (const [index, width] of [30, 26, 22, 18].entries())
      box(brush, index === 3 ? PLUM : '#FFFFFF', 30 - width / 2, 17 + index * 2 + y, width, 2)
    // The list: a few lines of it, too small to read.
    for (const [x, down, width] of [[26, 11, 6], [25, 14, 10], [22, 19, 13]] as const)
      box(brush, '#4B6BE0', x, down + y, width, 1)
    ring(brush, 19, 26, 22, isUp)
  },
  'heron': (brush, isUp) => {
    line(brush, '#7A4A33', 27, 19, 27, 27)
    line(brush, '#7A4A33', 31, 19, 31, 27)
    outlined(brush, '#98A1B3', 21, 10, 17, 10)
    box(brush, '#C9CED8', 24, 11, 12, 3)
    box(brush, '#33456E', 20, 14, 7, 4)
    outlined(brush, '#EEF2F6', 34, 2, 5, 12)
    outlined(brush, '#EEF2F6', isUp ? 34 : 30, 0, 8, 6)
    box(brush, PLUM, isUp ? 34 : 33, 0, 5, 2)
    outlined(brush, YELLOW, isUp ? 41 : 22, 2, 9, 3)
    box(brush, PLUM, isUp ? 38 : 33, 3, 1, 1)
    ring(brush, 24, 27, 11, false)
  },
  'dragonfly': (brush, isUp) => {
    line(brush, PLUM, 18, 13, 40, 13, 3)
    line(brush, '#2B9C8F', 19, 14, 34, 14)
    outlined(brush, '#48BDAA', 34, 10, 8, 7)
    box(brush, YELLOW, 39, 12, 2, 2)
    const [top, tall] = isUp ? [2, 10] : [7, 5]
    for (const x of [24, 30]) {
      outlined(brush, '#D3EEF6', x, top, 5, tall)
      outlined(brush, '#A9D6E8', x, 15, 5, isUp ? 8 : 4)
    }
    box(brush, 'rgba(32, 18, 58, 0.22)', 20, 27, 20, 1)
  },
  'hat': (brush, isUp) => {
    const y = isUp ? 0 : 1
    outlined(brush, '#E3B878', 21, 10 + y, 18, 12)
    box(brush, '#F6D9A4', 23, 11 + y, 10, 2)
    box(brush, CORAL, 22, 17 + y, 16, 3)
    outlined(brush, '#C99A5B', 13, 20 + y, 34, 5)
    box(brush, '#E3B878', 15, 21 + y, 26, 1)
    ring(brush, 13, 26, 34, isUp)
  },
  'leaves': (brush, isUp) => scattered(brush, ['#D2703A', YELLOW, '#A03A50'], isUp),
  'robin': (brush, isUp) => {
    outlined(brush, '#CFE4EC', 8, 19, 44, 8)
    box(brush, '#EDF7FA', 11, 20, 34, 2)
    box(brush, '#9DC1D0', 24, 23, 18, 1)
    ring(brush, 8, 28, 44, isUp)
    const y = isUp ? 0 : 1
    outlined(brush, '#8A5A3C', 23, 7 + y, 14, 11)
    outlined(brush, '#8A5A3C', 17, 9 + y, 8, 4)
    outlined(brush, CORAL, 30, 8 + y, 8, 8)
    box(brush, CREAM, 28, 15 + y, 7, 2)
    box(brush, PLUM, 33, 9 + y, 1, 2)
    box(brush, YELLOW, 38, 10 + y, 3, 1)
    box(brush, PLUM, 28, 18, 1, 2)
    box(brush, PLUM, 32, 18, 1, 2)
  },
  'moon': (brush, isUp) => {
    // In slices, as it is only the water’s idea of one.
    for (let row = 0; row < 12; row++) {
      const half = Math.round(Math.sqrt(1 - ((row - 5.5) / 6) ** 2) * 13)
      const slides = (row % 3 === 0 ? 2 : -1) * (isUp ? 1 : -1)
      box(brush, row % 4 === 3 ? '#F6E7C8' : '#FFFDF4', 30 - half + slides, 3 + row * 2, half * 2, 2 - (row % 3 === 1 ? 1 : 0))
    }
  },
  'otter': (brush, isUp) => {
    oval(brush, PLUM, 13, 14, 32, 12)
    oval(brush, '#8A5A3C', 14, 15, 30, 10)
    oval(brush, '#C99A5B', 20, 16, 18, 6)
    outlined(brush, '#8A5A3C', 8, isUp ? 14 : 16, 7, 4)
    roundThing(brush, '#A2683A', 40, 11, 12, 11)
    box(brush, CREAM, 45, 16, 6, 4)
    box(brush, PLUM, 47, 15, 3, 2)
    box(brush, PLUM, 44, 14, 2, 1)
    // It has something to eat on its front, and both hands on it.
    outlined(brush, CORAL, 27, isUp ? 10 : 11, 8, 6)
    outlined(brush, '#8A5A3C', 24, 14, 4, 4)
    outlined(brush, '#8A5A3C', 34, 14, 4, 4)
    ring(brush, 12, 26, 38, isUp)
  },
  'printed-duck': (brush, isUp) => {
    const y = isUp ? 0 : 1
    outlined(brush, YELLOW, 18, 13 + y, 24, 12)
    outlined(brush, YELLOW, 32, 3 + y, 13, 12)
    outlined(brush, CORAL, 43, 8 + y, 7, 4)
    box(brush, PLUM, 39, 7 + y, 2, 2)
    // Every layer of it shows.
    for (const row of [5, 8, 11])
      box(brush, '#C98622', 33, row + y, 10, 1)
    for (const row of [16, 19, 22])
      box(brush, '#C98622', 20, row + y, 20, 1)
    ring(brush, 17, 26, 26, isUp)
  },
  'teapot': (brush, isUp) => {
    const y = isUp ? 0 : 1
    outlined(brush, '#4F8FCB', 41, 11 + y, 8, 10)
    box(brush, '#3E8C8E', 43, 13 + y, 3, 6)
    line(brush, PLUM, 19, 19 + y, 11, 11 + y, 4)
    line(brush, '#4F8FCB', 19, 18 + y, 12, 11 + y, 2)
    roundThing(brush, '#4F8FCB', 18, 8 + y, 25, 18)
    box(brush, '#7DB2E0', 23, 11 + y, 5, 3)
    for (const x of [23, 29, 35])
      box(brush, CREAM, x, 17 + y, 3, 3)
    outlined(brush, '#4F8FCB', 25, 5 + y, 11, 4)
    outlined(brush, YELLOW, 28, 2 + y, 5, 4)
    ring(brush, 17, 26, 27, isUp)
  },
  'petals': (brush, isUp) => scattered(brush, ['#FBC9DB', '#FFFFFF', '#F093B4'], isUp),
}

/** `ducklings/0` or `ducklings/1`. */
export function paintSight(look: string) {
  const [id, turn] = look.split('/') as [SightId, string]
  return picture(SIGHT_PICTURE.width, SIGHT_PICTURE.height, brush => PAINTS[id](brush, turn === '0'))
}
