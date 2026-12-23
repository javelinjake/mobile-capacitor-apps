import type { ExerciseRef } from './measures'
import type { RecordedSet, Workout } from './model'
import { ENGINE, epley, sessionsWith, setsOf } from './engine'
import { isLoaded, isTimed } from './measures'
import { amountOf, kgNumber, timeText } from './set-values'

/**
 * Personal records, worked out from the sets themselves and never stored, so correcting or deleting a set puts them
 * right by itself. The first time an exercise is done sets a mark, not a record.
 */
export const RECORDS = ['load', 'estimate', 'time', 'reps'] as const
export type RecordKind = typeof RECORDS[number]
type Subject = Pick<ExerciseRef, 'id' | 'equipment' | 'measure'>

/** What one set scores, in grams, seconds or reps. Null when that record does not apply to it. */
export function score(kind: RecordKind, { actual }: Pick<RecordedSet, 'actual'>, exercise: Subject): number | null {
  switch (kind) {
    case 'load':
      return actual.loadGrams || null
    case 'estimate':
      return exercise.measure === 'load-reps' && actual.loadGrams && actual.reps !== null && actual.reps <= ENGINE.estimateMaxReps ? epley(actual.loadGrams, actual.reps) : null
    case 'time':
      return isTimed(exercise) ? amountOf(actual) : null
    case 'reps':
      return exercise.measure === 'reps' ? actual.reps : null
  }
}

/** The records an exercise can have, the one that matters most first. */
export function recordKinds(exercise: Pick<ExerciseRef, 'measure'>): RecordKind[] {
  if (isLoaded(exercise))
    return isTimed(exercise) ? ['time', 'load'] : ['estimate', 'load']
  return isTimed(exercise) ? ['time'] : ['reps', 'load']
}

export function recordLabel(kind: RecordKind, exercise: Pick<ExerciseRef, 'measure'>) {
  if (kind === 'load')
    return exercise.measure === 'reps' ? 'Most added weight' : 'Heaviest weight'
  return { estimate: 'Estimated max', time: 'Longest time', reps: 'Most reps' }[kind]
}

/** An estimate is shown to the nearest 100 g: more would claim to know something it does not. */
export function scoreText(kind: RecordKind, value: number) {
  if (kind === 'time')
    return timeText(value)
  if (kind === 'reps')
    return `${value} ${value === 1 ? 'rep' : 'reps'}`
  return `${kgNumber(kind === 'estimate' ? Math.round(value / 100) * 100 : value)} kg`
}

export interface Best { kind: RecordKind, value: number, setId: string, workoutId: string, at: number }

/** The first set to reach the best score. A later equal set does not take the record from it. */
function bestOf(workouts: Workout[], kind: RecordKind, exercise: Subject): Best | null {
  let best: Best | null = null
  for (const workout of workouts) {
    for (const set of setsOf(workout, exercise)) {
      const value = score(kind, set, exercise)
      if (value !== null && (!best || value > best.value))
        best = { kind, value, setId: set.id, workoutId: workout.id, at: set.loggedAt }
    }
  }
  return best
}

/** Standing records for one exercise, over every finished session. */
export function personalBests(history: Workout[], exercise: Subject): Best[] {
  const oldestFirst = sessionsWith(history, exercise).reverse()
  return recordKinds(exercise).map(kind => bestOf(oldestFirst, kind, exercise)).filter(b => b !== null)
}

export interface NewRecord extends Best { previous: number }

/** The records this session broke on one exercise: better than every finished session before it. */
export function brokenRecords(history: Workout[], workout: Workout, exercise: Subject): NewRecord[] {
  const before = sessionsWith(history, exercise).filter(w => w.id !== workout.id && w.startedAt < workout.startedAt).reverse()
  if (!before.length)
    return []
  return recordKinds(exercise).flatMap((kind) => {
    const previous = bestOf(before, kind, exercise)
    const best = bestOf([workout], kind, exercise)
    return previous && best && best.value > previous.value ? [{ ...best, previous: previous.value }] : []
  })
}

/** Every record a session broke, exercise by exercise in the order they were done. */
export function sessionRecords(history: Workout[], workout: Workout) {
  const seen = new Map(workout.moves.filter(m => m.sets.length).map(m => [`${m.exercise.id}/${m.exercise.measure}`, m.exercise]))
  return [...seen.values()].map(exercise => ({ exercise, records: brokenRecords(history, workout, exercise) })).filter(r => r.records.length)
}
