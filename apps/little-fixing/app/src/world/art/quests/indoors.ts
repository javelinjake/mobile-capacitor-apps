import type { Brush } from '../paint'
import { oval, roundThing } from '../kit/shapes'
import { paintGhost } from '../kit/arcade'
import { box, CORAL, CREAM, outlined, picture, PLUM, scatter, shade, stamp, YELLOW } from '../paint'

/** Mr Cole’s second ghost, and what twenty-two years of postcards looks like. */

/** The small one: its hands up to its mouth, and one eye on you. */
const SMALL = [
  '....XXXXX....',
  '..XXXXXXXXx..',
  '.XXXXXXXXXXx.',
  '.XKKKXXKKKXx.',
  '.XKWKXXKWKXx.',
  '.XKKKXXKKKXx.',
  'XXXXXXXXXXXxx',
  'XXXXKKKXXXXxx',
  '.XXXKKKXXXXx.',
  '.XXXXXXXXXXx.',
  '.XXXXXXXXXXx.',
  '.XXxXXXxXXXx.',
  '.XX..XX..XXx.',
]
const PAINT = { X: '#C8F6C0', x: '#8FDC9C', K: PLUM, W: '#FFFFFF' }

/**
 * A tall black box with its curtain drawn back, 30 by 52. It has one spring in it, then somebody on the end of it. `up` is how
 * far out they are: the frightening one all the way, and the frightened one never quite.
 */
export function paintDarkCorner(look: 'broken' | 'frightening' | 'frightened', up = 0) {
  return picture(30, 52, (brush) => {
    shade(brush, 1, 49, 28, 3)
    outlined(brush, '#2F2850', 0, 4, 30, 46)
    box(brush, '#150F22', 3, 8, 24, 38)
    outlined(brush, '#C2416B', 0, 1, 30, 6)
    for (let point = 2; point < 28; point += 4)
      box(brush, CREAM, point, 6, 2, 2)
    // The curtain, tied to one side.
    outlined(brush, '#75273F', 1, 7, 6, 40)
    box(brush, '#A03A50', 2, 8, 1, 38)
    outlined(brush, YELLOW, 1, 30, 7, 3)
    outlined(brush, '#5A5280', 1, 45, 28, 5)
    const spring = (from: number) => {
      for (let turn = from; turn < 45; turn += 3) {
        box(brush, '#98A1B3', 14, turn, 7, 1)
        box(brush, '#6B748A', 14 + turn % 2 * 5, turn + 1, 2, 1)
      }
    }
    if (look === 'broken')
      return spring(34)
    if (look === 'frightening') {
      spring(38 - up)
      brush.drawImage(paintGhost({ frame: 0 }), 0, 0, 26, 35, 4, 9 - up, 24, 32)
      brush.globalAlpha = 0.28
      oval(brush, '#8FF09A', 5, 9 - up, 21, 30)
      brush.globalAlpha = 1
      return
    }
    spring(37 + up)
    stamp(brush, SMALL, PAINT, 11, 25 + up)
    // Behind the edge of the curtain, holding on.
    outlined(brush, '#75273F', 5, 24, 7, 22)
    box(brush, '#A03A50', 6, 25, 1, 20)
    box(brush, PAINT.X, 9, 34 + up, 4, 3)
  })
}

/** What glows of it once the lights are off: the same size, and nothing but paint. */
export function paintGhostGlow(look: 'frightening' | 'frightened') {
  return picture(30, 52, (brush) => {
    brush.globalAlpha = 0.34
    if (look === 'frightening')
      roundThing(brush, '#8FF09A', 4, 9, 22, 30)
    else
      roundThing(brush, '#8FF09A', 10, 24, 15, 16)
    brush.globalAlpha = 1
  })
}

const CARDS = ['#9FD3E6', '#F78E7C', '#FFE09A', '#7FD48E', '#A9B9F8', '#FFF3DC', '#F6A8C6'] as const
const card = (brush: Brush, x: number, y: number, salt: number) => {
  box(brush, PLUM, x, y, 6, 5)
  box(brush, CREAM, x + 1, y + 1, 4, 3)
  box(brush, CARDS[Math.floor(scatter(x, y, salt) * CARDS.length)]!, x + 1, y + 1, 4, 2)
}

/** On top of the drawers, 34 by 30: more than they will hold, or a rack with a year to a row, or the few that are waiting for a pin. */
export function paintPostcardRack(look: 'broken' | 'in-order' | 'on-the-wall') {
  return picture(34, 30, (brush) => {
    if (look === 'broken') {
      for (let index = 0; index < 15; index++)
        card(brush, 2 + (index * 11) % 25, 18 + (index * 5) % 9 - (index % 3) * 4, 5)
      return
    }
    outlined(brush, '#4B6BE0', 0, look === 'in-order' ? 2 : 18, 34, look === 'in-order' ? 27 : 11)
    const rows = look === 'in-order' ? 4 : 1
    for (let row = 0; row < rows; row++) {
      const y = look === 'in-order' ? 4 + row * 6 : 20
      box(brush, '#26389A', 1, y + 5, 32, 1)
      for (let across = 0; across < (look === 'in-order' ? 10 : 3); across++) {
        box(brush, CREAM, 2 + across * 3, y, 2, 5)
        box(brush, CARDS[(across + row * 3) % CARDS.length]!, 2 + across * 3, y, 2, 2)
      }
    }
    if (look === 'in-order')
      box(brush, CORAL, 14, 9, 1, 5)
  })
}

/** A lighthouse, if you stand back: a letter to a card. */
const WALL = [
  '....YY....',
  'YY.WWWW.YY',
  '..RYYYYR..',
  'YY.WWWW.YY',
  '...RRRR...',
  '...RRRR...',
  '...WWWW...',
  '...WWWW...',
  '..RRRRR...',
  '..RRRRRR..',
  '..WWWWWW..',
  '..WWWWWW..',
  'BBRRRRRRBB',
  'BGBBGBBBGB',
]
const PINNED: Record<string, readonly string[]> = { Y: ['#FFE09A', '#FFD34D'], W: ['#FFF8EA', '#F0EAFA'], R: ['#E8604E', '#F78E7C'], B: ['#4F8FCB', '#6FA9C9'], G: ['#48BDAA', '#48BDAA'] }

/** Eleven hundred of them, up the inside of the dome. 52 by 58. */
export function paintPostcardWall() {
  return picture(52, 58, (brush) => {
    WALL.forEach((row, down) => [...row].forEach((letter, across) => {
      const tones = PINNED[letter]
      if (!tones)
        return
      const [x, y] = [1 + across * 5, 1 + down * 4]
      box(brush, 'rgba(42, 31, 61, 0.5)', x, y + 1, 5, 4)
      box(brush, CREAM, x, y, 4, 3)
      box(brush, tones[Math.floor(scatter(across, down, 3) * 2)]!, x, y, 4, 2)
    }))
  })
}
