import type { eggGame } from '@ld/little-fixing-core'
import type { Brush } from '../../paint'
import { line } from '../../kit/shapes'
import { box, CREAM, outlined, picture, PLUM, shade } from '../../paint'
import { paintEgg } from './eggs'

/** Marta’s corner of the front: a rug, a chair, a flask, a book, and somewhere to put eggs. And six of Sunita’s that are real. */

const WICKER = { light: '#EBCB7A', mid: '#CF9A4C', dark: '#9A6A34' }

/** A basket that many pixels wide, with whatever is in it looking over the edge. */
function basket(brush: Brush, x: number, y: number, wide: number, eggs: readonly eggGame.EggKind[]) {
  eggs.forEach((kind, number) => brush.drawImage(paintEgg(kind, number), x + 1 + (number % 4) * 3, y - 4 + (number % 3 === 1 ? -2 : 0)))
  outlined(brush, WICKER.mid, x, y, wide, 9)
  for (let row = 0; row < 3; row++) {
    for (let across = row % 2; across < wide - 3; across += 4) {
      box(brush, WICKER.light, x + 1 + across, y + 1 + row * 2, 2, 1)
      box(brush, WICKER.dark, x + 1 + across, y + 2 + row * 2, 2, 1)
    }
  }
}

function rug(brush: Brush) {
  box(brush, PLUM, 0, 25, 40, 11)
  for (let stripe = 0; stripe < 38; stripe++)
    box(brush, ['#E8604E', '#FFF3DC', '#E8604E', '#8FB8E0'][Math.floor(stripe / 4) % 4]!, 1 + stripe, 26, 1, 9)
  box(brush, '#FFFFFF', 1, 30, 38, 1)
}

/** A chair with a back. It is all that she asked for. */
function chair(brush: Brush, x: number) {
  shade(brush, x - 1, 28, 16, 3)
  outlined(brush, '#B9825A', x, 2, 14, 13)
  box(brush, '#8E5B3E', x + 3, 4, 2, 9)
  box(brush, '#8E5B3E', x + 9, 4, 2, 9)
  outlined(brush, '#D7A677', x - 1, 14, 16, 5)
  for (const leg of [x, x + 11])
    outlined(brush, '#8E5B3E', leg, 18, 3, 11)
}

function flaskAndBook(brush: Brush, isRead: boolean) {
  outlined(brush, '#1FA39A', 34, 17, 6, 12)
  box(brush, '#BDEFE8', 35, 19, 1, 8)
  outlined(brush, '#E8604E', 34, 14, 6, 4)
  if (isRead) {
    // Open, face down, on the seat.
    outlined(brush, '#7A5BB5', 21, 11, 12, 4)
    line(brush, PLUM, 27, 11, 27, 13)
    return
  }
  outlined(brush, '#7A5BB5', 22, 11, 10, 4)
  box(brush, CREAM, 23, 13, 8, 1)
}

/** Her sandwiches, in a tin with the lid off. */
function sandwiches(brush: Brush) {
  outlined(brush, '#B9BED3', 17, 26, 13, 7)
  box(brush, '#FFF3DC', 18, 27, 11, 2)
  box(brush, '#F2B53A', 18, 29, 11, 1)
  box(brush, '#FFF3DC', 18, 30, 11, 2)
}

/** The rug, before with all twelve in one basket, and after with three smaller ones in a row. 40 by 36. */
export function paintRug(isOver: boolean): HTMLCanvasElement {
  return picture(40, 36, (brush) => {
    chair(brush, 20)
    rug(brush)
    flaskAndBook(brush, isOver)
    if (isOver) {
      basket(brush, 1, 27, 11, ['silk', 'bright'])
      basket(brush, 13, 27, 11, ['bright', 'wood'])
      basket(brush, 25, 27, 11, ['glow', 'bright'])
      return
    }
    sandwiches(brush)
    basket(brush, 1, 24, 16, ['bright', 'silk', 'bright', 'glow', 'bright', 'wood'])
  })
}

/** A box for six, open, with a word on each of the five that are in it. 18 by 17. */
export function paintEggBox(): HTMLCanvasElement {
  return picture(18, 17, (brush) => {
    shade(brush, 0, 14, 18, 3)
    outlined(brush, '#9DB3A6', 0, 0, 18, 8)
    box(brush, '#C3D4C8', 1, 1, 16, 1)
    for (let row = 0; row < 2; row++) {
      for (let egg = 0; egg < 3; egg++) {
        if (row === 1 && egg === 2)
          continue
        const [x, y] = [2 + egg * 5, 4 + row * 4]
        outlined(brush, egg % 2 === 0 ? '#F0C9A0' : '#E3AE80', x - 1, y, 6, 6)
        box(brush, '#FFF3DC', x, y + 1, 1, 1)
      }
    }
    outlined(brush, '#9DB3A6', 0, 11, 18, 6)
    for (let bump = 2; bump < 16; bump += 5)
      box(brush, '#7E968A', bump, 13, 3, 2)
  })
}
