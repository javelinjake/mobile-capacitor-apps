import type { Brush } from '../paint'
import { line } from '../kit/shapes'
import { box, CORAL, outlined, picture, PLUM, shade, stamp } from '../paint'

/** The scarecrow and the crows who have adopted him. */

/** How big his picture is. The post is in the middle. */
export const SCARECROW = { width: 58, height: 56, middle: 29 }

const COAT = { face: '#C4603C', light: '#DB8468', dark: '#9A4527' }
const STRAW = '#F2D279'

/** One sleeve empty, or a hand in it and waving. `frame` is which way the wave has got to. */
export function paintScarecrow(look: 'broken' | 'mended', frame = 0) {
  const { width, height, middle } = SCARECROW
  return picture(width, height, (brush) => {
    shade(brush, middle - 12, 51, 26, 5, 0.3)
    outlined(brush, '#7A4A33', middle - 3, 34, 6, 22)
    box(brush, '#9C6242', middle - 2, 35, 1, 19)
    // His good arm, straight out to your right, and the hand the crows shake.
    outlined(brush, COAT.face, middle + 8, 21, 14, 8)
    box(brush, COAT.light, middle + 9, 22, 12, 1)
    glove(brush, middle + 21, 21)
    if (look === 'broken') {
      // The other sleeve hangs down with nothing in it.
      line(brush, PLUM, middle - 11, 21, middle - 17, 34, 7)
      line(brush, COAT.face, middle - 10, 22, middle - 16, 34, 5)
      line(brush, COAT.light, middle - 10, 22, middle - 16, 33)
      box(brush, COAT.dark, middle - 16, 37, 5, 2)
      box(brush, PLUM, middle - 16, 39, 5, 1)
      for (const [x, y] of [[-16, 40], [-13, 41], [-12, 39]] as const)
        box(brush, STRAW, middle + x, y, 1, 2)
    }
    else {
      // Up, and going from side to side.
      const lean = [-1, 2, 5][frame]!
      line(brush, PLUM, middle - 12, 20, middle - 17 - lean, 9, 7)
      line(brush, COAT.face, middle - 11, 21, middle - 16 - lean, 10, 5)
      line(brush, COAT.light, middle - 11, 21, middle - 16 - lean, 10)
      wavingHand(brush, middle - 20 - lean, 0)
    }
    outlined(brush, COAT.face, middle - 11, 18, 22, 20)
    outlined(brush, COAT.face, middle - 9, 34, 18, 7)
    box(brush, COAT.face, middle - 8, 34, 16, 4)
    box(brush, COAT.light, middle - 10, 19, 20, 2)
    box(brush, COAT.dark, middle + 5, 21, 5, 16)
    outlined(brush, '#6F9A8C', middle - 7, 27, 7, 7)
    for (const button of [23, 28, 33])
      box(brush, PLUM, middle + 1, button, 1, 2)
    for (const straw of [-7, -3, 2, 6])
      box(brush, STRAW, middle + straw, 40, 2, 2)
    head(brush, middle)
  })
}

/** A sack with a face on it, and his hat. */
function head(brush: Brush, middle: number) {
  outlined(brush, STRAW, middle - 7, 6, 14, 14)
  box(brush, '#E0B95C', middle + 3, 8, 3, 11)
  box(brush, PLUM, middle - 4, 11, 2, 2)
  box(brush, PLUM, middle + 1, 11, 2, 2)
  for (const stitch of [-4, -2, 0, 2])
    box(brush, PLUM, middle + stitch, 15 + (stitch === -4 || stitch === 2 ? 0 : 1), 1, 1)
  box(brush, '#F0A98E', middle - 6, 14, 2, 1)
  outlined(brush, '#8E5A3A', middle - 5, 0, 10, 7)
  outlined(brush, '#8E5A3A', middle - 10, 5, 20, 4)
  box(brush, CORAL, middle - 4, 4, 8, 1)
  box(brush, '#B07A50', middle - 3, 1, 4, 1)
}

function glove(brush: Brush, x: number, y: number) {
  outlined(brush, STRAW, x, y, 7, 8)
  box(brush, '#E0B95C', x + 1, y + 5, 5, 2)
}

/** The new one: four fingers, wide apart, so that you can see it from the lane. */
function wavingHand(brush: Brush, x: number, y: number) {
  for (const finger of [0, 3, 6]) {
    box(brush, PLUM, x + finger, y, 4, 8)
    box(brush, '#FFE08A', x + finger + 1, y + 1, 2, 7)
  }
  outlined(brush, '#FFE08A', x, y + 5, 10, 7)
  box(brush, '#FFE08A', x + 1, y + 4, 2, 3)
  box(brush, '#FFE08A', x + 4, y + 4, 2, 3)
  box(brush, '#FFE08A', x + 7, y + 4, 2, 3)
  box(brush, '#E0B95C', x + 1, y + 9, 8, 2)
}

const CROW = { K: PLUM, B: '#4B4470', b: '#6F68A0', Y: '#F2B53A', W: '#FFFFFF' }
const STANDING = [
  '......KKKK....',
  '.....KBBBBK...',
  '.....KBWKBKYY.',
  '.....KBBBBKYYY',
  '.KKKKKBBBBK...',
  'KbbBBBBBBBK...',
  'KBbbBBBBBK....',
  '.KBBbBBBBK....',
  '..KKBBBKK.....',
  '....YK.YK.....',
  '....YY.YY.....',
]
/** One wing right up, with its feathers spread. */
const WAVING = [
  'KKK...........',
  'KbbK..........',
  '.KbbK.KKKK....',
  'KKbbbKBBBBK...',
  'KbbbbKBWKBKYY.',
  '.KKbbKBBBBKYYY',
  '..KbbbBBBBK...',
  '.KBBbBBBBBK...',
  '.KBBBBBBBK....',
  '.KBBBBBBBK....',
  '..KKBBBKK.....',
  '....YK.YK.....',
  '....YY.YY.....',
]

/** A crow, 14 by 13, facing right, with room for what it found. */
export function paintCrow(look: 'standing' | 'waving' | 'holding') {
  return picture(24, 15, (brush) => {
    shade(brush, 2, 13, 11, 2)
    const rows = look === 'waving' ? WAVING : STANDING
    stamp(brush, rows, CROW, 0, 15 - rows.length)
    // By the wrist, politely.
    if (look === 'holding')
      wavingHand(brush, 13, 2)
  })
}
