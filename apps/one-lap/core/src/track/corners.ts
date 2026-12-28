import type { Loop } from '../types'
import { bendAt } from './loop'

export interface Corner {
  /** 1 for the first after the line. */
  number: number
  way: 'left' | 'right'
  /** The point in the middle of it, where its number goes on a map. */
  at: number
  /** The stretch of lap it is timed over. The stretches meet, so their times add up to the lap. */
  from: number
  to: number
}

/** A bend with a bigger radius than this can be taken flat out. */
const FLAT_OUT = 220
/** Two bends the same way with less than this between them are one corner. */
const APART = 10
/** Less than about 30 degrees round is a kink, not a corner. */
const LEAST_TURN = 0.5
const GAP = 6

/** A track's corners, in order. */
export function cornersOf({ points }: Loop): Corner[] {
  const n = points.length
  const bends = points.map((_, i) => {
    let sum = 0
    for (let k = -3; k <= 3; k++)
      sum += bendAt(points, (i + k + n) % n)
    return sum / 7
  })
  const found: Array<{ first: number, last: number, turn: number }> = []
  bends.forEach((bend, i) => {
    if (Math.abs(bend) < 1 / FLAT_OUT)
      return
    const last = found.at(-1)
    if (last && i - last.last <= APART && Math.sign(last.turn) === Math.sign(bend)) {
      last.last = i
      last.turn += bend * GAP
    }
    else {
      found.push({ first: i, last: i, turn: bend * GAP })
    }
  })
  const corners = found.filter(({ turn }) => Math.abs(turn) >= LEAST_TURN)
  const edges = corners.map((corner, i) => (i === 0 ? 0 : Math.round((corners[i - 1]!.last + corner.first) / 2)))
  return corners.map(({ first, last, turn }, i) => ({
    number: i + 1,
    way: turn > 0 ? 'right' : 'left',
    at: Math.round((first + last) / 2),
    from: edges[i]!,
    to: edges[i + 1] ?? n,
  }))
}

/** How many steps a lap spent in each corner, from when it first reached each point. */
export function cornerSteps(corners: readonly Corner[], reached: Int32Array, steps: number): number[] {
  return corners.map(({ from, to }) => {
    const out = to >= reached.length - 1 ? steps : reached[to]!
    return out - Math.max(0, reached[from]!)
  })
}
