import type { Shape, Stuff } from './carve'
import type { Mark } from './rounds'
import { INK } from '@/world/art/icons/ink'
import { PLUM } from '@/world/art/paint'
import { carve, DEEP, STUFF } from './carve'
import { cross, roundTone } from './rounds'

/** Things with a gap in them. The jaws go inside and open until they touch both sides. */

interface Hole {
  /** What it is a hole in. */
  in: 'plate' | 'round'
  stuff: Stuff
  cut: 'round' | 'square' | 'slot'
  /** Changes the round one: teeth. */
  mark?: Mark
  /** A pattern on the flat one, in pixels: grain, or stars. */
  fleck?: (x: number, y: number) => string | undefined
}

export const grained: Hole['fleck'] = (x, y) => (y % 13 === 6 && x % 29 < 20) || (y % 17 === 3 && x % 23 > 8) ? STUFF.wood[2] : undefined

/** A map of the sky has a few on it. */
export const starry: Hole['fleck'] = (x, y) => (x * 7 + y * 13) % 61 === 5 && (x + y * 3) % 5 < 2 ? INK.W : undefined

const LEAST_ROUND_IT = 9
const MOST_ROUND_IT = 24
const MOST_ROUND_A_SLOT = 34

export function hole({ in: outside, stuff, cut, mark, fleck }: Hole): Shape {
  const isRound = outside === 'round'
  return (span, tall) => {
    const most = tall - 2
    const wanted = cut === 'slot' ? (isRound ? MOST_ROUND_A_SLOT : 20) : Math.min(MOST_ROUND_IT, span * 0.4)
    const around = Math.round(Math.max(LEAST_ROUND_IT, Math.min(wanted, (most - span) / 2)))
    // The first column of the hole is `around`, and its last is where the other jaw touches.
    const width = span + 1 + 2 * around
    const height = cut === 'slot' && !isRound ? most : Math.min(most, width)
    return carve(width, height, (x, y) => {
      const [fromLeft, fromMiddle] = [x - around, Math.abs(y + 0.5 - height / 2)]
      const rim = rimOf(cut, fromLeft, fromMiddle, span, isRound ? height * 2 : height)
      if (isRound) {
        const [across, down] = [(x + 0.5) / width * 2 - 1, (y + 0.5) / height * 2 - 1]
        const marked = mark?.(across, down, Math.hypot(across, down))
        const tone = marked === undefined ? roundTone(stuff, across, down) : marked
        return tone && rim ? rim : tone
      }
      if (rim !== undefined)
        return rim
      if (x < 2 || y < 2)
        return stuff[0]
      if (x >= width - 2 || y >= height - 3)
        return stuff[3]
      return fleck?.(x, y) ?? stuff[1]
    }, around + 1)
  }
}

/** Dark inside the hole, plum where the jaws touch, and undefined outside it. */
function rimOf(cut: Hole['cut'], fromLeft: number, fromMiddle: number, span: number, height: number): string | undefined {
  const radius = (span + 1) / 2
  const across = Math.abs(fromLeft + 0.5 - radius)
  const reach = cut === 'round' ? Math.hypot(across, fromMiddle) : cut === 'square' ? Math.max(across, fromMiddle) : Math.max(across, fromMiddle - height * 0.38 + radius)
  if (reach > radius)
    return undefined
  return reach > radius - 1 ? PLUM : DEEP
}

/** Two frames hanging in a hive, with room between them for one bee and its opinions. */
export const frames: Shape = (span, tall) => {
  const thick = 13
  const width = span + 1 + 2 * thick
  const height = Math.round(tall * 0.96)
  return carve(width, height, (x, y) => {
    if (y < 7)
      return y < 2 ? STUFF.wood[0] : y > 5 ? STUFF.wood[3] : STUFF.wood[1]
    const [fromLeft, fromRight] = [x, width - 1 - x]
    const into = Math.min(fromLeft, fromRight)
    if (into >= thick)
      return null
    if (into < 3)
      return STUFF.wood[1]
    const isCell = (y + (into % 6 < 3 ? 0 : 3)) % 6 < 4 && into % 3 !== 2
    return isCell ? INK.Y! : INK.y!
  }, thick + 1)
}

/** A hook, upside down over what it hangs on. */
export const hook: Shape = (span, tall) => {
  const thick = 9
  const width = span + 1 + 2 * thick
  const radius = width / 2
  const height = Math.min(tall - 2, Math.round(width * 1.35))
  const [lit, face, shade, edge] = STUFF.steel
  return carve(width, height, (x, y) => {
    const across = x + 0.5 - radius
    const out = y < radius ? Math.hypot(across, y + 0.5 - radius) : Math.abs(across)
    if (out > radius || out < radius - thick)
      return null
    // The near side is shorter, or it would never go on.
    if (across > 0 && y > height * 0.82)
      return null
    if (out > radius - 3)
      return across < 0 || y < radius * 0.5 ? lit : edge
    return out < radius - thick + 2 ? shade : face
  }, thick + 1)
}

/** Two screws sticking out of the front of a drawer. */
export const screws: Shape = (span, tall) => {
  const size = 17
  const around = size + 6
  const width = span + 1 + 2 * around
  const height = Math.round(tall * 0.7)
  return carve(width, height, (x, y) => {
    const fromScrew = Math.min(x, width - 1 - x) - (around - size)
    const [across, down] = [(fromScrew + 0.5) / size * 2 - 1, (y + 0.5 - height / 2) / size * 2]
    const isLeft = x < width / 2
    const out = Math.hypot(across, down)
    if (out < 1)
      return cross(across, down, out) ?? roundTone(STUFF.steel, isLeft ? across : -across, down)
    if (out < 1.16)
      return PLUM
    if (y < 3)
      return STUFF.wood[0]
    return y > height - 5 ? STUFF.wood[3] : y % 13 === 6 && x % 37 < 28 ? STUFF.wood[2] : STUFF.wood[1]
  }, around + 1)
}
