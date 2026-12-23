import type { TrainingSettings } from './library'
import type { Equipment, ExerciseRef } from './measures'
import type { ChangeReason, ExerciseOccurrence, RecordedSet, SetValues, Workout } from './model'
import { ADDED_STEP, kg, lightest, roundDown, stepDown, stepUp } from './loads'
import { isLoaded, isTimed } from './measures'
import { amountOf, amountText, makeValues, rangeText } from './set-values'

/**
 * The weights engine: plain rules, so every suggestion carries its reason. Pure functions of the history, the
 * person's kit and `now`, which callers pass in (no clock here). Every number lives in ENGINE.
 *
 * An amount is whatever the exercise counts, reps or seconds. Loaded work adds weight once the amount is there;
 * unloaded work adds amount. Only weight and reps ever feed the strength estimate.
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
  /** How much longer to aim for when last time was inside the range: seconds for holds and carries, then for cardio. */
  holdStep: 5,
  cardioStep: 60,
  /** Missing a timed target by this share of it counts as well short, as two reps does. */
  shortShare: 0.2,
} as const

const DAY = 86_400_000

export interface Range { min: number, max: number }
export interface Suggestion { values: SetValues, reason: string }
type Subject = Pick<ExerciseRef, 'id' | 'equipment' | 'measure'>

export function epley(loadGrams: number, reps: number) {
  return loadGrams * (1 + reps / 30)
}

export function loadForReps(oneRepMax: number, reps: number) {
  return oneRepMax / (1 + reps / 30)
}

/** One more rep, or a little longer. */
export function amountStep(exercise: Pick<ExerciseRef, 'equipment' | 'measure'>) {
  if (!isTimed(exercise))
    return 1
  return exercise.equipment === 'cardio' ? ENGINE.cardioStep : ENGINE.holdStep
}

/** The recorded sets of an exercise in one session. A set measured another way (an older record) is not comparable. */
export function setsOf(workout: Workout, exercise: Pick<ExerciseRef, 'id' | 'measure'>) {
  return workout.moves.filter(m => m.exercise.id === exercise.id && m.exercise.measure === exercise.measure).flatMap(m => m.sets)
}

/** Finished sessions with recorded work on this exercise, newest first. Ties break on id so the order never depends on storage. */
export function sessionsWith(history: Workout[], exercise: Pick<ExerciseRef, 'id' | 'measure'>) {
  return history
    .filter(w => w.endedAt !== null && setsOf(w, exercise).length)
    .sort((a, b) => b.startedAt - a.startedAt || (a.id < b.id ? -1 : 1))
}

/** The sets at the session's top load: the representative work, ignoring lighter back-off sets. */
function workingSets(sets: RecordedSet[]) {
  const top = Math.max(...sets.map(s => s.actual.loadGrams ?? 0))
  return sets.filter(s => (s.actual.loadGrams ?? 0) === top)
}

/** Best Epley estimate from one session's eligible sets. Only weight and reps, up to 12 reps, count. */
export function sessionEstimate(workout: Workout, exerciseId: string): number | null {
  const eligible = setsOf(workout, { id: exerciseId, measure: 'load-reps' }).filter(s => s.actual.loadGrams && s.actual.reps !== null && s.actual.reps <= ENGINE.estimateMaxReps)
  return eligible.length ? Math.max(...eligible.map(s => epley(s.actual.loadGrams!, s.actual.reps!))) : null
}

/** The estimate from the most recent session that has one. Rebuilt from history every time, so corrections count. */
export function estimateOneRepMax(history: Workout[], exerciseId: string): number | null {
  for (const session of sessionsWith(history, { id: exerciseId, measure: 'load-reps' })) {
    const estimate = sessionEstimate(session, exerciseId)
    if (estimate !== null)
      return estimate
  }
  return null
}

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n))
}

const ROUNDED: Record<Equipment, string> = {
  barbell: 'a load your plates make',
  dumbbells: 'a pair on your rack',
  machine: 'a pin on the stack',
  cable: 'a pin on the stack',
  kettlebell: 'a kettlebell you have',
  bodyweight: 'a weight you can add',
  cardio: 'a setting you have',
}

