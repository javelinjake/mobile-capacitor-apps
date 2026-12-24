import type { Beach, Scoop, Tide } from '../src'
import { ACROSS, DOWN, startTide, WATER } from '../src'

/** Water rules for a box with no sea, nothing leaving at the edges and nothing soaking in. */
export const CLOSED = { ...WATER, shore: 0, edge: 1, dry: 0 }

/** A level beach with walls all round it, so nothing should be able to leave. */
export function flatBox(): Tide {
  const tide = startTide({ ...plainBeach({ slope: 0 }), waves: [] }, [])
  tide.ground.fill(0)
  tide.water.fill(0)
  return tide
}

export function pour(tide: Tide, { x, y, amount }: { x: number, y: number, amount: number }) {
  tide.water[y * ACROSS + x]! += amount
}

export function totalWater(tide: Tide): number {
  return tide.water.reduce((sum, depth) => sum + depth, 0)
}

export function plainBeach(change: Partial<Beach> = {}): Beach {
  return { id: 'plain', name: 'Plain', tip: '', slope: 0.035, castle: { x: 195, y: 470, r: 44 }, waves: [1.4, 1.9, 2.4], best: 1, ...change }
}

export const pile = (x1: number, y1: number, x2: number, y2: number): Scoop => ({ dig: false, x1, y1, x2, y2 })
export const dig = (x1: number, y1: number, x2: number, y2: number): Scoop => ({ dig: true, x1, y1, x2, y2 })

/** The same layout in a mirror. */
export const flip = (scoop: Scoop): Scoop => ({ ...scoop, x1: 390 - scoop.x1, x2: 390 - scoop.x2 })

/** The biggest difference between a list of squares and its mirror image. */
export function lean(squares: Float64Array): number {
  let most = 0
  for (let row = 0; row < DOWN; row++) {
    for (let column = 0; column < ACROSS; column++)
      most = Math.max(most, Math.abs(squares[row * ACROSS + column]! - squares[row * ACROSS + ACROSS - 1 - column]!))
  }
  return most
}
