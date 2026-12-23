import type { Equipment, ExerciseRef } from './measures'
import { findExercise } from './exercises'
import { EQUIPMENT, guessPattern } from './measures'

/**
 * Brings a stored library or backup of any earlier version up to the current shape. It only adds what the older
 * version could not say, and renames; it never drops, reorders or "fixes" a record. Whatever it does not recognise is
 * passed through untouched for the schema to refuse, so an unreadable file is reported and never half-read.
 *
 * - 1: a bare workout, from before there was a library.
 * - 2: a library with no programmes or profile.
 * - 3: programmes and profile. Measurement was implied: bodyweight was reps, everything else weight and reps.
 * - 4: each exercise carries its measurement and how many hands hold the weight; a range is `min` and `max` in the
 *   exercise's own unit, no longer `repMin` and `repMax`.
 */
export const LIBRARY_VERSION = 4

type Raw = Record<string, unknown>

function isRecord(value: unknown): value is Raw {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function each(value: unknown, change: (item: Raw) => Raw) {
  return Array.isArray(value) ? value.map(item => isRecord(item) ? change(item) : item as unknown) : value
}

/** A key that older versions may lack stays missing, so the schema's own default (or refusal) still applies. */
function change(raw: Raw, key: string, next: (value: unknown) => unknown): Raw {
  return key in raw ? { ...raw, [key]: next(raw[key]) } : raw
}

const when = (next: (value: Raw) => Raw) => (value: unknown) => isRecord(value) ? next(value) : value

function legacyRef(equipment: Equipment): Pick<ExerciseRef, 'measure' | 'hands'> {
  return { measure: equipment === 'bodyweight' ? 'reps' : 'load-reps', hands: equipment === 'dumbbells' ? 2 : 1 }
}

function known(exercise: Raw): Equipment | null {
  return EQUIPMENT.find(e => e === exercise.equipment) ?? null
}

/** A logged exercise keeps the meaning it was logged with: "per hand" for every dumbbell move, counted twice. */
const loggedExercise = when((exercise) => {
  const equipment = known(exercise)
  return equipment ? { ...exercise, ...legacyRef(equipment) } : exercise
})

/** A planned one is future work, so it takes the catalogue's word on how it is held (a goblet squat is one dumbbell). */
const plannedExercise = when((exercise) => {
  const equipment = known(exercise)
  if (!equipment)
    return exercise
  const { measure, hands } = legacyRef(equipment)
  return { ...exercise, measure, hands: findExercise(String(exercise.id))?.hands ?? hands }
})

const range = when(({ repMin, repMax, ...rest }) => ({ ...rest, min: repMin, max: repMax }))

const workout = when(raw => change(raw, 'moves', moves => each(moves, move => change(change(move, 'exercise', loggedExercise), 'prescription', range))))

function customExercise(raw: Raw): Raw {
  return { ...(plannedExercise(raw) as Raw), pattern: guessPattern(String(raw.name)) }
}

export function migrateLibrary(raw: unknown): unknown {
  if (!isRecord(raw) || (raw.version !== 2 && raw.version !== 3))
    return raw
  let next: Raw = { ...raw, version: LIBRARY_VERSION }
  next = change(next, 'active', workout)
  next = change(next, 'history', history => each(history, w => workout(w) as Raw))
  next = change(next, 'custom', custom => each(custom, customExercise))
  next = change(next, 'saved', saved => each(saved, t => change(t, 'moves', moves => each(moves, m => change(m, 'exercise', plannedExercise)))))
  return change(next, 'programmes', programmes => each(programmes, p => change(p, 'days', days => each(days, d => change(d, 'slots', slots => each(slots, s => range(change(s, 'exercise', plannedExercise)) as Raw))))))
}

/** A version 1 record is a workout on its own. */
export function migrateWorkout(raw: unknown): unknown {
  return workout(raw)
}
