import type { ExerciseOccurrence, Workout } from './model'
import { blockOf, groupLabel } from './groups'
import { activeMove, reached } from './model'

/** The order of a workout under way: another set, the next move of a superset, or the next move in the plan. */

export function unfinished(move: ExerciseOccurrence) {
  return !move.done && !reached(move)
}

/** Who is next in a superset, going round, and whether that starts a new round. Null for a move on its own or a finished superset. */
export function nextInGroup(workout: Workout, move: ExerciseOccurrence) {
  const members = blockOf(workout.moves, move)
  if (members.length < 2)
    return null
  const at = members.indexOf(move)
  const next = [...members.slice(at + 1), ...members.slice(0, at + 1)].find(unfinished)
  return next ? { move: next, newRound: members.indexOf(next) <= at } : null
}

/** What comes after the current move: another set of it, or a different move. Null when the plan is finished. */
export function nextUp(workout: Workout): { kind: 'set' | 'move', move: ExerciseOccurrence } | null {
  const current = activeMove(workout)
  const next = nextInGroup(workout, current)?.move
    ?? (unfinished(current) ? current : workout.moves.find(m => m.id !== current.id && unfinished(m)))
  return next ? { kind: next.id === current.id ? 'set' : 'move', move: next } : null
}

/** Leaving a move, or a whole superset, finishes whatever in it reached its target. */
export function leave(workout: Workout, toId?: string) {
  const block = blockOf(workout.moves, activeMove(workout))
  return block.some(m => m.id === toId) ? workout.moves : workout.moves.map(m => block.includes(m) && reached(m) ? { ...m, done: true } : m)
}

/** What the open set of a superset says: where it sits, what was just logged, and what follows it. Null for a move on its own. */
export function supersetNote(workout: Workout, move: ExerciseOccurrence) {
  const label = groupLabel(workout.moves, move)
  if (!label)
    return null
  const others = blockOf(workout.moves, move).filter(m => m.id !== move.id)
  const mine = move.sets.at(-1)?.loggedAt ?? 0
  const before = others.filter(m => (m.sets.at(-1)?.loggedAt ?? 0) > mine).sort((a, b) => b.sets.at(-1)!.loggedAt - a.sets.at(-1)!.loggedAt)[0]
  const counted = { ...move, skipped: move.skipped + 1 }
  const next = nextInGroup({ ...workout, moves: workout.moves.map(m => m.id === move.id ? counted : m) }, counted)
  return {
    label,
    // Only while the round is running: after a rest the last set is old news.
    logged: before && !workout.rest && before.sets.length > move.sets.length + move.skipped ? `${before.exercise.name} set ${before.sets.length} logged.` : null,
    then: next && !next.newRound ? `${next.move.exercise.name} straight after, no rest.` : 'Rest after this one.',
  }
}
