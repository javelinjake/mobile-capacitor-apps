import type { feteGame } from '@ld/little-fixing-core'
import type { Brush } from '../../paint'
import { oval, roundThing } from '../../kit/shapes'
import { box, CORAL, CREAM, outlined, PLUM, YELLOW } from '../../paint'

/** What might be on Len’s cushion, lying on its side. Each is exactly as long as it is told to be: `x` to `x + long`, with `y` its middle. */

type LongThing = (brush: Brush, x: number, y: number, long: number) => void

const SHINE = 'rgba(255, 255, 255, 0.5)'

export const LONG_THINGS: Record<feteGame.CushionThing, LongThing> = {
  key: (brush, x, y, long) => {
    outlined(brush, '#C9973F', x + 11, y - 2, long - 12, 5)
    box(brush, SHINE, x + 14, y - 1, long - 18, 1)
    // Two teeth, and a gap that somebody has cut by hand.
    outlined(brush, '#C9973F', x + long - 14, y + 1, 6, 8)
    outlined(brush, '#C9973F', x + long - 7, y + 1, 7, 6)
    box(brush, '#C9973F', x + long - 13, y + 1, 4, 2)
    box(brush, '#C9973F', x + long - 6, y + 1, 5, 2)
    roundThing(brush, '#D9A84E', x, y - 8, 16, 16)
    roundThing(brush, '#6D4FA0', x + 4, y - 4, 8, 8)
  },
  trowel: (brush, x, y, long) => {
    const handle = Math.round(long * 0.38)
    outlined(brush, '#C9CED8', x + handle - 2, y - 2, 9, 4)
    // The blade comes to a point, and has been in some earth.
    const from = x + handle + 5
    const blade = long - handle - 5
    for (let along = 0; along < blade; along++) {
      const half = Math.max(1, Math.round(8 * Math.sqrt(1 - (along / blade) ** 2)))
      box(brush, PLUM, from + along, y - half, 1, half * 2)
      if (half > 1)
        box(brush, along > blade * 0.6 ? '#98A1B3' : '#C9CED8', from + along, y - half + 1, 1, half * 2 - 2)
    }
    box(brush, '#EEF2F6', from + 3, y - 3, Math.round(blade * 0.5), 1)
    outlined(brush, '#B8583C', x, y - 4, handle, 8)
    box(brush, '#D67A58', x + 2, y - 3, handle - 4, 2)
    box(brush, PLUM, x + handle - 5, y - 3, 1, 6)
  },
  candle: (brush, x, y, long) => {
    box(brush, PLUM, x + long - 6, y, 6, 2)
    box(brush, YELLOW, x + long - 1, y, 1, 2)
    outlined(brush, '#FFF3DC', x, y - 5, long - 5, 11)
    box(brush, '#FFFFFF', x + 2, y - 4, long - 9, 2)
    box(brush, '#E9D9B4', x + 1, y + 3, long - 7, 2)
    for (const drip of [0.92, 0.8, 0.66])
      outlined(brush, '#FFF3DC', x + Math.round(long * drip) - 6, y + 3, 5, drip > 0.7 ? 6 : 4)
  },
  spoon: (brush, x, y, long) => {
    outlined(brush, '#D9A86C', x, y - 3, long - 12, 6)
    box(brush, '#EFC78F', x + 2, y - 2, long - 18, 1)
    roundThing(brush, '#D9A86C', x + long - 22, y - 8, 22, 16)
    oval(brush, '#B98449', x + long - 18, y - 5, 15, 10)
    oval(brush, '#C9945A', x + long - 16, y - 3, 11, 7)
    box(brush, PLUM, x + 4, y - 1, 2, 2)
  },
  comb: (brush, x, y, long) => {
    for (let tooth = x + 2; tooth < x + long - 3; tooth += 4)
      outlined(brush, '#D67A58', tooth, y - 1, 3, 9)
    outlined(brush, '#D67A58', x, y - 7, long, 8)
    box(brush, '#F0A48A', x + 2, y - 6, long - 4, 2)
  },
  whistle: (brush, x, y, long) => {
    outlined(brush, '#C9CED8', x, y - 4, long, 8)
    box(brush, '#FFFFFF', x + 2, y - 3, long - 4, 1)
    box(brush, '#98A1B3', x + 1, y + 1, long - 2, 2)
    outlined(brush, '#2F8A57', x, y - 4, 16, 8)
    box(brush, PLUM, x + 10, y - 3, 4, 3)
    for (let hole = 0; hole < 6; hole++)
      box(brush, PLUM, x + Math.round(long * (0.42 + hole * 0.085)), y - 1, 2, 2)
  },
  rock: (brush, x, y, long) => {
    outlined(brush, '#F093B4', x, y - 6, long, 12)
    box(brush, '#FBC9DB', x + 2, y - 5, long - 4, 3)
    box(brush, '#D9749A', x + 1, y + 3, long - 2, 2)
    outlined(brush, CREAM, x + long - 5, y - 6, 5, 12)
    for (const [across, down] of [[1, 2], [1, 5], [1, 8]] as const)
      box(brush, CORAL, x + long - 5 + across, y - 6 + down, 3, 1)
    // Still in its wrapper at this end, with a paper label.
    for (let twist = 0; twist < 3; twist++)
      box(brush, '#FFFFFF', x + 3 + twist * 3, y - 5, 1, 10)
    outlined(brush, CREAM, x + 16, y - 5, 18, 10)
    box(brush, '#4F8FCB', x + 19, y - 2, 12, 1)
    box(brush, '#4F8FCB', x + 19, y + 1, 9, 1)
  },
  hammer: (brush, x, y, long) => {
    outlined(brush, '#D9A86C', x, y - 3, long - 4, 6)
    box(brush, '#EFC78F', x + 2, y - 2, long - 18, 1)
    outlined(brush, '#5A5280', x, y - 4, 13, 8)
    outlined(brush, '#C9CED8', x + long - 13, y - 9, 13, 18)
    box(brush, '#EEF2F6', x + long - 11, y - 8, 3, 16)
    box(brush, '#98A1B3', x + long - 4, y - 8, 3, 16)
  },
}