/** What last time says about the next session, worked out once for loaded and unloaded work alike. */
function readHistory(sessions: Workout[], exercise: Subject, range: Range, now: number) {
  const last = sessions[0]!
  const work = workingSets(setsOf(last, exercise))
  const amounts = work.map(s => amountOf(s.actual))
  const below = (w: Workout) => Math.max(...workingSets(setsOf(w, exercise)).map(s => amountOf(s.actual))) < range.min
  const daysAway = Math.floor((now - last.startedAt) / DAY)
  return {
    top: work[0]!.actual.loadGrams,
    best: Math.max(...amounts),
    worst: Math.min(...amounts),
    daysAway,
    away: daysAway >= ENGINE.breakDays,
    belowTwice: sessions.length >= 2 && below(sessions[0]!) && below(sessions[1]!),
  }
}

/** Reps only, holds and cardio: a little more each time, up to the top of the range. A belt weight, once used, is kept. */
function suggestAmount(sessions: Workout[], exercise: Subject, range: Range, now: number): Suggestion {
  const { min, max } = range
  const say = (amount: number, reason: string, added: number | null = null): Suggestion => ({ values: makeValues(amount, added, exercise), reason })
  if (!sessions.length)
    return say(min, `First time: aim for ${rangeText(range, exercise)}${isTimed(exercise) ? '' : ' reps'}.`)
  const { top, worst, away, daysAway } = readHistory(sessions, exercise, range, now)
  if (away)
    return say(min, `Back after ${daysAway} days: start at ${amountText(min, exercise)}${top ? ', without the added weight' : ''}.`)
  if (worst >= max) {
    if (top)
      return say(min, `Every set reached ${amountText(max, exercise)} with ${kg(top)} added: ${kg(ADDED_STEP)} more.`, top + ADDED_STEP)
    const harder = exercise.equipment === 'cardio' ? 'go a little harder' : isTimed(exercise) ? 'try a harder version' : 'try a harder version or add weight'
    return say(max, `Every set reached ${amountText(max, exercise)} last time. Keep it there, or ${harder}.`)
  }
  const aim = clamp(worst + amountStep(exercise), min, max)
  return say(aim, isTimed(exercise)
    ? `Aim for ${amountText(aim, exercise)}, a little longer than your shortest last time.`
    : `Aim for ${amountText(aim, exercise)}, one more than your lowest set last time.`, top)
}

/** The first set of a planned exercise: history first, then a weight typed at setup, then calibration from the lightest option. */
export function suggestStart({ history, exercise, range, startGrams = null, settings, now, lighter = false }: {
  history: Workout[]
  exercise: Subject
  range: Range
  startGrams?: number | null
  settings: TrainingSettings
  now: number
  lighter?: boolean
}): Suggestion {
  const { min, max } = range
  const { equipment } = exercise
  const sessions = sessionsWith(history, exercise)
  if (!isLoaded(exercise))
    return suggestAmount(sessions, exercise, range, now)

  const result = (load: number, amount: number, reason: string): Suggestion => lighter
    ? { values: makeValues(amount, roundDown(load * (1 - ENGINE.lighterWeek), equipment, settings), exercise), reason: `${reason} Lighter week: about ${ENGINE.lighterWeek * 100}% less.` }
    : { values: makeValues(amount, load, exercise), reason }

  if (!sessions.length) {
    if (startGrams !== null) {
      const load = roundDown(startGrams, equipment, settings)
      return result(load, min, load === startGrams ? `From the ${kg(startGrams)} you entered.` : `From the ${kg(startGrams)} you entered, rounded down to ${ROUNDED[equipment]}.`)
    }
    const from = lightest(equipment, settings) ?? 0
    return isTimed(exercise)
      ? result(from, min, `No history yet. Start light and hold on for ${amountText(min, exercise)}.`)
      : result(from, max, 'No history yet. Start light and add weight each set until it feels just right.')
  }

  const { best, worst, away, daysAway, belowTwice, ...last } = readHistory(sessions, exercise, range, now)
  let top = last.top ?? 0
  let note = ''
  const estimate = isTimed(exercise) ? null : estimateOneRepMax(history, exercise.id)
  if (estimate && (best > max + ENGINE.rangeMismatch || best < min - ENGINE.rangeMismatch)) {
    top = roundDown(loadForReps(estimate, max), equipment, settings)
    note = `Worked out for ${min}–${max} reps from your estimated best single of ${kg(Math.round(estimate / 100) * 100)}.`
    if (!away)
      return result(top, min, note)
  }
  if (away || belowTwice) {
    let load = roundDown(top * (1 - ENGINE.reduction), equipment, settings)
    if (load === top)
      load = stepDown(top, equipment, settings)
    const why = [away && `back after ${daysAway} days`, belowTwice && `short of ${amountText(min, exercise)} two sessions running`].filter(Boolean).join(' and ')
    return result(load, min, `${note ? `${note} ` : ''}${why[0]!.toUpperCase()}${why.slice(1)}: about ${ENGINE.reduction * 100}% lighter.`)
  }
  if (worst >= max)
    return result(stepUp(top, equipment, settings), min, `Every set reached ${amountText(max, exercise)} last time: one step heavier.`)
  if (best < min)
    return result(top, min, `Short of ${amountText(min, exercise)} last time: same weight, aim for ${isTimed(exercise) ? amountText(min, exercise) : min}.`)
  const aim = clamp(worst + amountStep(exercise), min, max)
  return result(top, aim, `Same weight as last time, aim for ${amountText(aim, exercise)}.`)
}

