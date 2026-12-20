import type { Equipment } from './exercises'
import type { TrainingSettings } from './library'
import type { ExerciseOccurrence, RecordedSet, SetValues, Workout } from './model'
import { kg, lightest, roundDown, stepDown, stepUp } from './loads'

/**
 * The weights engine: plain rules, so every suggestion carries its reason. Pure functions of the history, the
 * person's kit and `now`, which callers pass in (no clock here). Every number lives in ENGINE.
 */
export const ENGINE = {
  /** Days away from an exercise that count as a break. */
  breakDays: 14,
  /** The cut after a break or two sessions below the range. */
  reduction: 0.1,
  /** Sets above this many reps are not used for the strength estimate. */
  estimateMaxReps: 12,
  /** How far outside a new rep range last time's reps must be before the estimate sets the load instead. */
  rangeMismatch: 3,
  /** Lighter weeks take this much off. */
  lighterWeek: 0.1,
} as const

const DAY = 86_400_000

export interface Range { repMin: number, repMax: number }
export interface Suggestion { values: SetValues, reason: string }
interface ExerciseRef { id: string, equipment: Equipment }

export function epley(loadGrams: number, reps: number) {
  return loadGrams * (1 + reps / 30)
}

export function loadForReps(oneRepMax: number, reps: number) {
  return oneRepMax / (1 + reps / 30)
}

/** Finished sessions with recorded work on this exercise, newest first. Ties break on id so the order never depends on storage. */
function sessionsWith(history: Workout[], exerciseId: string) {
  return history
    .filter(w => w.endedAt !== null && w.moves.some(m => m.exercise.id === exerciseId && m.sets.length))
    .sort((a, b) => b.startedAt - a.startedAt || (a.id < b.id ? -1 : 1))
}

function setsIn(workout: Workout, exerciseId: string) {
  return workout.moves.filter(m => m.exercise.id === exerciseId).flatMap(m => m.sets)
}

/** The sets at the session's top load: the representative work, ignoring lighter warm-ups and back-off sets. */
function workingSets(sets: RecordedSet[]) {
  const top = Math.max(...sets.map(s => s.actual.loadGrams ?? 0))
  return sets.filter(s => (s.actual.loadGrams ?? 0) === top)
}

/** Best Epley estimate from the most recent session with eligible loaded sets. Rebuilt from history every time, so corrections count. */
export function estimateOneRepMax(history: Workout[], exerciseId: string): number | null {
  for (const session of sessionsWith(history, exerciseId)) {
    const eligible = setsIn(session, exerciseId).filter(s => s.actual.loadGrams && s.actual.reps <= ENGINE.estimateMaxReps)
    if (eligible.length)
      return Math.max(...eligible.map(s => epley(s.actual.loadGrams!, s.actual.reps)))
  }
  return null
}

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n))
}

