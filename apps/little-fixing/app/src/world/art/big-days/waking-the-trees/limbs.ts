import type { Brush } from '../../paint'
import { SNOW } from '../../kit/months'
import { box, PLUM, scatter } from '../../paint'

/** A tree with nothing on it, grown a branch at a time: always the same tree for the same numbers. */

export interface Shape {
  /** From the ground, or the tub, up to where it first divides. */
  trunk: number
  thick: number
  /** How long the first branches are, how many times each divides, and how far apart they lean, in turns of a radian. */
  reach: number
  forks: number
  spread: number
  /** Which of all the trees it could be. */
  salt: number
}

interface Dot { x: number, y: number, thick: number, isFlat: boolean }

export interface Grown {
  dots: Dot[]
  /** Where every last twig ends. */
  tips: { x: number, y: number }[]
}

/** Grows it up from the middle of its foot. */
export function grow(footX: number, footY: number, { trunk, thick, reach, forks, spread, salt }: Shape): Grown {
  const grown: Grown = { dots: [], tips: [] }
  const roll = (branch: number, what: number) => scatter(branch, what, salt)

  function limb(x: number, y: number, angle: number, long: number, from: number, to: number, left: number, branch: number) {
    const bend = (roll(branch, 1) - 0.5) * 0.9
    const steps = Math.ceil(long * 1.2)
    let [atX, atY] = [x, y]
    for (let step = 0; step < steps; step++) {
      const turn = angle + bend * step / steps
      atX += Math.sin(turn) * long / steps
      atY -= Math.cos(turn) * long / steps
      grown.dots.push({ x: atX, y: atY, thick: from + (to - from) * step / steps, isFlat: Math.abs(Math.sin(turn)) > 0.62 })
    }
    if (left === 0) {
      grown.tips.push({ x: Math.round(atX), y: Math.round(atY) })
      return
    }
    const ways = left === forks || roll(branch, 2) > 0.72 ? 3 : 2
    for (let way = 0; way < ways; way++) {
      const lean = (way / (ways - 1) - 0.5) * 2 * spread * (0.8 + roll(branch * 3 + way, 3) * 0.4)
      const on = left === forks ? reach : long * 0.72
      // They go out, and then they go up: a branch that is nearly level lifts its end.
      limb(atX, atY, (angle + bend) * 0.72 + lean, on * (0.85 + roll(branch * 3 + way, 4) * 0.3), Math.max(1, to), Math.max(1, to * 0.55), left - 1, branch * 3 + way + 1)
    }
  }

  for (let up = 0; up < trunk; up++) {
    // Wider where it meets the ground, and a little out of true.
    const flare = Math.max(0, 4 - up) * 1.1
    grown.dots.push({ x: footX + Math.sin(up / 9 + salt) * 0.8, y: footY - up, thick: thick - up / trunk * thick * 0.22 + flare, isFlat: false })
  }
  limb(footX, footY - trunk + 2, 0, thick * 0.35, thick * 0.78, thick * 0.6, forks, 1)
  return grown
}

const BARK = { face: '#8A5A3E', light: '#B07A52', dark: '#5F3A2B' }

/** The whole of it, with the plum line round it and the light on its left. `snow` lies along whatever is level enough to hold it. */
export function paintLimbs(brush: Brush, { dots }: Grown, snow: boolean) {
  for (const { x, y, thick } of dots) {
    const wide = Math.max(1, Math.round(thick))
    box(brush, PLUM, Math.round(x - wide / 2) - 1, Math.round(y - Math.min(wide, 3) / 2) - 1, wide + 2, Math.min(wide, 3) + 2)
  }
  for (const { x, y, thick } of dots) {
    const wide = Math.max(1, Math.round(thick))
    const [left, top] = [Math.round(x - wide / 2), Math.round(y - Math.min(wide, 3) / 2)]
    box(brush, BARK.face, left, top, wide, Math.min(wide, 3))
    if (wide > 2)
      box(brush, BARK.light, left, top, wide > 8 ? 2 : 1, Math.min(wide, 3))
    if (wide > 4)
      box(brush, BARK.dark, left + wide - Math.floor(wide / 4), top, Math.floor(wide / 4), Math.min(wide, 3))
  }
  if (!snow)
    return
  for (const { x, y, thick, isFlat } of dots) {
    if (!isFlat)
      continue
    const top = Math.round(y - Math.min(thick, 3) / 2)
    box(brush, SNOW.face, Math.round(x) - 1, top - 2, 2, 2)
    box(brush, SNOW.top, Math.round(x) - 1, top - 2, 2, 1)
  }
}
