import type { Shape, Stuff } from './carve'
import { INK } from '@/world/art/icons/ink'
import { PLUM } from '@/world/art/paint'
import { carve, DEEP, GLINT, STUFF } from './carve'
import { roundTone, stripes } from './rounds'

/** Things too long for callipers, lying on their sides with a tape measure along them. */

/** Light from above. */
function layer([lit, face, shade, edge]: Stuff, y: number, height: number): string {
  if (y < 3)
    return lit
  return y >= height - 2 ? edge : y >= height - 6 ? shade : face
}

/** The L off the sign, lying on its back. The F has to match it. */
export const letter: Shape = (span, tall) => {
  const width = span - 1
  const thick = Math.round(width * 0.17)
  const height = Math.min(tall - 2, Math.round(width * 0.56))
  return carve(width, height, (x, y) => {
    if (y < thick)
      return layer(STUFF.ivory, y, thick)
    return x < thick ? x < 3 ? STUFF.ivory[0] : y >= height - 2 ? STUFF.ivory[3] : STUFF.ivory[1] : null
  })
}

/** A clock hand: a boss at one end and a point at the other. */
export const hand: Shape = (span, tall) => {
  const width = span - 1
  const boss = Math.min(24, tall - 4)
  return carve(width, boss, (x, y) => {
    const [across, down] = [(x + 0.5) / boss * 2 - 1, (y + 0.5) / boss * 2 - 1]
    const out = Math.hypot(across, down)
    if (out < 0.34)
      return DEEP
    if (out < 1)
      return roundTone(STUFF.rubber, across, down)
    const along = x / width
    // It swells, then comes to a point.
    const half = along < 0.72 ? 0.2 + along * 0.36 : (1 - along) * 1.66
    if (x < boss / 2 || Math.abs(down) > Math.max(half, 1.1 / boss))
      return null
    return down < 0 ? STUFF.rubber[0] : STUFF.rubber[2]
  })
}

/** She is forty kilos. */
export const marrow: Shape = (span, tall) => {
  const width = span - 1
  const height = Math.min(tall - 2, Math.round(width * 0.42))
  const stalk = Math.round(width * 0.05)
  return carve(width, height, (x, y) => {
    const down = (y + 0.5) / height * 2 - 1
    if (x < stalk)
      return Math.abs(down) < 0.16 ? STUFF.leaf[3] : null
    const across = (x + 0.5 - stalk) / (width - stalk) * 2 - 1
    if (Math.abs(across) ** 2.6 + Math.abs(down) ** 2.2 > 1)
      return null
    const wave = down + Math.sin(across * 9) * 0.05
    if (down < -0.56 && down > -0.66 && Math.abs(across + 0.3) < 0.14)
      return GLINT
    if ([-0.42, 0.02, 0.46].some(stripe => Math.abs(wave - stripe) < 0.09))
      return STUFF.leaf[3]
    return down < -0.4 ? STUFF.leaf[0] : down > 0.55 ? STUFF.leaf[2] : STUFF.leaf[1]
  })
}

export const marrowEnd = { stuff: STUFF.leaf, mark: stripes }

/** The shelf in the penny falls, with some of the pennies. */
export const shelf: Shape = (span, tall) => {
  const width = span - 1
  const plank = 13
  const height = Math.min(tall - 2, 34)
  const penny = 15
  return carve(width, height, (x, y) => {
    const which = Math.floor(x / (penny + 3))
    const fromTop = [9, 13, 7, 11][which % 4]!
    const [across, down] = [((x % (penny + 3)) + 0.5) / penny * 2 - 1, (y + 0.5 - fromTop) / penny * 2 - 1]
    const isWhole = (which + 1) * (penny + 3) <= width
    if (isWhole && which % 5 !== 3 && Math.hypot(across, down) < 1)
      return roundTone(STUFF.brass, across, down)
    return y < plank ? layer(STUFF.steel, y, plank) : null
  })
}

/** What is left of the bumper round a dodgem. */
export const bumper: Shape = (span, tall) => {
  const width = span - 1
  const height = Math.min(tall - 2, Math.round(width * 0.42))
  const bend = height * 0.9
  return carve(width, height, (x, y) => {
    const over = x - (width - bend)
    if (over > 0 && y < bend && Math.hypot(over, bend - y) > bend)
      return null
    if (y >= height - 9)
      return y === height - 9 ? DEEP : STUFF.rubber[1]
    return y > height * 0.4 && y < height * 0.4 + 4 ? INK.W! : layer(STUFF.red, y, height - 9)
  })
}

