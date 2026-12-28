import type { Shape, Stuff } from './carve'
import { INK } from '../icons/ink'
import { carve, DEEP, GLINT, STUFF } from './carve'

/** Things seen end on. Places on them are given from the middle: 0 there, 1 at the edge, more than 0 to the right and down. */

/** Changes one place: a colour, or null for nothing there. Undefined leaves it as it was. */
export type Mark = (across: number, down: number, out: number) => string | null | undefined

/** Light from the top left on something round. */
export function roundTone([lit, face, shade, edge]: Stuff, across: number, down: number): string | null {
  const out = Math.hypot(across, down)
  if (out > 1)
    return null
  const towardsLight = -(across * 0.45 + down * 0.9)
  if (out > 0.86 && towardsLight < 0.2)
    return edge
  if (down > -0.66 && down < -0.54 && across > -0.5 && across < -0.12)
    return GLINT
  if (towardsLight > 0.32)
    return lit
  return towardsLight < -0.5 ? shade : face
}

/** A round bar, end on. Its height is a number of times its width. */
export function round(stuff: Stuff, mark?: Mark, ratio = 1): Shape {
  return (span, tall) => {
    const width = span - 1
    const height = Math.min(tall - 2, Math.round(width * ratio))
    return carve(width, height, (x, y) => {
      const across = (x + 0.5) / width * 2 - 1
      const down = (y + 0.5) / height * 2 - 1
      const marked = mark?.(across, down, Math.hypot(across, down))
      return marked === undefined ? roundTone(stuff, across, down) : marked
    })
  }
}

/** Goes right through. */
export const hollow = (upTo: number, rim: string): Mark => (_across, _down, out) => out < upTo ? DEEP : out < upTo + 0.1 ? rim : undefined

/** The end of a piece of wood. */
export const rings: Mark = (_across, _down, out) => (out > 0.26 && out < 0.36) || (out > 0.58 && out < 0.66) ? STUFF.wood[2] : undefined

export const cross: Mark = (across, down) => {
  const [one, other] = [Math.abs(across), Math.abs(down)]
  return Math.min(one, other) < 0.12 && Math.max(one, other) < 0.55 ? DEEP : undefined
}

/** A rope, end on: three strands, and all of them twisted. */
export const strands: Mark = (across, down, out) => {
  const turn = Math.atan2(down, across) / Math.PI * 1.5 + out * 0.9
  return out < 0.96 && Math.abs(turn % 1) < 0.12 ? STUFF.wood[2] : undefined
}

/** A slot cut across the end of it, seen as a line up and down. */
export const slotted: Mark = (across, _down, out) => Math.abs(across) < 0.2 && out < 0.97 ? DEEP : undefined

/** Where something has snapped off. */
export const snapped: Mark = (across, down) => {
  const isLong = down > 0.04 && down < 0.14 && across > -0.4 && across < 0.44
  const isShort = down > 0.18 && down < 0.26 && across > -0.2 && across < 0.4
  return isLong || isShort ? INK.m : undefined
}

/** Three wires inside it. */
export const wires: Mark = (across, down, out) => {
  const middles = [[0, -0.36, INK.Z], [-0.34, 0.24, INK.U], [0.34, 0.24, INK.L]] as const
  const wire = middles.find(([x, y]) => Math.hypot(across - x, down - y) < 0.25)
  return wire ? wire[2] : out < 0.72 ? INK.w : undefined
}

/** Dark stripes from the middle outwards, like the end of a marrow. */
export const stripes: Mark = (across, down, out) => {
  const turn = Math.atan2(down, across) / Math.PI * 6
  return out > 0.2 && out < 0.98 && Math.abs(turn % 1) < 0.28 ? STUFF.leaf[3] : undefined
}

/** Finger grips round the edge. */
export const gripped: Mark = (across, down, out) => {
  const edge = 1 - 0.1 * Math.abs(Math.sin(Math.atan2(down, across) * 5))
  if (out > edge)
    return null
  return out > 0.4 && out < 0.48 ? INK.n : undefined
}

/** Teeth round the edge, an even number of them, so there is one at each side for the jaws. */
export function toothed(teeth: number, bore = 0.26): Mark {
  return (across, down, out) => {
    const turn = Math.atan2(down, across) / (Math.PI * 2) * teeth + 0.25
    const isGap = turn - Math.floor(turn) > 0.5
    if (out > 1 || (isGap && out > 0.86))
      return null
    if (out < bore)
      return DEEP
    return out > bore + 0.12 && out < bore + 0.2 ? INK.y : undefined
  }
}

/** A tyre, a hub, and five holes to save on plastic. */
export function tyred(tyre: Stuff): Mark {
  return (across, down, out) => {
    if (out > 0.7)
      return out < 0.76 ? DEEP : roundTone(tyre, across, down)
    if (out < 0.13)
      return DEEP
    const isHole = Array.from({ length: 5 }, (_hole, index) => index / 5 * Math.PI * 2 - Math.PI / 2)
      .some(angle => Math.hypot(across - Math.cos(angle) * 0.44, down - Math.sin(angle) * 0.44) < 0.13)
    return isHole ? DEEP : undefined
  }
}

/** A shaft with one side filed flat: on top while you measure all of it, and to the left while you measure across the flat. */
export function flatted(stuff: Stuff, flat: 'top' | 'side'): Shape {
  const LEFT = 0.75
  return (span) => {
    const width = span - 1
    const whole = flat === 'top' ? width : Math.round(width / LEFT)
    const cut = Math.round(whole * (1 - LEFT))
    const isTop = flat === 'top'
    return carve(width, isTop ? whole - cut : whole, (x, y) => {
      const [fromLeft, fromTop] = isTop ? [x, y + cut] : [x + cut, y]
      if (isTop ? y < 3 : x < 3)
        return Math.hypot(fromLeft / whole * 2 - 1, fromTop / whole * 2 - 1) > 0.98 ? null : stuff[0]
      return roundTone(stuff, (fromLeft + 0.5) / whole * 2 - 1, (fromTop + 0.5) / whole * 2 - 1)
    })
  }
}
