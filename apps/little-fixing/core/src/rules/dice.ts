import type { Rng } from '@ld/utils/random/rng'
import type { Save } from './types'
import { createRng, hashSeed } from '@ld/utils/random/rng'

/**
 * The dice for one surprise on one day. The same village rolls the same numbers however often the app is opened, and
 * each surprise has its own label, so adding one never changes another.
 */
export function createDice(save: Pick<Save, 'seed' | 'day'>, label: string): Rng {
  return createRng(hashSeed(save.seed, save.day, label))
}
