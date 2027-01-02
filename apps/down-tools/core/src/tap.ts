import type { Balance } from './config'
import type { DigResult } from './settle'
import type { DigState } from './state'
import { createRng, hashSeed } from '@ld/utils/random/rng'
import { hurryRules, hurrySpeed, lumpChance, tapPower } from './power'
import { dig } from './settle'

export interface TapResult extends DigResult {
  /** A big lump came out. */
  lump: boolean
}

/** One tap: a swing of your own, a shove of the hurry bar for everybody, and now and then a big lump. */
export function tap(before: DigState, balance: Balance): TapResult {
  const hurry = Math.min(balance.hurry.full, before.hurry + hurryRules(before, balance).perTap)
  const ready = { ...before, hurry, taps: before.taps + 1 }
  const lump = createRng(hashSeed(before.seed, 'lump', before.taps)).next() < lumpChance(before, balance)
  const result = dig(ready, balance, tapPower(ready, balance) * hurrySpeed(ready, balance) * (lump ? balance.lump.times : 1))
  return { ...result, lump }
}
