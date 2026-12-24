import type { InferOutput } from 'valibot'
import type { ExerciseRef } from './measures'
import * as v from 'valibot'
import { EQUIPMENT, isLoaded, isTimed, MEASURES, takesAddedWeight } from './measures'

const id = v.pipe(v.string(), v.minLength(1))
const timestamp = v.pipe(v.number(), v.integer(), v.minValue(0))
const reps = v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(999))
const grams = v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(10_000_000))
/** Twelve hours: a long ride fits, a mistyped day does not. */
export const MAX_SECONDS = 43_200
const seconds = v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(MAX_SECONDS))

/** An exercise as a record keeps it. The measurement is stored with it, so an old set always reads the way it was logged. */
export const exerciseRef = v.object({ id, name: id, equipment: v.picklist(EQUIPMENT), measure: v.picklist(MEASURES), hands: v.picklist([1, 2]) })

/** One set: a count or a length of time, never both, and a weight when there is one. `validValues` ties it to a measurement. */
export const values = v.object({ reps: v.nullable(reps), loadGrams: v.nullable(grams), seconds: v.optional(seconds) })
export const EFFORTS = ['easy', 'right', 'hard'] as const
export type Effort = typeof EFFORTS[number]
/** Why a suggested weight, count or time was not used. Asked after the set is saved, answered in one tap or not at all. */
export const CHANGE_REASONS = ['hard', 'easy', 'kit', 'off-day'] as const
export type ChangeReason = typeof CHANGE_REASONS[number]
export const reasonLabel: Record<ChangeReason, string> = { 'hard': 'Too hard', 'easy': 'Too easy', 'kit': 'Kit not free', 'off-day': 'Off day' }
const recordedSet = v.object({
  id,
  planned: v.nullable(values),
  actual: values,
  loggedAt: timestamp,
  /** How it felt. Optional: never asked for before a set can be logged. */
  effort: v.optional(v.nullable(v.picklist(EFFORTS)), null),
  /** What the weights engine put in the form when this set was logged, so accepted and changed suggestions can be counted. */
  suggested: v.optional(v.nullable(values), null),
  reason: v.optional(v.nullable(v.picklist(CHANGE_REASONS)), null),
})
/** A warm-up that was ticked off. Kept apart from `sets`, so totals, records and the weights engine never see it. */
const warmupSet = v.object({ reps, loadGrams: grams, loggedAt: timestamp })
/** One end of a target range, in the exercise's own unit: reps, or seconds when it is timed. */
export const rangeEnd = v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(MAX_SECONDS))
export const MAX_REPS_TARGET = 100

/** A programme or finder slot's range and the engine's suggestion for its first set, with the reason shown. */
export const prescription = v.object({
  slotId: v.nullable(id),
  min: rangeEnd,
  max: rangeEnd,
  reason: v.pipe(v.string(), v.maxLength(200)),
  suggested: v.nullable(values),
})
export const occurrence = v.object({
  id,
  exercise: exerciseRef,
  sets: v.array(recordedSet),
  pendingSetId: v.nullable(id),
  targetSets: v.optional(v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(99)), 3),
  target: v.optional(v.nullable(values), null),
  skipped: v.optional(v.pipe(v.number(), v.integer(), v.minValue(0)), 0),
  done: v.optional(v.boolean(), false),
  /** The last thing that happened to this move was a skipped set, so the screen says so instead of "Set 0 logged". */
  lastSkipped: v.optional(v.boolean(), false),
  prescription: v.optional(v.nullable(prescription), null),
  /** Neighbouring moves that share a name are a superset (`groups.ts`). It only means something inside this workout. */
  group: v.optional(v.nullable(id), null),
  warmups: v.optional(v.pipe(v.array(warmupSet), v.maxLength(20)), []),
})
/**
 * The clock for one open timed set. It is a start time, never a counter, so it is right after a lock, a relaunch or
 * an hour in the background. `startedAt` may be a few seconds ahead: the lead-in, to put the phone down.
 */
