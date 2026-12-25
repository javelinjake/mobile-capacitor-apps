import type { Brush } from '../paint'
import { water } from '../kit/water'
import { box, picture, scatter } from '../paint'
import { shoreAt, STREET_PICTURE } from './layout'

/** The sea off the high street: a beach at the garden end, and the bottom of the sea wall by the harbour. */

/** Where the sea starts being painted. */
export const SEA_TOP = 340

/** How far up the sand the water has come. */
const lap = (x: number, frame: number) => Math.round(1.8 + 1.4 * Math.sin((x + frame * 10) / 22) + 0.9 * Math.sin((x - frame * 6) / 9))

/** Two frames, to lie over the bottom of the picture. */
export function paintStreetSea(frame: number) {
  const { left, width, height } = STREET_PICTURE
  return picture(width, height - SEA_TOP, (brush) => {
    brush.translate(left, -SEA_TOP)
    brush.save()
    brush.beginPath()
    for (let x = -left; x < width - left; x += 4)
      brush.rect(x, shoreAt(x) + lap(x, frame), 4, height)
    brush.clip()
    water(brush, -left, SEA_TOP, width, height - SEA_TOP, frame)
    brush.restore()
    for (let x = -left; x < width - left; x += 4)
      foam(brush, x, shoreAt(x) + lap(x, frame), frame)
  })
}

function foam(brush: Brush, x: number, y: number, frame: number) {
  box(brush, '#FFFFFF', x, y, 4, 2)
  box(brush, '#A9E0EC', x, y + 2, 4, 1)
  if (scatter(x / 4, frame, 157) < 0.4)
    box(brush, '#D8F3F8', x, y + 5, 4, 1)
}
