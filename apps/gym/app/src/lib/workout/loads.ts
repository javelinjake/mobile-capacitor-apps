import type { TrainingSettings } from './library'
import type { Equipment } from './measures'
import { plateSums } from './plates'
import { kgNumber } from './set-values'

/** Weights hung from a belt for pull-ups and dips go up in small plates. */
export const ADDED_STEP = 2500

/** How far each evenly spaced rack or stack goes, as a number of steps. */
const STEPS = { dumbbells: 30, machine: 100, cable: 60, kettlebell: 15, bodyweight: 40 } as const

function stepOf(equipment: keyof typeof STEPS, settings: TrainingSettings) {
  return { dumbbells: settings.dumbbellStep, machine: settings.machineStep, cable: settings.cableStep, kettlebell: settings.kettlebellStep, bodyweight: ADDED_STEP }[equipment]
}

/**
 * Loads this person can actually set up, lightest first: bar plus balanced plates, or even steps along a rack or a
 * weight stack. Per hand where two are held. For bodyweight it is the added weight.
 */
export function feasibleLoads(equipment: Equipment, settings: TrainingSettings): number[] {
  if (equipment === 'cardio')
    return []
  if (equipment === 'barbell')
    return [...plateSums(settings).keys()].map(side => settings.bar + 2 * side).sort((a, b) => a - b)
  const step = stepOf(equipment, settings)
  return Array.from({ length: STEPS[equipment] }, (_, i) => (i + 1) * step)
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
  return `${kgNumber(grams)} kg`
}
