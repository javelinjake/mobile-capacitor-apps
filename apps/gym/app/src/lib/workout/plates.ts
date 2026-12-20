import type { TrainingSettings } from './library'

/** Every per-side plate total the available pairs can make, in whole grams, with the fewest plates for each. */
export function plateSums(settings: Pick<TrainingSettings, 'plates'>) {
  const available = settings.plates.filter(p => p.pairs > 0).sort((a, b) => b.grams - a.grams)
  const sums = new Map<number, number[]>([[0, []]])
  for (const plate of available) {
    for (let pair = 0; pair < plate.pairs; pair++) {
      for (const [sum, stack] of [...sums]) {
        const next = sum + plate.grams
        if (!sums.has(next) || sums.get(next)!.length > stack.length + 1)
          sums.set(next, [...stack, plate.grams])
      }
    }
  }
  return sums
}

/** Bounded subset sums, using whole grams. Prefer fewer plates; ties choose the lighter load. */
export function platePlan(load: number, settings: TrainingSettings) {
  const sums = plateSums(settings)
  const target = (load - settings.bar) / 2
  const best = [...sums.keys()].reduce((a, b) => Math.abs(b - target) < Math.abs(a - target) || (Math.abs(b - target) === Math.abs(a - target) && b < a) ? b : a, 0)
  const total = settings.bar + 2 * best
  return { exact: total === load, total, plates: sums.get(best)! }
}
