import type { InferOutput } from 'valibot'
import type { Workout } from './model'
import * as v from 'valibot'
import { EQUIPMENT } from './exercises'
import { document, readWorkout, validTarget, values } from './model'
import { profile } from './profile'
import { programme, validProgramme } from './programme'

const name = v.pipe(v.string(), v.minLength(1), v.maxLength(120))
const positive = v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(100_000))
const exercise = v.object({ id: name, name, equipment: v.picklist(EQUIPMENT), aliases: v.array(v.string()) })
const settings = v.object({
  bar: positive,
  plates: v.pipe(v.array(v.object({ grams: v.pipe(v.number(), v.integer(), v.minValue(250), v.maxValue(50000), v.check(n => n % 250 === 0)), pairs: v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(10)) })), v.maxLength(12)),
  restSeconds: v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(3600)),
  showBar: v.boolean(),
  restFeedback: v.boolean(),
  /** The jump between dumbbells on the rack, per hand. */
  dumbbellStep: v.optional(v.pipe(v.number(), v.integer(), v.minValue(500), v.maxValue(10_000)), 2500),
})
const template = v.object({
  id: name,
  name,
  moves: v.pipe(v.array(v.object({ exercise, targetSets: v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(99)), target: v.nullable(values) })), v.minLength(1)),
})
const schema = v.object({
  // Version 2 libraries have no programmes or profile yet; they are read as version 3 and written back as it.
  version: v.union([v.literal(2), v.literal(3)]),
  revision: v.pipe(v.number(), v.integer(), v.minValue(0)),
  active: v.nullable(document),
  history: v.array(document),
  saved: v.array(template),
  custom: v.array(exercise),
  favourites: v.array(name),
  settings,
  programmes: v.optional(v.pipe(v.array(programme), v.maxLength(50)), []),
  activeProgrammeId: v.optional(v.nullable(name), null),
  profile: v.optional(v.nullable(profile), null),
})
export type Library = Omit<InferOutput<typeof schema>, 'version'> & { version: 3 }
export type TrainingSettings = Library['settings']
export type SavedWorkout = Library['saved'][number]
export const defaultSettings: TrainingSettings = {
  bar: 20_000,
  plates: [25, 20, 15, 10, 5, 2.5, 1.25].map(kg => ({ grams: kg * 1000, pairs: 2 })),
  restSeconds: 90,
  showBar: true,
  restFeedback: true,
  dumbbellStep: 2500,
}
export function emptyLibrary(): Library {
  return { version: 3, revision: 0, active: null, history: [], saved: [], custom: [], favourites: [], settings: defaultSettings, programmes: [], activeProgrammeId: null, profile: null }
}
export function readLibrary(raw: unknown): Library {
  if (raw === undefined)
    return emptyLibrary()
  if (typeof raw === 'object' && raw !== null && 'version' in raw && raw.version === 1) {
    const active = readWorkout(raw)!
    return { ...emptyLibrary(), active, revision: active.revision }
  }
  const parsed = v.safeParse(schema, raw)
  if (!parsed.success)
    throw new Error('Invalid or unsupported training backup.')
  const lib: Library = { ...parsed.output, version: 3 }
  const all = [...(lib.active ? [lib.active] : []), ...lib.history]
  const ids = [
    ...all.flatMap(w => [w.id, ...w.moves.flatMap(m => [m.id, ...m.sets.map(s => s.id), ...(m.pendingSetId ? [m.pendingSetId] : [])])]),
    ...lib.saved.map(w => w.id),
    ...lib.custom.map(e => e.id),
    ...lib.programmes.flatMap(p => [p.id, ...p.days.flatMap(d => [d.id, ...d.slots.map(s => s.id)])]),
  ]
  if (new Set(ids).size !== ids.length || new Set(lib.settings.plates.map(p => p.grams)).size !== lib.settings.plates.length || new Set(lib.favourites).size !== lib.favourites.length)
    throw new Error('Duplicate identifiers in backup.')
  if (lib.active?.endedAt != null || lib.history.some(w => w.endedAt === null || w.endedAt < w.startedAt) || lib.saved.some(w => w.moves.some(m => m.target && !validTarget(m.target, m))))
    throw new Error('Invalid session state.')
  if (lib.programmes.some(p => !validProgramme(p)) || (lib.activeProgrammeId !== null && !lib.programmes.some(p => p.id === lib.activeProgrammeId)))
    throw new Error('Invalid programme.')
  all.forEach(readWorkout)
  return lib
}
export function volume(workout: Workout) {
  return workout.moves.reduce((sum, move) => sum + move.sets.reduce((n, set) => n + (set.actual.loadGrams ?? 0) * set.actual.reps * (move.exercise.equipment === 'dumbbells' ? 2 : 1), 0), 0) / 1000
}
export function lastActual(lib: Library, exerciseId: string) {
  return [...lib.history].sort((a, b) => a.startedAt - b.startedAt).concat(lib.active ? [lib.active] : []).flatMap(w => w.moves.filter(m => m.exercise.id === exerciseId).flatMap(m => m.sets)).at(-1)?.actual
}
export function backupFromText(text: string) {
  const raw: unknown = JSON.parse(text)
  if (!raw || typeof raw !== 'object' || !('version' in raw) || (raw.version !== 2 && raw.version !== 3))
    throw new Error('Choose a Gym backup (version 2 or 3).')
  return readLibrary(raw)
}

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
