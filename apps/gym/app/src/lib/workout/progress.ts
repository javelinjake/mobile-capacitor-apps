import type { Exercise } from './exercises'
import type { ExerciseRef, Pattern } from './measures'
import type { RecordedSet, Workout } from './model'
import type { RecordKind } from './records'
import { sessionsWith, setsOf } from './engine'
import { patternOf } from './exercises'
import { PATTERNS } from './measures'
import { setCount } from './model'
import { recordKinds, score } from './records'

type Subject = Pick<ExerciseRef, 'id' | 'equipment' | 'measure'>

export interface ExerciseSession {
  workout: Workout
  at: number
  sets: RecordedSet[]
  /** The session's best on the charted measure. Null when no set counts towards it (an estimate needs 12 reps or fewer). */
  value: number | null
}

/** One exercise over time, oldest first, on the measure that says most about it. */
export function exerciseProgress(history: Workout[], exercise: Subject): { kind: RecordKind, sessions: ExerciseSession[] } {
  const found = sessionsWith(history, exercise).reverse()
  const best = (kind: RecordKind, workout: Workout) => {
    const scores = setsOf(workout, exercise).map(s => score(kind, s, exercise)).filter(s => s !== null)
    return scores.length ? Math.max(...scores) : null
  }
  // Someone who only ever does sets of fifteen has no estimate: their heaviest weight is what moves.
  const kinds = recordKinds(exercise)
  const kind = kinds.find(k => found.some(w => best(k, w) !== null)) ?? kinds[0]!
  return { kind, sessions: found.map(workout => ({ workout, at: workout.startedAt, sets: setsOf(workout, exercise), value: best(kind, workout) })) }
}

/** Midnight on the Monday of the week `at` falls in, on this phone's calendar. */
export function weekStart(at: number) {
  const day = new Date(at)
  day.setHours(0, 0, 0, 0)
  day.setDate(day.getDate() - (day.getDay() + 6) % 7)
  return day.getTime()
}

/** By calendar, not by adding 7 × 24 hours: two weeks a year are an hour longer or shorter. */
function weeksBefore(start: number, weeks: number) {
  const day = new Date(start)
  day.setDate(day.getDate() - 7 * weeks)
  return day.getTime()
}

export interface TrainingWeek { start: number, days: number, sessions: Workout[], sets: number }

/** The last `count` weeks, oldest first, the current one last. Quiet weeks are kept: a gap is part of the picture. */
export function trainingWeeks(history: Workout[], now: number, count: number): TrainingWeek[] {
  const current = weekStart(now)
  return Array.from({ length: count }, (_, i) => {
    const start = weeksBefore(current, count - 1 - i)
    const end = weeksBefore(start, -1)
    const sessions = history.filter(w => w.startedAt >= start && w.startedAt < end)
    return { start, sessions, days: new Set(sessions.map(w => new Date(w.startedAt).toDateString())).size, sets: sessions.reduce((n, w) => n + setCount(w), 0) }
  })
}

/** Recorded sets by movement, most first, every movement listed so a missing one shows. Null is an exercise nobody has classified. */
export function setsByPattern(sessions: Workout[], custom: Exercise[]): { pattern: Pattern | null, sets: number }[] {
  const counts = new Map<Pattern | null, number>(PATTERNS.map(p => [p, 0]))
  for (const move of sessions.flatMap(w => w.moves)) {
    const pattern = patternOf(move.exercise, custom)
    counts.set(pattern, (counts.get(pattern) ?? 0) + move.sets.length)
  }
  return [...counts].filter(([pattern, sets]) => pattern !== null || sets > 0).map(([pattern, sets]) => ({ pattern, sets })).sort((a, b) => b.sets - a.sets)
}

/** Every exercise with a finished set, most recently done first. */
export function trainedExercises(history: Workout[]): { exercise: ExerciseRef, sessions: number, last: number }[] {
  const found = new Map<string, { exercise: ExerciseRef, sessions: number, last: number }>()
  for (const workout of history) {
    const done = new Map(workout.moves.filter(m => m.sets.length).map(m => [m.exercise.id, m.exercise]))
    for (const [id, exercise] of done) {
      const old = found.get(id)
      if (!old)
        found.set(id, { exercise, sessions: 1, last: workout.startedAt })
      else
        found.set(id, { exercise: workout.startedAt >= old.last ? exercise : old.exercise, sessions: old.sessions + 1, last: Math.max(old.last, workout.startedAt) })
    }
  }
  return [...found.values()].sort((a, b) => b.last - a.last || a.exercise.name.localeCompare(b.exercise.name))
}