/**
 * The next set within a session, learning from what was actually lifted (an override counts). Over target and easy
 * adds a step; two or more reps short (or a fifth of the time), or too hard, takes one off; otherwise hold. Null
 * without a target to compare with.
 */
export function suggestNextSet(move: ExerciseOccurrence, settings: TrainingSettings): Suggestion | null {
  const last = move.sets.at(-1)
  if (!last || !move.target)
    return null
  const { exercise } = move
  const target = amountOf(move.target)
  const diff = amountOf(last.actual) - target
  const by = isTimed(exercise) ? amountText(Math.abs(diff), exercise) : `${Math.abs(diff)} ${Math.abs(diff) === 1 ? 'rep' : 'reps'}`
  if (!isLoaded(exercise))
    return { values: makeValues(target, last.actual.loadGrams, exercise), reason: diff ? `${by} ${diff > 0 ? 'over' : 'short of'} target last set.` : '' }
  const load = last.actual.loadGrams ?? 0
  const wellShort = isTimed(exercise) ? diff <= -Math.max(1, target * ENGINE.shortShare) : diff <= -2
  if (diff > 0 && last.effort === 'easy')
    return { values: makeValues(target, stepUp(load, exercise.equipment, settings), exercise), reason: `${by} over target and easy: one step heavier.` }
  if (wellShort || last.effort === 'hard')
    return { values: makeValues(target, stepDown(load, exercise.equipment, settings), exercise), reason: wellShort ? `${by} short last set: one step lighter.` : 'Too hard last set: one step lighter.' }
  return { values: makeValues(target, load, exercise), reason: diff > 0 ? `${isTimed(exercise) ? by : diff} over target: same weight. Mark a set easy to go heavier.` : '' }
}

/** Phase 2C: how often suggestions were taken. Only sets that had a suggestion count. */
export function suggestionStats(history: Workout[], { since, programmeId }: { since: number, programmeId?: string }) {
  let accepted = 0
  let changed = 0
  let skipped = 0
  const reasons = new Map<ChangeReason, number>()
  const sessions = history.filter(w => w.endedAt !== null && w.startedAt >= since && (!programmeId || w.scheduled?.programmeId === programmeId))
  for (const w of sessions) {
    for (const move of w.moves) {
      if (move.prescription)
        skipped += move.skipped
      for (const set of move.sets) {
        if (!set.suggested)
          continue
        if (tookSuggestion(set))
          accepted++
        else
          changed++
        if (set.reason && !tookSuggestion(set))
          reasons.set(set.reason, (reasons.get(set.reason) ?? 0) + 1)
      }
    }
  }
  return { sessions: sessions.length, accepted, changed, skipped, reasons: [...reasons].sort((a, b) => b[1] - a[1]) }
}

/** Loaded work is about the weight; without one, reaching the suggested reps or time counts as taking it. */
export function tookSuggestion({ actual, suggested }: Pick<RecordedSet, 'actual' | 'suggested'>) {
  return !!suggested && actual.loadGrams === suggested.loadGrams && (actual.loadGrams !== null || amountOf(actual) >= amountOf(suggested))
}