/** The first set of a planned exercise: history first, then a weight typed at setup, then calibration from the lightest option. */
export function suggestStart({ history, exercise, range, startGrams = null, settings, now, lighter = false }: {
  history: Workout[]
  exercise: ExerciseRef
  range: Range
  startGrams?: number | null
  settings: TrainingSettings
  now: number
  lighter?: boolean
}): Suggestion {
  const { repMin, repMax } = range
  const bodyweight = exercise.equipment === 'bodyweight'
  const sessions = sessionsWith(history, exercise.id)
  const result = (load: number | null, reps: number, reason: string): Suggestion => {
    if (lighter && load !== null) {
      const lighterLoad = roundDown(load * (1 - ENGINE.lighterWeek), exercise.equipment, settings)
      return { values: { reps, loadGrams: lighterLoad }, reason: `${reason} Lighter week: about ${ENGINE.lighterWeek * 100}% less.` }
    }
    return { values: { reps, loadGrams: load }, reason }
  }

  if (!sessions.length) {
    if (bodyweight)
      return result(null, repMin, `First time: aim for ${repMin}–${repMax} reps.`)
    if (startGrams !== null) {
      const load = roundDown(startGrams, exercise.equipment, settings)
      return result(load, repMin, load === startGrams ? `From the ${kg(startGrams)} you entered.` : `From the ${kg(startGrams)} you entered, rounded down to a load your plates make.`)
    }
    return result(lightest(exercise.equipment, settings), repMax, 'No history yet. Start light and add weight each set until it feels just right.')
  }

  const last = sessions[0]!
  const work = workingSets(setsIn(last, exercise.id))
  const reps = work.map(s => s.actual.reps)
  const best = Math.max(...reps)
  const worst = Math.min(...reps)
  const daysAway = Math.floor((now - (last.endedAt ?? last.startedAt)) / DAY)
  const away = daysAway >= ENGINE.breakDays
  const below = (w: Workout) => Math.max(...workingSets(setsIn(w, exercise.id)).map(s => s.actual.reps)) < repMin
  const belowTwice = sessions.length >= 2 && below(sessions[0]!) && below(sessions[1]!)
  const allTop = worst >= repMax

  if (bodyweight) {
    if (away)
      return result(null, repMin, `Back after ${daysAway} days: start at ${repMin} reps.`)
    if (allTop)
      return result(null, repMax, `Every set reached ${repMax} last time. Keep ${repMax}, or try a harder version.`)
    const aim = clamp(worst + 1, repMin, repMax)
    return result(null, aim, `Aim for ${aim} reps, one more than your lowest set last time.`)
  }

  let top = work[0]!.actual.loadGrams!
  let note = ''
  const estimate = estimateOneRepMax(history, exercise.id)
  if (estimate && (best > repMax + ENGINE.rangeMismatch || best < repMin - ENGINE.rangeMismatch)) {
    top = roundDown(loadForReps(estimate, repMax), exercise.equipment, settings)
    note = `Worked out for ${repMin}–${repMax} reps from your estimated best single of ${kg(Math.round(estimate / 100) * 100)}.`
    if (!away)
      return result(top, repMin, note)
  }
  if (away || belowTwice) {
    let load = roundDown(top * (1 - ENGINE.reduction), exercise.equipment, settings)
    if (load === top)
      load = stepDown(top, exercise.equipment, settings)
    const why = [away && `back after ${daysAway} days`, belowTwice && `short of ${repMin} reps two sessions running`].filter(Boolean).join(' and ')
    return result(load, repMin, `${note ? `${note} ` : ''}${why[0]!.toUpperCase()}${why.slice(1)}: about ${ENGINE.reduction * 100}% lighter.`)
  }
  if (allTop)
    return result(stepUp(top, exercise.equipment, settings), repMin, `Every set reached ${repMax} reps last time: one step heavier.`)
  if (best < repMin)
    return result(top, repMin, `Short of ${repMin} reps last time: same weight, aim for ${repMin}.`)
  const aim = clamp(worst + 1, repMin, repMax)
  return result(top, aim, `Same weight as last time, aim for ${aim} reps.`)
}

/**
 * The next set within a session, learning from what was actually lifted (an override counts). Over target and easy
 * adds a step; two or more reps short, or too hard, takes one off; otherwise hold. Null without a target to compare with.
 */
export function suggestNextSet(move: ExerciseOccurrence, settings: TrainingSettings): Suggestion | null {
  const last = move.sets.at(-1)
  const target = move.target?.reps
  if (!last || !target)
    return null
  const equipment = move.exercise.equipment
  const diff = last.actual.reps - target
  if (equipment === 'bodyweight')
    return { values: { reps: target, loadGrams: null }, reason: diff ? `${Math.abs(diff)} ${Math.abs(diff) === 1 ? 'rep' : 'reps'} ${diff > 0 ? 'over' : 'short of'} target last set.` : '' }
  const load = last.actual.loadGrams ?? 0
  if (diff > 0 && last.effort === 'easy')
    return { values: { reps: target, loadGrams: stepUp(load, equipment, settings) }, reason: `${diff} ${diff === 1 ? 'rep' : 'reps'} over target and easy: one step heavier.` }
  if (diff <= -2 || last.effort === 'hard')
    return { values: { reps: target, loadGrams: stepDown(load, equipment, settings) }, reason: diff <= -2 ? `${-diff} reps short last set: one step lighter.` : 'Too hard last set: one step lighter.' }
  return { values: { reps: target, loadGrams: load }, reason: diff > 0 ? `${diff} over target: same weight. Mark a set easy to go heavier.` : '' }
}

/** Phase 2C: how often suggestions were taken. Only sets that had a suggestion count. */
export function suggestionStats(history: Workout[], { since, programmeId }: { since: number, programmeId?: string }) {
  let accepted = 0
  let changed = 0
  let skipped = 0
  const sessions = history.filter(w => w.endedAt !== null && w.startedAt >= since && (!programmeId || w.scheduled?.programmeId === programmeId))
  for (const w of sessions) {
    for (const move of w.moves) {
      if (move.prescription)
        skipped += move.skipped
      for (const set of move.sets) {
        if (!set.suggested)
          continue
        const same = set.actual.loadGrams === set.suggested.loadGrams && (set.actual.loadGrams !== null || set.actual.reps >= set.suggested.reps)
        if (same)
          accepted++
        else
          changed++
      }
    }
  }
  return { sessions: sessions.length, accepted, changed, skipped }
}
