import { hitAt, NUMBERS, PLAIN_BOARD, RED_NUMBERS } from '@ld/treble-top-core'
import { describe, expect, it } from 'vitest'
import { bedPaths, BOX, placed } from '@/components/art/board-paths'

/** Where a path starts, in the box the board is drawn in. */
const startOf = (path: string) => path.match(/^M([\d.]+) ([\d.]+)/)!.slice(1).map(Number) as [number, number]

describe('the board as it is drawn', () => {
  it('has every number, in its place and in its colour', () => {
    const beds = bedPaths(PLAIN_BOARD)
    expect(beds.map(({ number }) => number)).toEqual(NUMBERS)
    expect(new Set(beds.filter(({ isRed }) => isRed).map(({ number }) => number))).toEqual(RED_NUMBERS)
  })

  it('has its trebles where the darts score them', () => {
    // A bed is drawn from its outside corner on the left. A hair further round and in from there has to be inside it.
    const mmPerPx = 100 / (placed({ x: 100, y: 0 }).x - BOX.middle)
    for (const { number, treble } of bedPaths(PLAIN_BOARD)) {
      const [x, y] = startOf(treble).map(at => (at - BOX.middle) * mmPerPx) as [number, number]
      const round = Math.atan2(y, x) + 0.02
      const out = Math.hypot(x, y) - 0.5
      expect(hitAt({ x: Math.cos(round) * out, y: Math.sin(round) * out })).toMatchObject({ kind: 'treble', number })
    }
  })
})
