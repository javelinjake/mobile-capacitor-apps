import type { InferOutput } from 'valibot'
import type { SetValues, Workout } from './model'
import { isClockTime } from '@ld/utils/notifications/policy'
import { formatNumber } from '@ld/utils/number/format-number'
import * as v from 'valibot'
import { isLoaded, PATTERNS } from './measures'
import { LIBRARY_VERSION, migrateLibrary, migrateWorkout } from './migrate'
import { checkWorkout, document, exerciseRef, validTarget, values } from './model'
import { profile } from './profile'
import { programme, validProgramme, weekdays } from './programme'
import { timeText } from './set-values'

const name = v.pipe(v.string(), v.minLength(1), v.maxLength(120))
const positive = v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(100_000))
const step = (standard: number) => v.optional(v.pipe(v.number(), v.integer(), v.minValue(500), v.maxValue(20_000)), standard)
const customExercise = v.object({ ...exerciseRef.entries, name, aliases: v.array(v.string()), pattern: v.optional(v.nullable(v.picklist(PATTERNS)), null) })
const settings = v.object({
  bar: positive,
  plates: v.pipe(v.array(v.object({ grams: v.pipe(v.number(), v.integer(), v.minValue(250), v.maxValue(50000), v.check(n => n % 250 === 0)), pairs: v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(10)) })), v.maxLength(12)),
  restSeconds: v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(3600)),
  showBar: v.boolean(),
  restFeedback: v.boolean(),
  /** The jump between dumbbells on the rack, per hand. */
  dumbbellStep: step(2500),
  /** The jump between pins on a weight stack, and between kettlebells. */
  machineStep: step(5000),
  cableStep: step(2500),
  kettlebellStep: step(4000),
  /** Alerts for a finished rest or timed set while Gym is not on screen. Null until the person has been asked. */
  restNotify: v.optional(v.nullable(v.boolean()), null),
  reminders: v.optional(v.object({ on: v.boolean(), weekdays, time: v.pipe(v.string(), v.check(text => isClockTime(text))) }), { on: false, weekdays: [], time: '18:00' }),
  /** Hold the screen on while a workout is under way. */
  keepAwake: v.optional(v.boolean(), false),
})
const template = v.object({
  id: name,
  name,
  moves: v.pipe(v.array(v.object({ exercise: exerciseRef, targetSets: v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(99)), target: v.nullable(values), group: v.optional(v.nullable(name), null) })), v.minLength(1)),
})
const schema = v.object({
  // Older versions are brought up to this one by `migrateLibrary` before they are checked, and written back as it.
  version: v.literal(LIBRARY_VERSION),
  revision: v.pipe(v.number(), v.integer(), v.minValue(0)),
  active: v.nullable(document),
  history: v.array(document),
  saved: v.array(template),
  custom: v.array(customExercise),
  favourites: v.array(name),
  settings,
  programmes: v.optional(v.pipe(v.array(programme), v.maxLength(50)), []),
  activeProgrammeId: v.optional(v.nullable(name), null),
  profile: v.optional(v.nullable(profile), null),
})
export type Library = InferOutput<typeof schema>
export type TrainingSettings = Library['settings']
export type SavedWorkout = Library['saved'][number]
export const defaultSettings: TrainingSettings = {
  bar: 20_000,
  plates: [25, 20, 15, 10, 5, 2.5, 1.25].map(kg => ({ grams: kg * 1000, pairs: 2 })),
  restSeconds: 90,
  showBar: true,
  restFeedback: true,
  dumbbellStep: 2500,
  machineStep: 5000,
  cableStep: 2500,
  kettlebellStep: 4000,
  restNotify: null,
  reminders: { on: false, weekdays: [], time: '18:00' },
  keepAwake: false,
}
export function emptyLibrary(): Library {
  return { version: LIBRARY_VERSION, revision: 0, active: null, history: [], saved: [], custom: [], favourites: [], settings: defaultSettings, programmes: [], activeProgrammeId: null, profile: null }
}
/** Undefined is a new installation. An unreadable or newer record is never treated as empty. */
export function readLibrary(raw: unknown): Library {
  if (raw === undefined)
    return emptyLibrary()
  if (typeof raw === 'object' && raw !== null && 'version' in raw && raw.version === 1) {
    const active = v.safeParse(document, migrateWorkout(raw))
    if (!active.success)
      throw new Error('This workout could not be read. Your saved data has been kept intact.')
    checkWorkout(active.output)
    return { ...emptyLibrary(), active: active.output, revision: active.output.revision }
  }
  const parsed = v.safeParse(schema, migrateLibrary(raw))
  if (!parsed.success)
    throw new Error('Invalid or unsupported training backup.')
  const lib = parsed.output
  const all = [...(lib.active ? [lib.active] : []), ...lib.history]
  const ids = [
    ...all.flatMap(w => [w.id, ...w.moves.flatMap(m => [m.id, ...m.sets.map(s => s.id), ...(m.pendingSetId ? [m.pendingSetId] : [])])]),
    ...lib.saved.map(w => w.id),
    ...lib.custom.map(e => e.id),
    ...lib.programmes.flatMap(p => [p.id, ...p.days.flatMap(d => [d.id, ...d.slots.map(s => s.id)])]),
  ]
  if (new Set(ids).size !== ids.length || new Set(lib.settings.plates.map(p => p.grams)).size !== lib.settings.plates.length || new Set(lib.favourites).size !== lib.favourites.length)
    throw new Error('Duplicate identifiers in backup.')
  if (lib.active?.endedAt != null || lib.history.some(w => w.endedAt === null || w.endedAt < w.startedAt) || lib.saved.some(w => w.moves.some(m => m.target && !validTarget(m.target, m.exercise))))
    throw new Error('Invalid session state.')
  if (lib.programmes.some(p => !validProgramme(p)) || (lib.activeProgrammeId !== null && !lib.programmes.some(p => p.id === lib.activeProgrammeId)))
    throw new Error('Invalid programme.')
  all.forEach(checkWorkout)
  return lib
}

