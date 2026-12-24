import { createRng } from '@ld/utils/random/rng'
import { describe, expect, it } from 'vitest'
import { hitAt, spotOn } from '../src/board/board'
import { flickOf, pickAtRandom, PLAYERS, playMatch, playRun } from '../src/players'
import { newMatch } from '../src/run/match'
import { newRun } from '../src/run/run'
import { land } from '../src/throw/land'

/**
 * A quick look at the balance, always with the same made-up throws. `pnpm --filter @ld/treble-top-core simulate` is the
 * real check: run it before shipping any change to a mat or a target.
 */
describe('the balance', () => {
  it.each([
    ['beginner', 0.08, 0.14],
    ['regular', 0.23, 0.29],
    ['expert', 0.42, 0.5],
  ] as const)('a %s hits treble 20 between %f and %f of the time', (id, least, most) => {
    const rng = createRng(1)
    const throws = 5000
    let trebles = 0
    for (let i = 0; i < throws; i++) {
      const { kind, number } = hitAt(land(spotOn(20, 103), flickOf(PLAYERS[id], rng), rng.next))
      trebles += kind === 'treble' && number === 20 ? 1 : 0
    }
    expect(trebles / throws).toBeGreaterThan(least)
    expect(trebles / throws).toBeLessThan(most)
  })

  it('lets a beginner win match one in 85 to 95 runs of every 100', () => {
    const runs = 300
    let won = 0
    for (let seed = 0; seed < runs; seed++) {
      const run = newRun(seed)
      won += playMatch(PLAYERS.beginner, run, newMatch(run), createRng(seed)).over === 'won' ? 1 : 0
    }
    expect(won / runs).toBeGreaterThanOrEqual(0.85)
    expect(won / runs).toBeLessThanOrEqual(0.95)
  }, 60_000)

  it('lets a regular win some runs and lose most, picking mats at random', () => {
    const runs = Array.from({ length: 60 }, (_, seed) => playRun(PLAYERS.regular, pickAtRandom, seed))
    const won = runs.filter(matches => matches === 9).length / runs.length
    expect(won).toBeGreaterThan(0.1)
    expect(won).toBeLessThan(0.4)
  }, 60_000)
})
