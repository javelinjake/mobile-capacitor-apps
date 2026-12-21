import type { Equipment } from './exercises'
import type { TrainingSettings } from './library'
import { formatNumber } from '@ld/utils/number/format-number'
import { plateSums } from './plates'

const DUMBBELL_RACK = 30

/** Loads this person can actually set up, lightest first: bar plus balanced plates, or the dumbbell rack, per hand. */
export function feasibleLoads(equipment: Equipment, settings: TrainingSettings): number[] {
  if (equipment === 'bodyweight')
    return []
  if (equipment === 'dumbbells')
    return Array.from({ length: DUMBBELL_RACK }, (_, i) => (i + 1) * settings.dumbbellStep)
  return [...plateSums(settings).keys()].map(side => settings.bar + 2 * side).sort((a, b) => a - b)
}

/** The heaviest feasible load at or below `grams`; the lightest option when nothing is that light. */
export function roundDown(grams: number, equipment: Equipment, settings: TrainingSettings) {
  const loads = feasibleLoads(equipment, settings)
  return loads.filter(l => l <= grams).at(-1) ?? loads[0] ?? 0
}

export function stepUp(grams: number, equipment: Equipment, settings: TrainingSettings) {
  return feasibleLoads(equipment, settings).find(l => l > grams) ?? grams
}

export function stepDown(grams: number, equipment: Equipment, settings: TrainingSettings) {
  const loads = feasibleLoads(equipment, settings)
  return loads.filter(l => l < grams).at(-1) ?? loads[0] ?? grams
}

export function lightest(equipment: Equipment, settings: TrainingSettings) {
  return feasibleLoads(equipment, settings)[0] ?? null
}

export function kg(grams: number) {
  return `${formatNumber(grams / 1000, { decimals: 3, trim: true })} kg`
}
