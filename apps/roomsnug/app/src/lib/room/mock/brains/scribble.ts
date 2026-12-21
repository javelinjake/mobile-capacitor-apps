import type { DrawingLimits, Point, Stroke } from '@ld/roomsnug-core'
import type { Rng } from '@ld/utils/random/rng'
import { makeStroke } from '@ld/roomsnug-core'

const SCRIBBLE = { strokes: [2, 4], steps: [6, 14], stride: 140 } as const

/** A few random wiggly lines: what a pretend player draws. */
export function scribble(rng: Rng, limits: DrawingLimits): Stroke[] {
  const { grid, pens, widths } = limits
  const { strokes, steps, stride } = SCRIBBLE
  return Array.from({ length: rng.int(strokes[0], strokes[1]) }, () => {
    let x = rng.int(stride, grid.width - stride)
    let y = rng.int(stride, grid.height - stride)
    const points: Point[] = [[x, y]]
    for (let step = rng.int(steps[0], steps[1]); step > 0; step--) {
      x += rng.int(-stride, stride)
      y += rng.int(-stride, stride)
      points.push([x, y])
    }
    return makeStroke(points, rng.int(0, pens - 1), rng.int(0, widths - 1), limits)
  })
}
