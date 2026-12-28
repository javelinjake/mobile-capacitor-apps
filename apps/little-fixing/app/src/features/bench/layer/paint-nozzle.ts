import type { Moment } from './paint-line'
import type { LinePlan } from './plan'
import type { Brush } from '@/world/art/paint'
import { BRASS, CARRIAGE, HOT, RAIL } from '@/world/art/mat/paints'
import { box, outlined, PLUM } from '@/world/art/paint'

/** The nozzle, the block that keeps it hot, and the rail they hang from. All of it goes up and down together. */

const RAIL_UP = 27
/** From the tip of the nozzle to the top of what carries it. */
export const LEAST_OVER_IT = RAIL_UP + 6
const HOT_BLOCK = { width: 17, height: 8 }
const FINS = 10

/** `y` is where the tip of the nozzle is. */
export function paintRail(brush: Brush, { width }: LinePlan, y: number) {
  const rail = y - RAIL_UP
  outlined(brush, RAIL.face, -2, rail, width + 4, 7)
  box(brush, RAIL.lit, 0, rail + 1, width, 1)
  for (let along = 6; along < width; along += 12)
    box(brush, RAIL.shade, along, rail + 4, 2, 1)
}

export function paintNozzle(brush: Brush, { above, left }: LinePlan, { x, y }: { x: number, y: number }, { isHeld, result }: Pick<Moment, 'isHeld' | 'result'>) {
  const rail = y - RAIL_UP
  // The fins, then the hot block, then the brass tip.
  outlined(brush, CARRIAGE.fins, x - 7, rail + 5, 15, FINS + 1)
  for (let down = 0; down < FINS - 2; down += 3)
    box(brush, RAIL.face, x - 5, rail + 8 + down, 11, 1)
  outlined(brush, HOT.face, x - 8, y - 4 - HOT_BLOCK.height, HOT_BLOCK.width, HOT_BLOCK.height)
  box(brush, HOT.lit, x - 7, y - 3 - HOT_BLOCK.height, HOT_BLOCK.width - 2, 1)
  box(brush, HOT.shade, x - 7, y - 6, HOT_BLOCK.width - 2, 1)
  box(brush, PLUM, x - 4, y - 4, 9, 2)
  box(brush, BRASS.face, x - 3, y - 4, 7, 2)
  box(brush, BRASS.lit, x - 3, y - 4, 2, 2)
  box(brush, PLUM, x - 3, y - 2, 7, 1)
  box(brush, BRASS.shade, x - 2, y - 2, 5, 1)
  box(brush, PLUM, x - 2, y - 1, 5, 1)
  box(brush, BRASS.shade, x - 1, y - 1, 3, 1)

  // What carries it along the rail, with an arrow on it: down while you hold, and up when you let go.
  outlined(brush, CARRIAGE.face, x - 10, rail - 5, 21, 13)
  box(brush, CARRIAGE.lit, x - 9, rail - 4, 19, 1)
  if (result === null)
    arrow(brush, x, rail + 1, isHeld)

  // From above it is only a ring round where the plastic comes out.
  const middle = Math.round(above.top + above.height / 2)
  if (result === null && x > left)
    outlined(brush, BRASS.face, x - 2, middle - 3, 6, 6)
}

function arrow(brush: Brush, x: number, y: number, isDown: boolean) {
  const colour = isDown ? HOT.face : RAIL.face
  for (let row = 0; row < 4; row++) {
    const half = isDown ? 3 - row : row
    box(brush, colour, x - half, y - 2 + row, half * 2 + 1, 1)
  }
}
