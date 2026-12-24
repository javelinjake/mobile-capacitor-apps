import type { TrainingSettings } from './library'
import type { ExerciseOccurrence, SetValues, Workout } from './model'
import { feasibleLoads, roundDown } from './loads'

/** Unreviewed, like the library programmes: the bar, then fewer reps as the weight climbs. */
const WARMUP = {
  /** Below this many times the bar, the working weight is its own warm-up. */
  worthIt: 1.5,
  steps: [{ share: 0, reps: 8 }, { share: 0.5, reps: 5 }, { share: 0.7, reps: 3 }, { share: 0.85, reps: 2 }],
} as const

export type Warmup = Pick<SetValues, 'reps' | 'loadGrams'> & { reps: number, loadGrams: number }

function isBarbellLift(move: ExerciseOccurrence) {
  return move.exercise.equipment === 'barbell' && move.exercise.measure === 'load-reps'
}

/** Warm-ups are offered once: before the first set of the session's first barbell lift. */
export function wantsWarmup(workout: Workout, move: ExerciseOccurrence) {
  return workout.moves.find(isBarbellLift)?.id === move.id && move.sets.length === 0 && move.skipped === 0
}

/** The way up to a working weight, using plates the person has: each step a real load, heavier than the last, and lighter than the work. */
export function warmupPlan(workGrams: number, settings: TrainingSettings): Warmup[] {
  if (workGrams < settings.bar * WARMUP.worthIt)
    return []
  const [bar = settings.bar] = feasibleLoads('barbell', settings)
  const loads = WARMUP.steps.map(s => ({ reps: s.reps, loadGrams: Math.max(bar, roundDown(workGrams * s.share, 'barbell', settings)) }))
  return loads.filter((step, i) => step.loadGrams < workGrams && !loads.slice(0, i).some(earlier => earlier.loadGrams >= step.loadGrams))
}

/** What to show: the ones done, then what is still ahead of them. Changing the working weight never loses a done one. */
export function warmupList(move: ExerciseOccurrence, workGrams: number | null, settings: TrainingSettings) {
  const heaviest = Math.max(-1, ...move.warmups.map(w => w.loadGrams))
  const ahead = workGrams === null ? [] : warmupPlan(workGrams, settings).filter(w => w.loadGrams > heaviest)
  return [...move.warmups.map(w => ({ reps: w.reps, loadGrams: w.loadGrams, done: true })), ...ahead.map(w => ({ ...w, done: false }))]
}
