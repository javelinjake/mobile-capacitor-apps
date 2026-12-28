import type { Brush } from '../paint'
import { box } from '../paint'

/** Green is lost on the water, so a duck you have chosen is in yellow. */
const COLOURS = { sure: '#5BE0A0', edge: '#FFE08A', chosen: '#FFE08A' }

/** Four corners round the one you would get, in either game. `up` is how far it stands over the spot it is on. */
export function marks(brush: Brush, x: number, y: number, how: keyof typeof COLOURS, up = 14) {
  for (const side of [-1, 1]) {
    for (const [top, tall] of [[y - up, 1], [y - up, 4], [y + 2, 1], [y - 1, 4]] as const) {
      const wide = tall === 1 ? 4 : 1
      box(brush, COLOURS[how], side < 0 ? x - 10 : x + 10 - wide, top, wide, tall)
    }
  }
}
