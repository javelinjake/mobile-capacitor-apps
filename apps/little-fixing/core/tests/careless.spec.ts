import type { BenchResult } from '../src'
import { describe, expect, it } from 'vitest'
import { find, village } from '../src'
import { CARELESS } from '../src/simulate'
import { startJob } from '../src/simulate/bench'
import { everywhere, plenty, saveWith } from './save-with'

describe('a robot who leaves the bench to luck', () => {
  it('gets every result there is in time, the bad ones among them', () => {
    // 1. Set up: a repair for each of the three skills, in forty villages, and what can go wrong with each
    const seeds = Array.from({ length: 40 }, (_, seed) => seed + 1)
    const repairs: [id: string, goesWrong: BenchResult][] = [['claw-finger', 'snapped'], ['guards-whistle', 'sticks-out'], ['belt-roller', 'backwards']]
    const start = (seed: number, id: string) => ({ ...saveWith({ open: everywhere, spools: plenty, asked: [id], measured: [id], printers: [{ id: 'one', kind: 'large', job: null }] }), seed })

    // 2. Do one thing: have it print each of them in all of the villages
    const jobs = repairs.map(([id]) => seeds.map(seed => startJob(village, start(seed, id), CARELESS, { printer: 'one', id, plastic: find(village, id).plastic }).printers[0]!.job!))

    // 3. Check: some are neat, some are fine, and some have gone wrong in the one way they can
    for (const [index, [id, goesWrong]] of repairs.entries())
      expect(new Set(jobs[index]!.map(({ isNeat, mistake }) => mistake ?? (isNeat ? 'neat' : 'fine'))), id).toEqual(new Set(['neat', 'fine', goesWrong]))
  })
})
