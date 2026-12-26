import type { LayerState } from '@ld/little-fixing-core'
import { bedAt, LAYER, LAYER_STEPS } from '@ld/little-fixing-core'

/** Where everything goes in the picture of a first layer, in art pixels: the bed from the side, and from above under it. */
export interface LinePlan {
  width: number
  height: number
  /** Where the line begins, and how long it is. */
  left: number
  length: number
  /** The top of the bed at its very lowest, and the underneath of it. */
  zero: number
  under: number
  /** Art pixels to one of the rules' units of height. */
  scale: number
  /** The strip that is the bed from above. */
  above: { top: number, height: number }
}

const SIDE = 12
/** Room under the bed, between it and the strip. */
const SLAB = 9
const GAP = 7
/** Over the nozzle, for the part it hangs from. */
const HEAD = 16
/** The nozzle seldom goes higher than this while a line is going at all well. */
const ORDINARY_HIGHEST = 88
const MOST_SCALE = 0.95

export function planLine(width: number, height: number): LinePlan {
  const strip = Math.round(Math.min(46, Math.max(19, height * 0.2)))
  const zeroAt = (margin: number) => height - margin - strip - GAP - SLAB
  const scale = Math.min(MOST_SCALE, (zeroAt(6) - HEAD) / ORDINARY_HIGHEST)
  // In the middle, when there is more room than it needs.
  const spare = Math.max(0, zeroAt(6) - HEAD - 34 - ORDINARY_HIGHEST * scale)
  const margin = 6 + Math.round(spare / 2)
  const zero = zeroAt(margin)
  return {
    width,
    height,
    left: SIDE,
    length: width - 2 * SIDE,
    zero,
    under: zero + SLAB,
    scale,
    above: { top: height - margin - strip, height: strip },
  }
}

/** The step of the line that a column of the picture shows. */
export const stepAt = ({ length }: LinePlan, column: number): number => Math.min(LAYER_STEPS - 1, Math.floor(column / length * LAYER_STEPS))

/** How far down the picture the top of the bed is, in one column. */
export function bedTop({ zero, scale, length }: LinePlan, state: Pick<LayerState, 'bed'>, column: number): number {
  return Math.round(zero - bedAt(state, column / length) * scale)
}

export type Look = 'loose' | 'flat' | 'squashed'

/** What a line this thick looks like: hanging in loops, flat, or squashed nearly to nothing. */
export function lookOf(thick: number): Look {
  if (thick > LAYER.rightGap + LAYER.bandEitherSide)
    return 'loose'
  return thick < LAYER.rightGap - LAYER.bandEitherSide ? 'squashed' : 'flat'
}

/** How wide the line spreads, seen from above, against one that is just right. The same plastic goes somewhere. */
export const spreadOf = (thick: number): number => Math.min(2.6, Math.max(0.45, (LAYER.rightGap / Math.max(thick, 4)) ** 0.85))

const SETTLES = 280

/** Straight out of the nozzle it bulges, sinks a little too far, and settles. Times how tall it is; 1 once it has. */
export function squash(age: number): number {
  if (age >= SETTLES)
    return 1
  const through = age / SETTLES
  return 1 + 0.42 * (1 - through) * Math.cos(through * Math.PI * 1.7)
}
