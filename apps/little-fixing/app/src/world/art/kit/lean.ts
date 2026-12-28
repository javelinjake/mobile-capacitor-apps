import type { Brush } from '../paint'
import { picture } from '../paint'
import { dressNow } from './months'

/** The wind blows in off the sea, from left to right. Everything that can lean leans that way. */

export const isWindyNow = () => dressNow().weather === 'wind'

/** What holds on at the bottom, a flower, or at the top, a flag. */
export type Hold = 'bottom' | 'top'

/**
 * The same picture with the loose end blown `by` pixels to the right. It is that much wider, and its left edge stays where it
 * was. `posts` is how much at each end is a post, and does not go anywhere.
 */
export function blown(thing: HTMLCanvasElement, by: number, hold: Hold = 'bottom', posts = 0): HTMLCanvasElement {
  const { width, height } = thing
  return picture(width + by, height, (brush) => {
    for (let row = 0; row < height; row++) {
      const loose = hold === 'bottom' ? (height - 1 - row) / height : row / height
      const middle = width - posts * 2
      brush.drawImage(thing, posts, row, middle, 1, posts + Math.round(by * loose), row, middle, 1)
      if (posts > 0) {
        brush.drawImage(thing, 0, row, posts, 1, 0, row, posts, 1)
        brush.drawImage(thing, width - posts, row, posts, 1, width - posts, row, posts, 1)
      }
    }
  })
}

/** How far the top of a tree goes over. It is drawn into the ground, so it goes and it stays there. */
const TREE_LEANS = 4

/** Something with roots, `width` by `height`, straight on to the picture: upright, or leaning if it is blowing. */
export function rooted(brush: Brush, x: number, y: number, width: number, height: number, draw: (brush: Brush, x: number, y: number) => void) {
  if (!isWindyNow())
    return draw(brush, x, y)
  brush.drawImage(blown(picture(width, height, own => draw(own, 0, 0)), TREE_LEANS), x, y)
}

/** The same for one with a picture to itself. */
export const inTheWind = (thing: HTMLCanvasElement) => isWindyNow() ? blown(thing, TREE_LEANS) : thing