const setTimer = v.object({ setId: id, startedAt: timestamp, stoppedAt: v.nullable(timestamp), targetSeconds: v.nullable(seconds), alerted: v.boolean() })
export const document = v.object({
  version: v.literal(1),
  revision: v.pipe(v.number(), v.integer(), v.minValue(1)),
  id,
  source: v.picklist(['quick-log', 'saved-workout', 'programme', 'finder']),
  /** The programme day this session was started for. Only finishing that session can advance the programme. */
  scheduled: v.optional(v.nullable(v.object({ programmeId: id, dayId: id, cycle: v.pipe(v.number(), v.integer(), v.minValue(0)) })), null),
  startedAt: timestamp,
  moves: v.pipe(v.array(occurrence), v.minLength(1)),
  activeId: v.optional(v.nullable(id), null),
  endedAt: v.optional(v.nullable(timestamp), null),
  note: v.optional(v.string(), ''),
  rest: v.optional(v.nullable(v.object({ moveId: id, startedAt: timestamp, deadline: timestamp, alerted: v.boolean() })), null),
  timer: v.optional(v.nullable(setTimer), null),
})

export type SetValues = InferOutput<typeof values>
export type Prescription = InferOutput<typeof prescription>
export type RecordedSet = InferOutput<typeof recordedSet>
export type ExerciseOccurrence = InferOutput<typeof occurrence>
export type SetTimer = InferOutput<typeof setTimer>
export type Workout = InferOutput<typeof document>

/** The rules a workout's shape cannot express. Throws rather than repairs, so nothing is lost quietly. */
export function checkWorkout(workout: Workout) {
  const ids = new Set<string>([workout.id])
  for (const move of workout.moves) {
    const keys = [move.id, ...move.sets.map(set => set.id), ...(move.pendingSetId ? [move.pendingSetId] : [])]
    if ((move.target !== null && !validTarget(move.target, move.exercise))
      || (move.prescription && (!validRange(move.prescription, move.exercise) || (move.prescription.suggested && !validTarget(move.prescription.suggested, move.exercise))))
      || move.sets.some(set => !validValues(set.actual, move.exercise) || (set.planned !== null && !validTarget(set.planned, move.exercise)))) {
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
  if (!validState(workout))
    throw new Error('Invalid workout state.')
}

function validState(workout: Workout) {
  const pending = workout.moves.filter(move => move.pendingSetId)
  const { rest, timer } = workout
  return pending.length <= 1
    && pending.every(move => !move.done && move.id === activeMove(workout).id)
    && (workout.endedAt === null || (!rest && !timer && !pending.length))
    && (!rest || (workout.moves.some(move => move.id === rest.moveId) && rest.deadline >= rest.startedAt))
    && (!timer || (pending.some(move => move.pendingSetId === timer.setId && isTimed(move.exercise)) && (timer.stoppedAt === null || timer.stoppedAt >= timer.startedAt)))
}

type Measured = Pick<ExerciseRef, 'equipment' | 'measure'>

function rightAmount(actual: SetValues, exercise: Measured) {
  return isTimed(exercise) ? actual.reps === null && actual.seconds !== undefined : actual.reps !== null && actual.seconds === undefined
}

/** A recorded set must fit its exercise's measurement: an amount in the right unit, a weight when it is loaded. */
export function validValues(actual: SetValues, exercise: Measured) {
  const weight = isLoaded(exercise) ? actual.loadGrams !== null : actual.loadGrams === null || (takesAddedWeight(exercise) && actual.loadGrams > 0)
  return v.safeParse(values, actual).success && rightAmount(actual, exercise) && weight
}

/** A target may leave the weight open. */
export function validTarget(target: SetValues, exercise: Measured) {
  return target.loadGrams === null ? v.safeParse(values, target).success && rightAmount(target, exercise) : validValues(target, exercise)
}

export function validRange(range: { min: number, max: number }, exercise: Pick<ExerciseRef, 'measure'>) {
  return Number.isInteger(range.min) && Number.isInteger(range.max) && range.min >= 1 && range.min <= range.max && range.max <= (isTimed(exercise) ? MAX_SECONDS : MAX_REPS_TARGET)
}

export function activeMove(workout: Workout) {
  return workout.moves.find(move => move.id === workout.activeId) ?? workout.moves[workout.moves.length - 1]!
}

export function setCount(workout: Workout) {
  return workout.moves.reduce((sum, move) => sum + move.sets.length, 0)
}

export function reached(move: ExerciseOccurrence) {
  return move.sets.length + move.skipped >= move.targetSets
}

/** The position of the next set in the plan, counting skipped sets, so Today and the logger agree. */
export function nextSetNumber(move: ExerciseOccurrence) {
  return move.sets.length + move.skipped + 1
}