export function backupFromText(text: string) {
  const raw: unknown = JSON.parse(text)
  if (!raw || typeof raw !== 'object' || !('version' in raw) || typeof raw.version !== 'number' || raw.version < 2 || raw.version > LIBRARY_VERSION)
    throw new Error(`Choose a Gym backup (version 2 to ${LIBRARY_VERSION}).`)
  return readLibrary(raw)
}

/** External weight moved, in kg: weight × reps × hands, added weight included. Timed work has no reps, so it is not in it. */
export function volume(workout: Workout) {
  return workout.moves.reduce((sum, move) => sum + move.sets.reduce((n, set) => n + (set.actual.loadGrams ?? 0) * (set.actual.reps ?? 0) * (isLoaded(move.exercise) ? move.exercise.hands : 1), 0), 0) / 1000
}

/** Seconds of holds, carries and cardio. */
export function timedSeconds(workout: Workout) {
  return workout.moves.reduce((sum, move) => sum + move.sets.reduce((n, set) => n + (set.actual.seconds ?? 0), 0), 0)
}

export function lastActual(lib: Library, exerciseId: string): SetValues | undefined {
  return [...lib.history].sort((a, b) => a.startedAt - b.startedAt).concat(lib.active ? [lib.active] : []).flatMap(w => w.moves.filter(m => m.exercise.id === exerciseId).flatMap(m => m.sets)).at(-1)?.actual
}

/** The change in heaviest weight since the last session with this exercise, in kg. Null when either has no weight. */
export function previousLoadChange(lib: Library, workout: Workout, exerciseId: string) {
  const best = (w: Workout) => {
    const loads = w.moves.filter(m => m.exercise.id === exerciseId).flatMap(m => m.sets.flatMap(s => s.actual.loadGrams === null ? [] : [s.actual.loadGrams]))
    return loads.length ? Math.max(...loads) : null
  }
  const previous = [...lib.history].filter(w => w.id !== workout.id && w.startedAt <= workout.startedAt && best(w) !== null).sort((a, b) => b.startedAt - a.startedAt)[0]
  const current = best(workout)
  if (!previous || current === null)
    return null
  return (current - best(previous)!) / 1000
}

/** What a session came to, in the units it was done in: "1,670 kg", "12 min timed", both, or neither for reps-only work. */
export function sessionTotals(workout: Workout) {
  const kg = volume(workout)
  const seconds = timedSeconds(workout)
  return [kg > 0 && `${formatNumber(kg, { decimals: 1, trim: true })} kg`, seconds > 0 && `${timeText(seconds)} timed`].filter(t => t !== false)
}
