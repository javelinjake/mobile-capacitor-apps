import type { Shape } from './carve'
import { INK } from '../icons/ink'
import { carve, GLINT } from './carve'

/** Three things from the lighthouse: a slat that has seen too much of the lamp, a drawing somebody put a mug on, and a pump flap gone stiff. */

/** A shutter slat on its side, bowed in the middle and brown along it. */
export const slat: Shape = (span, tall) => {
  const width = span - 1
  const height = Math.min(tall - 2, 34)
  return carve(width, height, (x, y) => {
    const bow = Math.round(Math.sin(x / width * Math.PI) * 12)
    const down = y - (12 - bow)
    if (down < 0 || down > height - 14)
      return null
    if (x < 7 || x > width - 8)
      return INK.y!
    const isCooked = (x - width / 2) ** 2 / (width * 0.32) ** 2 + (down - 8) ** 2 / 60 < 1
    return down < 3 ? INK.I! : isCooked ? INK.i! : down > height - 18 ? INK.s! : INK.S!
  })
}

/** The code wheel, drawn on a card, with a ring on it from a mug of tea. */
export const drawnWheel: Shape = (span, tall) => {
  const width = span - 1
  const height = Math.min(tall - 2, 74)
  const [middle, down] = [width / 2, height / 2]
  return carve(width, height, (x, y) => {
    const far = Math.hypot(x - middle, y - down)
    const tea = Math.hypot(x - middle * 1.2, y - down * 1.12)
    const reach = Math.min(middle, down) - 5
    if (Math.abs(tea - reach * 0.46) < 1.7)
      return INK.i!
    if ([1, 0.74, 0.48].some(share => Math.abs(far - reach * share) < 0.9))
      return INK.B!
    const turn = (Math.atan2(y - down, x - middle) / Math.PI + 1) * 8
    if (far > reach * 0.48 && far < reach && Math.abs(turn - Math.round(turn)) < 0.07)
      return INK.s!
    return x < 2 || y < 2 ? GLINT : x > width - 3 || y > height - 3 ? INK.w! : INK.W!
  })
}

/** The round flap out of a pump, with a split in it. */
export const pumpFlap: Shape = (span, tall) => {
  const width = span - 1
  const height = Math.min(tall - 2, 70)
  return carve(width, height, (x, y) => {
    const across = (x - width / 2) / (width / 2)
    const down = (y - height / 2) / (height / 2)
    const far = Math.hypot(across, down)
    if (far > 1)
      return y < 9 && Math.abs(across) < 0.62 ? INK.c! : null
    if (Math.abs(across - 0.3 - Math.sin(y / 5) * 0.03) < 0.02 && down > 0.1)
      return INK.K!
    return far > 0.88 ? INK.d! : far > 0.5 && far < 0.56 ? INK.v! : across + down < -0.7 ? INK.v! : INK.D!
  })
}
