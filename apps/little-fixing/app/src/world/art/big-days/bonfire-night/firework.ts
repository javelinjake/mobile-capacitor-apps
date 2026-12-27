import type { bonfireGame } from '@ld/little-fixing-core'
import type { Brush } from '../../paint'
import { icon } from '../../icons'
import { box, CREAM, outlined, picture, PLUM } from '../../paint'

/** The fireworks themselves, before anybody lights them: a paper tube each, with a picture on the front of what it does. */

type Kind = bonfireGame.Kind

export const FIREWORK = { width: 18, height: 30 }

/** The paper round each one. The shape on top is what tells them apart, for anybody who does not see the colours. */
const PAPER: Record<Kind, readonly [face: string, light: string, dark: string]> = {
  fountain: ['#F2B53A', '#FFD97A', '#C98A24'],
  wheel: ['#4FAE62', '#86D08C', '#357F48'],
  candle: ['#E8604E', '#FF9A86', '#B4402F'],
  rocket: ['#4F8FCB', '#8CC0EC', '#336796'],
  willow: ['#8A6ABF', '#B79CE0', '#65488F'],
  crackler: ['#E98BB4', '#FFBAD4', '#BD6189'],
  whistler: ['#A9A3B8', '#CFCADB', '#7D778E'],
}

const tops: Record<Kind, (brush: Brush, paper: readonly [string, string, string]) => void> = {
  // A cone, with a hole in the end.
  fountain(brush, [face, light]) {
    for (let row = 0; row < 8; row++) {
      const half = 2 + Math.floor(row * 0.75)
      box(brush, PLUM, 8 - half, 3 + row, half * 2 + 2, 1)
      box(brush, face, 9 - half, 3 + row, half * 2, 1)
      box(brush, light, 9 - half, 3 + row, 1, 1)
    }
    box(brush, PLUM, 7, 2, 4, 1)
  },
  // A wheel on a post.
  wheel(brush, [face, light]) {
    box(brush, PLUM, 5, 0, 8, 10)
    box(brush, PLUM, 4, 1, 10, 8)
    box(brush, face, 6, 1, 6, 8)
    box(brush, face, 5, 2, 8, 6)
    box(brush, CREAM, 8, 1, 1, 8)
    box(brush, CREAM, 5, 4, 8, 1)
    box(brush, light, 6, 2, 2, 2)
    box(brush, PLUM, 8, 4, 2, 2)
    box(brush, '#E8604E', 12, 0, 3, 2)
    box(brush, '#E8604E', 3, 7, 3, 2)
  },
  // Open at the top, with a ball waiting in it.
  candle(brush, [face, light, dark]) {
    outlined(brush, face, 4, 3, 10, 9)
    box(brush, light, 5, 4, 1, 7)
    box(brush, dark, 5, 4, 8, 1)
    box(brush, CREAM, 5, 7, 8, 2)
    box(brush, PLUM, 7, 1, 4, 3)
    box(brush, '#8FD6CC', 8, 2, 2, 2)
  },
  // A pointed nose, a good deal wider than it is.
  rocket(brush, [face, light]) {
    for (let row = 0; row < 11; row++) {
      const half = 1 + Math.floor(row * 0.62)
      box(brush, PLUM, 8 - half, row, half * 2 + 2, 1)
      if (row > 0) {
        box(brush, row > 8 ? CREAM : '#E8604E', 9 - half, row, half * 2, 1)
        box(brush, row > 8 ? face : light, 9 - half, row, 1, 1)
      }
    }
  },
  // Round, and gold, and in no hurry.
  willow(brush) {
    box(brush, PLUM, 6, 1, 6, 11)
    box(brush, PLUM, 4, 3, 10, 9)
    box(brush, '#F2B53A', 6, 2, 6, 10)
    box(brush, '#F2B53A', 5, 4, 8, 8)
    box(brush, '#FFD97A', 6, 3, 3, 2)
    box(brush, '#C98A24', 6, 7, 1, 5)
    box(brush, '#C98A24', 9, 6, 1, 6)
    box(brush, '#C98A24', 12, 7, 1, 5)
  },
  // A flat lid and a curly fuse, and spots.
  crackler(brush, [face, light]) {
    outlined(brush, face, 2, 6, 14, 6)
    box(brush, light, 3, 7, 12, 1)
    for (const x of [4, 8, 12])
      box(brush, CREAM, x, 9, 2, 2)
    box(brush, PLUM, 9, 3, 1, 3)
    box(brush, PLUM, 10, 2, 2, 1)
    box(brush, PLUM, 12, 1, 1, 1)
    box(brush, '#F2B53A', 13, 0, 1, 1)
  },
  // Hardly there at all.
  whistler(brush, [face, light]) {
    outlined(brush, face, 6, 1, 6, 11)
    box(brush, light, 7, 2, 1, 9)
    box(brush, PLUM, 8, 4, 3, 2)
    box(brush, face, 8, 4, 3, 1)
  },
}

/** One of them, 18 by 30, standing up. The bottom three rows are for being in the sand. */
export function paintFirework(kind: Kind): HTMLCanvasElement {
  return picture(FIREWORK.width, FIREWORK.height, (brush) => {
    const paper = PAPER[kind]
    tops[kind](brush, paper)
    outlined(brush, paper[0], 1, 11, 16, 19)
    box(brush, paper[1], 2, 12, 1, 17)
    box(brush, paper[2], 15, 12, 1, 17)
    box(brush, '#1D1B45', 2, 12, 14, 14)
    brush.drawImage(icon(`firework-${kind}`), 2, 12)
  })
}
