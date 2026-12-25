import type { Brush } from '../paint'
import type { Ground } from './ground'
import type { Side } from './shapes'
import { box, scatter } from '../paint'
import { grass, gravel, hillTurf, longGrass, sand, soil } from './ground'
import { ballast } from './roads'

/** Where one kind of ground runs into another, so nothing meets in a ruled line. */

/** The ones that spill. Stone, slabs and planks do not: let one of these spill over them. */
const SPILLS = {
  grass: { ground: grass, rim: '#5FA952', reach: 4 },
  longGrass: { ground: longGrass, rim: '#4F9A4A', reach: 5 },
  hillTurf: { ground: hillTurf, rim: '#549A4B', reach: 5 },
  sand: { ground: sand, rim: '#E2C684', reach: 6 },
  soil: { ground: soil, rim: '#5F3B23', reach: 4 },
  gravel: { ground: gravel, rim: '#A89880', reach: 5 },
  ballast: { ground: ballast, rim: '#5A5368', reach: 5 },
} satisfies Record<string, { ground: Ground, rim: string, reach: number }>

export type Spill = keyof typeof SPILLS

/** How far the ground has got at a place along the edge: slow swells with a ragged lip. */
function reachAt(along: number, reach: number, salt: number): number {
  const swell = (Math.sin(along / 9 + salt) + Math.sin(along / 23 + salt * 2) + 2) / 4
  return 1 + Math.floor(swell * (reach - 1)) + (scatter(Math.floor(along / 2), salt, 141) < 0.35 ? 1 : 0)
}

/**
 * Ground spilling over its neighbour. The edge is the line from x, y, `long` pixels along (or down, for `left` and `right`), and
 * the ground spills up to 6 pixels past it, towards `side`. Paint both grounds first.
 */
export function softEdge(brush: Brush, of: Spill, side: Side, x: number, y: number, long: number) {
  const { ground, rim, reach } = SPILLS[of]
  const isAcross = side === 'above' || side === 'below'
  const start = isAcross ? x : y
  for (const isRim of [true, false]) {
    brush.save()
    brush.beginPath()
    for (let along = start; along < start + long; along++) {
      const far = reachAt(along, reach, side.length) + (isRim ? 1 : 0)
      if (side === 'below')
        brush.rect(along, y, 1, far)
      else if (side === 'above')
        brush.rect(along, y - far, 1, far)
      else if (side === 'right')
        brush.rect(x, along, far, 1)
      else
        brush.rect(x - far, along, far, 1)
    }
    brush.clip()
    const [left, top] = [side === 'left' ? x - reach - 2 : x, side === 'above' ? y - reach - 2 : y]
    const [width, height] = isAcross ? [long, reach + 3] : [reach + 3, long]
    if (isRim)
      box(brush, rim, left, top, width, height)
    else
      ground(brush, left, top, width, height)
    brush.restore()
  }
}

/** A patch of one ground lying on another, about this size, with a ragged edge: worn grass, blown sand, a heap of gravel. */
export function patch(brush: Brush, of: Spill, x: number, y: number, width: number, height: number) {
  const { ground, rim } = SPILLS[of]
  for (const isRim of [true, false]) {
    brush.save()
    brush.beginPath()
    for (let row = 0; row < height; row++) {
      const lean = (row + 0.5 - height / 2) / (height / 2)
      const half = width / 2 * Math.sqrt(1 - lean * lean)
      const wobble = (side: number) => Math.round(scatter(Math.floor((y + row) / 2), side + x, 143) * Math.min(5, width / 8))
      const left = Math.round(x + width / 2 - half) + wobble(1)
      const right = Math.round(x + width / 2 + half) - wobble(2)
      if (right > left)
        brush.rect(left, y + row + (isRim ? 1 : 0), right - left, 1)
    }
    brush.clip()
    if (isRim)
      box(brush, rim, x, y, width, height + 1)
    else
      ground(brush, x, y, width, height)
    brush.restore()
  }
}

/** A bank between two levels: a lit lip along the top, then `height` pixels of steep grass and its shade. Leave a gap for `steps`. */
export function bank(brush: Brush, x: number, y: number, width: number, height: number) {
  box(brush, '#5FA952', x, y, width, height)
  box(brush, '#4F8F5A', x, y + Math.floor(height / 2), width, Math.ceil(height / 2))
  for (let across = x; across < x + width; across += 3) {
    const wide = Math.min(3, x + width - across)
    const roll = scatter(Math.floor(across / 3), 7, 147)
    box(brush, '#A5DE8C', across, y - 1 + Math.floor(roll * 2), wide, 2)
    box(brush, '#4F8F5A', across + 1, y + 3 + Math.floor(roll * 3), 1, 3)
    box(brush, '#3F7A4C', across, y + height - 1 - Math.floor(roll * 3), wide, 1 + Math.floor(roll * 3))
    if (roll > 0.7)
      box(brush, '#79C267', across + 1, y + Math.floor(height / 2), 1, 2)
  }
  box(brush, 'rgba(32, 18, 58, 0.24)', x, y + height, width, 3)
}
