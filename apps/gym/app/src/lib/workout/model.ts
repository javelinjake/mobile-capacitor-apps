import type { InferOutput } from 'valibot'
import * as v from 'valibot'
import { EQUIPMENT } from './exercises'

const id = v.pipe(v.string(), v.minLength(1))
const timestamp = v.pipe(v.number(), v.integer(), v.minValue(0))
const reps = v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(999))
const grams = v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(10_000_000))
export const values = v.object({ reps, loadGrams: v.nullable(grams) })
const recordedSet = v.object({
  id,
  planned: v.nullable(values),
  actual: values,
  loggedAt: timestamp,
})
export const occurrence = v.object({
  id,
  exercise: v.object({ id, name: id, equipment: v.picklist(EQUIPMENT) }),
  sets: v.array(recordedSet),
  pendingSetId: v.nullable(id),
  targetSets: v.optional(v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(99)), 3),
  target: v.optional(v.nullable(values), null),
  skipped: v.optional(v.pipe(v.number(), v.integer(), v.minValue(0)), 0),
  done: v.optional(v.boolean(), false),
})
export const document = v.object({
  version: v.literal(1),
  revision: v.pipe(v.number(), v.integer(), v.minValue(1)),
  id,
  source: v.picklist(['quick-log', 'saved-workout']),
  startedAt: timestamp,
  moves: v.pipe(v.array(occurrence), v.minLength(1)),
  activeId: v.optional(v.nullable(id), null),
  endedAt: v.optional(v.nullable(timestamp), null),
  note: v.optional(v.string(), ''),
  rest: v.optional(v.nullable(v.object({ moveId: id, startedAt: timestamp, deadline: timestamp, alerted: v.boolean() })), null),
})

export type SetValues = InferOutput<typeof values>
export type RecordedSet = InferOutput<typeof recordedSet>
export type ExerciseOccurrence = InferOutput<typeof occurrence>
export type Workout = InferOutput<typeof document>

/** Undefined is a new installation. An unreadable or newer record is never treated as empty. */
export function readWorkout(raw: unknown): Workout | null {
  if (raw === undefined)
    return null
  const result = v.safeParse(document, raw)
  if (!result.success)
    throw new Error('This workout could not be read. Your saved data has been kept intact.')
  const workout = result.output
  const ids = new Set<string>([workout.id])
  for (const move of workout.moves) {
    const keys = [move.id, ...move.sets.map(set => set.id), ...(move.pendingSetId ? [move.pendingSetId] : [])]
    if ((move.target !== null && !validTarget(move.target, move))
      || move.sets.some(set => !validValues(set.actual, move) || (set.planned !== null && !validTarget(set.planned, move)))) {
      throw new Error('This workout contains data that could not be read. It has been kept intact.')
    }
    for (const key of keys) {
      if (ids.has(key))
        throw new Error('This workout contains duplicate identifiers. It has been kept intact.')
      ids.add(key)
    }
  }
  if (workout.activeId && !workout.moves.some(move => move.id === workout.activeId))
    throw new Error('Invalid active exercise.')
  if (workout.moves.filter(move => move.pendingSetId).length > 1 || workout.moves.some(move => move.pendingSetId && (move.done || move.id !== activeMove(workout).id)) || (workout.endedAt !== null && (workout.rest || workout.moves.some(move => move.pendingSetId))) || (workout.rest && (!workout.moves.some(move => move.id === workout.rest?.moveId) || workout.rest.deadline < workout.rest.startedAt)))
    throw new Error('Invalid workout state.')
  return workout
}

export function validValues(actual: SetValues, move: Pick<ExerciseOccurrence, 'exercise'>) {
  return v.safeParse(values, actual).success && (move.exercise.equipment === 'bodyweight' ? actual.loadGrams === null : actual.loadGrams !== null)
}

export function validTarget(target: SetValues, move: Pick<ExerciseOccurrence, 'exercise'>) {
  return v.safeParse(values, target).success && (move.exercise.equipment !== 'bodyweight' || target.loadGrams === null)
}

export function activeMove(workout: Workout) {
  return workout.moves.find(move => move.id === workout.activeId) ?? workout.moves[workout.moves.length - 1]!
}

export function setCount(workout: Workout) {
  return workout.moves.reduce((sum, move) => sum + move.sets.length, 0)
}
