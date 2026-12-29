import type { StaticBox } from '../environment'
import { rampBox } from '../environment'

/** A run down off something high, that curves level at the bottom, and up again at the end if it is a jump. */
export interface SlideSpec {
  x: number
  /** Where the slope starts (z) and how high that is. */
  top: number
  height: number
  /** How steep it is, radians. */
  angle: number
  /** How gently it curves level: the radius, metres. */
  curve: number
  /** Half the width of the board. */
  half: number
  /** Where it levels off: this far above the ground (m). Only for a jump, which ends in the air anyway. */
  base?: number
  /** Curves up at the end to this angle, with this radius. */
  lip?: { angle: number, curve: number }
}

export interface Slide {
  spec: SlideSpec
  boxes: StaticBox[]
  /** Where the board is level. */
  footZ: number
  /** The end of the board: the foot itself, or the lip of a jump. */
  lipZ: number
  lipY: number
}

const BOARD = 0.6

function arc(z0: number, radius: number, from: number, to: number, base: number): Array<readonly [number, number]> {
  const steps = Math.max(3, Math.ceil(radius * Math.abs(to - from) / BOARD))
  return Array.from({ length: steps }, (_, index) => {
    const angle = from + (to - from) * (index + 1) / steps
    return [z0 + radius * (Math.sin(angle) - Math.sin(from)), base + radius * (1 - Math.cos(angle))] as const
  })
}

export function slide(id: string, spec: SlideSpec): Slide {
  const { x, top, height, angle, curve, half, lip, base = 0 } = spec
  const bend = base + curve * (1 - Math.cos(angle))
  const bendZ = top + (height - bend) / Math.tan(angle)
  const down = arc(bendZ, curve, -angle, 0, base)
  const footZ = down.at(-1)![0]
  const up = lip ? arc(footZ, lip.curve, 0, lip.angle, base) : []
  const profile: Array<readonly [number, number]> = [[top, height], [bendZ, bend], ...down, ...up]
  const surface = 'plank' as const
  const leg = (share: number, index: number): StaticBox => {
    // Low enough that its uphill edge stays under the board.
    const y = (height + (bend - height) * share - 0.1 - 0.3 * Math.tan(angle)) / 2
    return { id: `${id}-leg-${index}`, centre: [x, y, top + (bendZ - top) * share], half: [half * 0.9, y, 0.3], surface, solid: 'prop', skin: 'planks' }
  }
  const rail = (side: number): StaticBox => rampBox(`${id}-rail-${side > 0 ? 'l' : 'r'}`, top, bendZ, height, bend, x + side * (half + 0.06), [0.06, 0.12], surface, 0.16, 'wall', 'toy')
  const [lipZ, lipY] = profile.at(-1)!
  const under = lip ? (lipY - 0.1 - 0.6 * Math.tan(lip.angle)) / 2 : 0
  const boxes: StaticBox[] = [
    { id: `${id}-top`, centre: [x, height - 0.05, top - 1.2], half: [half, 0.05, 1.2], surface, skin: 'plywood' },
    { id: `${id}-back`, centre: [x, height + 0.2, top - 2.45], half: [half, 0.2, 0.05], surface, solid: 'wall', skin: 'toy' },
    ...profile.slice(1).map((to, index) => rampBox(`${id}-board-${index}`, profile[index]![0], to[0], profile[index]![1], to[1], x, [half, 0.05], surface, 0, undefined, 'plywood')),
    rail(1),
    rail(-1),
    ...[0, 0.35, 0.7].map(leg),
    // Something under the lip and the level part, so they do not float.
    ...(base > 0.4 ? [{ id: `${id}-middle`, centre: [x, (base - 0.12) / 2, footZ], half: [half * 0.9, (base - 0.12) / 2, 0.3], surface, solid: 'prop', skin: 'planks' } satisfies StaticBox] : []),
    ...(lip ? [{ id: `${id}-under`, centre: [x, under, lipZ - 0.35], half: [half * 0.9, under, 0.25], surface, solid: 'prop', skin: 'planks' } satisfies StaticBox] : []),
  ]
  return { spec, boxes, footZ, lipZ, lipY }
}

/** A board sloping down to the ground, to land on after a jump. Its near edge is a wall to anyone who falls short. */
export function landing(id: string, x: number, from: number, height: number, length: number, half: number): StaticBox[] {
  const surface = 'plank' as const
  const leg = (share: number, index: number): StaticBox => {
    const y = (height * (1 - share) - 0.1 - 0.3 * height / length) / 2
    return { id: `${id}-leg-${index}`, centre: [x, y, from + 0.3 + length * share], half: [half * 0.9, y, 0.3], surface, solid: 'prop', skin: 'planks' }
  }
  return [rampBox(`${id}-board`, from, from + length, height, 0, x, [half, 0.05], surface, 0, undefined, 'plywood'), ...[0, 0.35, 0.65].map(leg)]
}

/** Standing on a slide `down` metres past its top edge, `side` metres left of the middle. */
export function onSlide({ spec }: Slide, down = 0.8, side = 0): { ground: readonly [number, number, number], yaw: number, pitch: number } {
  return { ground: [spec.x + side, spec.height - down * Math.tan(spec.angle), spec.top + down], yaw: 0, pitch: spec.angle }
}
