import type { Brush } from '../paint'
import { hangs, line } from '../kit/shapes'
import { box, outlined, picture, PLUM, shade } from '../paint'

/** Where something is going to be: a peg at each corner, string between them, and a bit of paper that says what it is. */

const STRING = '#FFF3DC'

/** How far a peg stands up. */
const PEG = 9

/** One peg, 4 by 9, from its top left. */
function peg(brush: Brush, x: number, y: number) {
  box(brush, 'rgba(32, 18, 58, 0.24)', x, y + PEG - 1, 6, 2)
  outlined(brush, '#D69A5E', x, y, 4, PEG)
  box(brush, '#E8604E', x + 1, y + 1, 2, 2)
}

function string(brush: Brush, fromX: number, fromY: number, toX: number, toY: number) {
  const steps = Math.max(Math.abs(toX - fromX), Math.abs(toY - fromY), 1)
  for (let step = 0; step <= steps; step++) {
    const along = step / steps
    const down = Math.round(fromY + (toY - fromY) * along) + hangs(along, 1)
    box(brush, PLUM, Math.round(fromX + (toX - fromX) * along), down + 1, 1, 1)
    box(brush, STRING, Math.round(fromX + (toX - fromX) * along), down, 1, 1)
  }
}

/** Pegs round a bit of ground this wide and this deep, straight on to a picture. The far pair stands `PEG` up from its top. */
export function pegsRound(brush: Brush, x: number, y: number, width: number, depth: number, part: 'far' | 'near' | 'both' = 'both') {
  const near = y + depth
  if (part !== 'near') {
    peg(brush, x, y)
    peg(brush, x + width - 4, y)
    string(brush, x + 3, y + 3, x + width - 4, y + 3)
  }
  if (part === 'far')
    return
  string(brush, x + 1, y + 3, x + 1, near + 3)
  string(brush, x + width - 2, y + 3, x + width - 2, near + 3)
  peg(brush, x, near)
  peg(brush, x + width - 4, near)
  string(brush, x + 3, near + 3, x + width - 4, near + 3)
  note(brush, x + Math.floor(width / 2) - 4, near + 3)
}

/** The plan itself, folded over the string. */
function note(brush: Brush, x: number, y: number) {
  outlined(brush, '#FFFDF4', x, y, 9, 7)
  box(brush, '#4F8FCB', x + 2, y + 2, 5, 1)
  box(brush, '#4F8FCB', x + 2, y + 4, 3, 1)
}

/** Pegs and string round a bit of ground, for a sprite. It is `depth + 11` tall. */
export const paintPegs = (width: number, depth: number) => picture(width + 2, depth + PEG + 2, brush => pegsRound(brush, 0, 0, width, depth))

/** A small pile of what has been printed, waiting to be used: 18 wide by 9. */
export function pile(brush: Brush, x: number, y: number, [light, main]: readonly [string, string]) {
  shade(brush, x, y + 7, 18, 3)
  for (const [across, down] of [[0, 4], [9, 4], [4, 0]] as const) {
    outlined(brush, main, x + across, y + down, 9, 5)
    box(brush, light, x + across + 1, y + down + 1, 7, 1)
  }
}

/** A length of string from one place to another, with a peg at the far end. */
export function stringTo(brush: Brush, fromX: number, fromY: number, toX: number, toY: number) {
  line(brush, PLUM, fromX, fromY + 1, toX, toY + 1)
  line(brush, STRING, fromX, fromY, toX, toY)
  peg(brush, toX - 1, toY - 2)
}
