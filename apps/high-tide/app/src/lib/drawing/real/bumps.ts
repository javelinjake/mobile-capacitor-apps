import { hashSeed } from '@ld/utils/random/rng'

const SIZE = 64

/** Smooth random bumps, 0 to 1, about one for every unit across. The same for the same seed. */
export interface Bumps { at: (x: number, y: number) => number }

const known = new Map<number, Bumps>()

export function createBumps(seed: number): Bumps {
  const before = known.get(seed)
  if (before)
    return before
  const values = Float32Array.from({ length: SIZE * SIZE }, (_, index) => (hashSeed(seed, index) & 0xFFFF) / 0xFFFF)
  const wrap = SIZE - 1
  const bumps: Bumps = {
    at(x, y) {
      const [left, top] = [Math.floor(x), Math.floor(y)]
      const [partX, partY] = [x - left, y - top]
      const [acrossPart, downPart] = [partX * partX * (3 - 2 * partX), partY * partY * (3 - 2 * partY)]
      const above = (top & wrap) * SIZE
      const below = ((top + 1) & wrap) * SIZE
      const right = (left + 1) & wrap
      const one = values[above + (left & wrap)]!
      const two = values[above + right]!
      const three = values[below + (left & wrap)]!
      const four = values[below + right]!
      const upper = one + (two - one) * acrossPart
      return upper + (three + (four - three) * acrossPart - upper) * downPart
    },
  }
  // A few castles' worth. They are quick to make again.
  if (known.size > 8)
    known.clear()
  known.set(seed, bumps)
  return bumps
}
