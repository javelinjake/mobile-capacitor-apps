import type { Brush } from '../../paint'
import { bonfireGame as game } from '@ld/little-fixing-core'
import { paintGlow } from '../../kit/glow'
import { write } from '../../kit/letters'
import { box, CREAM, outlined, picture, PLUM, shade } from '../../paint'
import { paintFlames } from './fire'
import { paintGuy } from './night'

/** What Bonfire Night puts out: ten tubes at the end of the jetty, a guy in a wheelbarrow, and a match to what has been piling up all month. */

const SMALL = ['#F2B53A', '#4FAE62', '#E8604E', '#4F8FCB', '#8A6ABF', '#E98BB4', '#A9A3B8']

/** The trays on the jetty, 64 by 30. Afterwards there is only a bit of smoke. */
export function paintRackOutside(isOver: boolean): HTMLCanvasElement {
  return picture(64, 30, (brush) => {
    shade(brush, 1, 26, 62, 4, 0.3)
    for (const leg of [3, 30, 57])
      outlined(brush, '#5B3426', leg, 20, 4, 9)
    for (let tube = 0; tube < game.PLACES; tube++) {
      const x = 4 + tube * 6
      if (isOver) {
        outlined(brush, '#C9A06A', x - 1, 12, 5, 4)
        box(brush, '#4A3226', x, 13, 3, 1)
        continue
      }
      const colour = SMALL[tube * 3 % SMALL.length]!
      outlined(brush, colour, x - 1, 7, 5, 9)
      box(brush, CREAM, x, 11, 3, 1)
      box(brush, PLUM, x, 5, 3, 2)
      box(brush, colour, x + 1, 5, 1, 2)
    }
    if (isOver) {
      // Number four, which does not want to go home either.
      for (const [x, y] of [[23, 9], [24, 7], [23, 5], [25, 3], [24, 1]] as const)
        box(brush, 'rgba(230, 228, 244, 0.6)', x, y, 2, 1)
    }
    outlined(brush, '#D9B274', 0, 14, 64, 4)
    outlined(brush, '#7A4A33', 0, 17, 64, 6)
    box(brush, '#A2683A', 1, 18, 62, 1)
  })
}

/** 32 by 40. He is hatless until you have seen to that, and then he is not there at all. */
export function paintGuyOutside(isOver: boolean): HTMLCanvasElement {
  return picture(32, 40, (brush) => {
    shade(brush, 2, 36, 28, 4, 0.3)
    if (!isOver) {
      brush.drawImage(paintGuy(null), 1, 0)
      return
    }
    // The barrow is the bottom half of the same picture, with a glove left in it.
    brush.drawImage(paintGuy(null), 0, 28, 30, 12, 1, 28, 30, 12)
    outlined(brush, '#2E8C86', 3, 25, 23, 5)
    box(brush, '#1F6660', 4, 26, 21, 2)
    box(brush, '#FFF3DC', 7, 24, 4, 3)
    thankYou(brush, 1, 0)
  })
}

function thankYou(brush: Brush, x: number, y: number) {
  box(brush, PLUM, x + 14, y + 14, 2, 12)
  outlined(brush, CREAM, x, y, 30, 16)
  write(brush, 'THANK', x + 6, y + 2, PLUM)
  write(brush, 'YOU', x + 10, y + 9, PLUM)
}

/** How many pictures of the flames there are, and how big each is. */
export const FLAMES_MOVE = 14
export const FLAME = { width: 46, height: 66 }

/** One of them, for the pile that has been growing on the quay since the beginning of the month. */
export function paintFlame(which: number): HTMLCanvasElement {
  return picture(FLAME.width, FLAME.height, (brush) => {
    const image = brush.createImageData(FLAME.width, FLAME.height)
    paintFlames(image, which / 7)
    brush.putImageData(image, 0, 0)
  })
}

/** What it does to the grass, from its middle. */
export const WARMTH = { across: 100, down: 70 }
export const paintWarmth = () => paintGlow(WARMTH.across, WARMTH.down, '#FF9E48', 0.5)
