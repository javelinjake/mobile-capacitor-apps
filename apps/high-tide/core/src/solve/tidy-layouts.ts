import type { BeachPlan, Scoop } from '../tide/types'

const wall = (x: number, y: number, length = 70): Scoop => ({ dig: false, x1: x - length / 2, y1: y, x2: x + length / 2, y2: y })

/**
 * What somebody tries before they have thought about it, from the build spec. The obvious wall should work once, on the
 * first beach, and after that throwing sand at it should not be enough.
 */
export function tidyLayouts({ castle, scoops = 10 }: BeachPlan): Record<string, Scoop[]> {
  const { x, y } = castle
  const front = y - 80
  return {
    'nothing': [],
    'one wall': [wall(x, front)],
    'three in a row': [wall(x - 66, front), wall(x, front), wall(x + 66, front)],
    'a horseshoe of five': [
      wall(x - 34, front),
      wall(x + 34, front),
      { dig: false, x1: x - 72, y1: front + 8, x2: x - 84, y2: front + 74 },
      { dig: false, x1: x + 72, y1: front + 8, x2: x + 84, y2: front + 74 },
      wall(x, front - 34),
    ].slice(0, scoops),
    'two rows of five': [-132, -66, 0, 66, 132].flatMap(dx => [wall(x + dx, front), wall(x + dx, front - 36)]).slice(0, scoops),
  }
}
