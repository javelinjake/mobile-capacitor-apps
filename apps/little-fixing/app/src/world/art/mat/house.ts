import type { Shape } from './carve'
import { INK } from '../icons/ink'
import { carve, DEEP, GLINT } from './carve'

/** Two things from your own house that are too long for callipers, so they lie on the mat with a tape along them. */

/** A cat flap with nothing to hang by: a panel with a window in it, and the place where the hinge was. */
export const flap: Shape = (span, tall) => {
  const width = span - 1
  const height = Math.min(tall - 2, 56)
  const pane = { left: Math.round(width * 0.24), right: Math.round(width * 0.76), top: Math.round(height * 0.34), bottom: Math.round(height * 0.8) }
  return carve(width, height, (x, y) => {
    if (y < 5 && x % Math.round(width / 5) > width / 9)
      return null
    if (x > pane.left && x < pane.right && y > pane.top && y < pane.bottom) {
      const isEdge = x < pane.left + 3 || x > pane.right - 3 || y < pane.top + 3 || y > pane.bottom - 3
      return isEdge ? INK.t! : (x + y) % 26 < 4 ? GLINT : INK.S!
    }
    return y < 9 ? INK.M! : y > height - 6 ? INK.t! : INK.T!
  })
}

/** Half a lampshade, on its side: straight where it was cut, and wider at the bottom, which is on the right. */
export const halfShade: Shape = (span, tall) => {
  const width = span - 1
  const height = Math.min(tall - 2, 58)
  return carve(width, height, (x, y) => {
    const deep = height * (0.52 + 0.48 * x / width)
    if (y > deep)
      return null
    if (y < 2)
      return DEEP
    if (x > width - 9 || x < 4)
      return INK.y!
    return y > deep - 6 ? INK.J! : x % 19 === 11 ? INK.a! : INK.A!
  })
}
