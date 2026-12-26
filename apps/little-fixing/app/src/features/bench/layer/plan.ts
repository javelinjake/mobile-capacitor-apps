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

/** Steps either side that count towards how thick it is here. It runs level while it is still hot. */
const RUNS_LEVEL = 5

/** How thick the line has come out around one column of the picture. */
export function thickAt(plan: LinePlan, { line }: Pick<LayerState, 'line'>, column: number): number {
  const step = stepAt(plan, column)
  const around = line.slice(Math.max(0, step - RUNS_LEVEL), step + RUNS_LEVEL + 1)
  return around.reduce((sum, thick) => sum + thick, 0) / Math.max(1, around.length)
}

export type Look = 'loose' | 'flat' | 'squashed'

/** What a line looks like at one place along it, all as shares of one that is just right. */
export interface Bead {
  look: Look
  tall: number
  wide: number
  /** How far it goes up and down, or from side to side, when it is lying in loops. */
  loops: number
}

const BAND = LAYER.bandEitherSide / LAYER.rightGap
/** In the band it is nearly level, whatever you did: this much of what you were out by is left to see. */
const LEFT_TO_SEE = 0.25
const TALLEST = 1 + BAND * LEFT_TO_SEE
const STRING = { tall: 0.32, wide: 0.45, loops: 0.85 }

/** The same plastic goes somewhere: the flatter it is, the wider. */
const spreadOf = (tall: number): number => Math.min(2.6, Math.max(tall, 0.17) ** -0.85)

/**
 * What a line this thick looks like. Good is flat and even. Too thin is squashed nearly to nothing and spreads out wide, and
 * too thick was dropped from a height, so it thins to a string and lies in loops. It goes from one to the next with no jump.
 */
export function beadOf(thick: number): Bead {
  const out = (thick - LAYER.rightGap) / LAYER.bandEitherSide
  if (out > 1) {
    const dropped = Math.min(1, (out - 1) * BAND)
    const between = (from: number, to: number) => from + (to - from) * (1 - (1 - dropped) ** 2)
    return { look: 'loose', tall: between(TALLEST, STRING.tall), wide: between(spreadOf(TALLEST), STRING.wide), loops: dropped * STRING.loops }
  }
  const left = out > 0 ? LEFT_TO_SEE : LEFT_TO_SEE + (1 - LEFT_TO_SEE) * out ** 4
  const tall = out < -1 ? thick / LAYER.rightGap : 1 + out * BAND * left
  return { look: out < -1 ? 'squashed' : 'flat', tall, wide: spreadOf(tall), loops: 0 }
}

const SETTLES = 280

/** Straight out of the nozzle it bulges, sinks a little too far, and settles. Times how tall it is; 1 once it has. */
export function squash(age: number): number {
  if (age >= SETTLES)
    return 1
  const through = age / SETTLES
  return 1 + 0.42 * (1 - through) * Math.cos(through * Math.PI * 1.7)
}