/** An arm with a hole at each end: the crank off a very big door. */
export const arm: Shape = (span, tall) => {
  const width = span - 1
  const height = Math.min(tall - 2, 26)
  return carve(width, height, (x, y) => {
    const down = (y + 0.5) / height * 2 - 1
    const across = (Math.min(x, width - 1 - x) + 0.5) / height * 2 - 1
    const out = Math.hypot(across, down)
    if (out < 0.36)
      return DEEP
    if (out < 1)
      return roundTone(STUFF.steel, x < width / 2 ? across : -across, down)
    if (across < 0 || Math.abs(down) > 0.56)
      return null
    return down < -0.34 ? STUFF.steel[0] : down > 0.34 ? STUFF.steel[3] : STUFF.steel[1]
  })
}

/** A roller off the belt, with a pin at each end. */
export const roller: Shape = (span, tall) => {
  const width = span - 1
  const height = Math.min(tall - 2, 38)
  return carve(width, height, (x, y) => {
    const fromEnd = Math.min(x, width - 1 - x)
    if (fromEnd < 5)
      return Math.abs(y - height / 2) < 5 ? STUFF.steel[fromEnd < 1 ? 0 : 1] : null
    if (fromEnd < 9)
      return layer(STUFF.steel, y, height)
    const isWorn = (x + Math.floor(y / 5) * 7) % 31 < 9 && y % 5 === 2 && y > 8
    return isWorn ? STUFF.blue[2] : layer(STUFF.blue, y, height)
  })
}

/** A plank, with the grain along it and a knot in it. */
export const plank: Shape = (span, tall) => {
  const width = span - 1
  const height = Math.min(tall - 2, 40)
  const [knotAcross, knotDown] = [Math.round(width * 0.62), Math.round(height * 0.46)]
  return carve(width, height, (x, y) => {
    const fromKnot = Math.hypot((x - knotAcross) / 1.6, y - knotDown)
    if (fromKnot < 5)
      return STUFF.wood[fromKnot < 2 ? 3 : 2]
    const wave = y + Math.round(Math.sin(x / 26) * 1.5)
    const isGrain = (wave % 9 === 5 && x % 83 < 60) || (wave % 13 === 8 && x % 57 > 20)
    return isGrain && y > 3 && y < height - 6 ? STUFF.wood[2] : layer(STUFF.wood, y, height)
  })
}

/** A runner off a sledge, turned up at the front, with two bolts standing in it. */
export const runner: Shape = (span, tall) => {
  const width = span - 1
  const height = Math.min(tall - 2, 46)
  const thick = 11
  const bolts = [0.42, 0.84].map(along => Math.round(width * along))
  return carve(width, height, (x, y) => {
    if (x < height) {
      const out = Math.hypot(height - x - 0.5, y + 0.5)
      return out > height || out < height - thick ? null : STUFF.red[out > height - 3 ? 3 : out < height - thick + 3 ? 0 : 1]
    }
    if (y >= height - thick)
      return layer(STUFF.red, y - height + thick, thick)
    return y > height * 0.4 && bolts.some(bolt => Math.abs(x - bolt) < 4) ? STUFF.steel[x % 2 === 0 ? 1 : 2] : null
  })
}

/** A slot with a brass lip all round it, in something red or something wooden. */
export function slotIn(stuff: Stuff): Shape {
  return (span, tall) => {
    const around = 11
    const width = span + 1 + 2 * around
    const height = Math.min(tall - 2, 62)
    const [top, bottom] = [Math.round(height * 0.26), Math.round(height * 0.74)]
    return carve(width, height, (x, y) => {
      const fromEdge = Math.min(x - around, width - 1 - around - x, y - top, bottom - y)
      if (fromEdge > 0)
        return DEEP
      if (fromEdge === 0)
        return PLUM
      if (fromEdge > -4)
        return y < height / 2 ? STUFF.brass[0] : STUFF.brass[2]
      return x < 2 || y < 2 ? stuff[0] : stuff[1]
    }, around + 1)
  }
}

/** A slot in a red front door, with the weather coming through it. */
export const letterSlot = slotIn(STUFF.red)
