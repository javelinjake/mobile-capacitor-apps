import type { Round } from '@ld/high-tide-core'
import type { Palette } from '../palette'

/** One boulder, for a radius of 1. Every other one is turned over, so a row of them does not look stamped out. */
const SHAPE = 'M-1 0.4Q-1.1 -0.5 -0.3 -0.95Q0.6 -1.1 1 -0.2Q1.1 0.5 0.4 0.75Q-0.6 1 -1 0.4Z'
const UNDER = 'M-1 0.5Q-1.1 -0.5 -0.3 -0.95Q0.6 -1.1 1 -0.2Q1.15 0.6 0.4 0.85Q-0.6 1.1 -1 0.5Z'
const SHINE = 'M-0.6 -0.2Q-0.3 -0.7 0.3 -0.6'

export function drawRocks(pen: CanvasRenderingContext2D, rocks: readonly Round[], colours: Palette) {
  rocks.forEach(({ x, y, r }, index) => {
    const isTurned = index % 2 === 1
    pen.save()
    pen.translate(x, y)
    pen.scale(isTurned ? -r : r, r)
    pen.save()
    pen.translate((isTurned ? -3 : 3) / r, 6 / r)
    pen.fillStyle = colours['rock-side']
    pen.fill(new Path2D(UNDER))
    pen.restore()
    pen.fillStyle = colours.rock
    pen.fill(new Path2D(SHAPE))
    pen.strokeStyle = colours['rock-light']
    pen.lineWidth = 0.16
    pen.lineCap = 'round'
    pen.stroke(new Path2D(SHINE))
    pen.restore()
  })
}
