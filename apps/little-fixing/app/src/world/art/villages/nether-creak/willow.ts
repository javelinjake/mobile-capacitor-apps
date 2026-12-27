import type { Brush } from '../../paint'
import { rooted } from '../../kit/lean'
import { treesNow } from '../../kit/months'
import { oval } from '../../kit/shapes'
import { snowOnCrown } from '../../kit/snow'
import { fallenLeaves, isInLeaf } from '../../kit/trees'
import { box, outlined, PLUM, scatter, shade } from '../../paint'

/** The trees round the pond, which all look as if they have just been told something. */

const LEAF = { face: '#5B9A3F', light: '#7FBB55', shine: '#B4E07F', dark: '#3F732E' }
const TWIG = { main: '#A9803E', dark: '#7A4A33' }
const WIDE = 58
const TALL = 62

/** `x`, `y` is its top left. 58 by 62, its shadow included. */
export function willow(brush: Brush, x: number, y: number) {
  rooted(brush, x, y, WIDE, TALL, upright)
}

function upright(brush: Brush, x: number, y: number) {
  shade(brush, x + 8, y + 54, 44, 7, 0.3)
  outlined(brush, '#7A4A33', x + 24, y + 24, 10, 35)
  box(brush, '#9C6242', x + 25, y + 25, 2, 33)
  box(brush, '#5B3426', x + 31, y + 25, 2, 33)
  fallenLeaves(brush, x + 29, y + 57, 30)
  const isBare = !isInLeaf()
  if (!isBare) {
    oval(brush, PLUM, x + 5, y, 48, 36)
    oval(brush, LEAF.face, x + 6, y + 1, 46, 34)
    oval(brush, LEAF.light, x + 9, y + 2, 32, 20)
  }
  // Strings of leaves, down from the top, each as long as it likes.
  for (let strand = 0; strand < 19; strand++) {
    const across = 2 + strand * 3
    const from = Math.abs(across - WIDE / 2) / (WIDE / 2)
    const top = y + 3 + Math.round(from ** 2 * 20)
    const long = Math.round(26 + scatter(strand, 1, 491) * 14 - (1 - from) * 6)
    if (isBare) {
      box(brush, strand % 2 === 0 ? TWIG.main : TWIG.dark, x + across, top, 1, treesNow() === 'buds' ? long : long - 4)
      if (treesNow() === 'buds')
        box(brush, LEAF.shine, x + across, top + long - 9, 1, 6)
      continue
    }
    box(brush, PLUM, x + across - 1, top + 6, 4, long - 4)
    box(brush, strand % 3 === 0 ? LEAF.light : LEAF.face, x + across, top + 4, 2, long - 3)
    box(brush, LEAF.dark, x + across, top + long - 6, 2, 4)
    if (strand % 2 === 0)
      box(brush, LEAF.shine, x + across, top + 5 + strand % 5, 1, 4)
  }
  snowOnCrown(brush, x + 5, y, 48, 34)
}
