import type { TrainingSettings } from './library'
import type { ExerciseRef } from './measures'
import type { ChangeReason, Effort, ExerciseOccurrence, SetValues, Workout } from './model'
import { refOf } from './exercises'
import { blockOf, joinNext, moveInBlocks, splitAfter, tidyGroups } from './groups'
import { sameUnit } from './measures'
import { activeMove, setCount, validValues } from './model'
import { leave, nextInGroup, unfinished } from './rounds'
import { amountOf, makeValues } from './set-values'
import { startTimer } from './timer'

/**
 * Everything that changes one workout, as pure functions of the workout, the command and a context that supplies ids
 * and the clock. The repository runs them inside a transaction, so a throw here saves nothing.
 */
export type SessionCommand
  = | { kind: 'next' | 'activate' | 'done' | 'skip' | 'remove', moveId: string }
    /** Superset this move with the next one, or split the superset after it. */
    | { kind: 'pair' | 'unpair', moveId: string }
    | { kind: 'reorder', moveId: string, delta: number }
    | { kind: 'target', moveId: string, targetSets: number, target: SetValues | null }
    | { kind: 'log' | 'edit', moveId: string, setId: string, actual: SetValues, workoutId?: string, effort?: Effort | null, suggested?: SetValues | null }
    | { kind: 'append', workoutId: string, moveId: string, actual: SetValues, effort?: Effort | null }
    | { kind: 'warmup', moveId: string, reps: number, loadGrams: number, done: boolean }
    | { kind: 'reason', workoutId?: string, moveId: string, setId: string, reason: ChangeReason | null }
    | { kind: 'delete-set', workoutId: string, moveId: string, setId: string }
    | { kind: 'note', workoutId: string, note: string }
    | RestCommand
    | TimerCommand
type RestCommand = { kind: 'rest-adjust', seconds: number } | { kind: 'rest-alert' }
type TimerCommand = { kind: 'timer-start', setId: string, targetSeconds: number | null } | { kind: 'timer-stop' | 'timer-clear' | 'timer-alert' }

export interface SessionContext {
  id: () => string
  now: () => number
  /** The error for a command that no longer matches what is stored. */
  changed: () => Error
}

const MAX_REST = 3_600_000
/** In a superset, logging one move opens the next in the same place. A second tap this soon is still the first one. */
const DOUBLE_TAP = 600

export function newMove(exercise: ExerciseRef, pending: boolean, ctx: SessionContext): ExerciseOccurrence {
  return { id: ctx.id(), exercise: refOf(exercise), sets: [], pendingSetId: pending ? ctx.id() : null, targetSets: exercise.equipment === 'cardio' ? 1 : 3, target: null, skipped: 0, done: false, lastSkipped: false, prescription: null, group: null, warmups: [] }
}

export function newWorkout(moves: ExerciseOccurrence[], source: Workout['source'], revision: number, ctx: SessionContext): Workout {
  return { version: 1, revision, id: ctx.id(), source, scheduled: null, startedAt: ctx.now(), moves, activeId: moves[0]!.id, endedAt: null, note: '', rest: null, timer: null }
}

/** A clock belongs to the open set it was started for, a rest to a move still in the plan, and a superset needs two. */
export function settle(workout: Workout): Workout {
  const { timer, rest } = workout
  return {
    ...workout,
    moves: tidyGroups(workout.moves),
    timer: timer && workout.moves.some(m => m.pendingSetId === timer.setId) ? timer : null,
    rest: rest && workout.moves.some(m => m.id === rest.moveId) ? rest : null,
  }
}

export function addMove(workout: Workout, exercise: ExerciseRef, { queue = false, replaceId }: { queue?: boolean, replaceId?: string }, ctx: SessionContext): Workout {
  const current = activeMove(workout)
  if (!queue && !replaceId && current.pendingSetId)
    throw new Error('Log the open set before adding another exercise.')
  const move = newMove(exercise, !queue, ctx)
  if (replaceId)
    return replaceMove(workout, replaceId, move, ctx)
  const moves = queue ? workout.moves : leave(workout)
  return { ...workout, moves: [...moves, move], activeId: queue ? current.id : move.id, rest: queue ? workout.rest : null }
}

/**
 * Only the remaining sets and the reps or time move across, and only while the unit is the same. The weight does not:
 * it was right for the other exercise. Recorded work stays under the exercise it was done on.
 */
function replaceMove(workout: Workout, replaceId: string, move: ExerciseOccurrence, ctx: SessionContext): Workout {
  const old = workout.moves.find(m => m.id === replaceId)
  if (!old)
    throw ctx.changed()
  const current = activeMove(workout)
  const started = old.sets.length + old.skipped > 0
  const { prescription } = old
  const fits = sameUnit(old.exercise, move.exercise)
  const replacement: ExerciseOccurrence = {
    ...move,
    group: old.group,
    pendingSetId: current.id === old.id ? ctx.id() : null,
    targetSets: Math.max(1, old.targetSets - old.sets.length - old.skipped),
    target: fits && !prescription && old.target ? makeValues(amountOf(old.target), null, move.exercise) : null,
    prescription: fits && prescription
      ? { ...prescription, suggested: null, reason: 'Swapped in: no suggestion until it has history.' }
      : null,
  }
  const moves = [...workout.moves]
  moves.splice(moves.indexOf(old), 1, ...(started ? [{ ...old, pendingSetId: null, done: true }] : []), replacement)
  return { ...workout, moves, activeId: current.id === old.id ? replacement.id : current.id, rest: workout.rest?.moveId === old.id ? null : workout.rest }
}

export function finishWorkout(workout: Workout, note: string | undefined, ctx: SessionContext): Workout {
  if (!setCount(workout))
    throw new Error('Log at least one set.')
  return { ...workout, endedAt: Math.max(ctx.now(), workout.startedAt), rest: null, timer: null, note: (note ?? workout.note).slice(0, 4000), moves: workout.moves.map(m => ({ ...m, pendingSetId: null })) }
}

function changeRest(workout: Workout, command: RestCommand, ctx: SessionContext): Workout {
  const { rest } = workout
  if (!rest)
    throw ctx.changed()
  if (command.kind === 'rest-alert')
    return rest.alerted ? workout : { ...workout, rest: { ...rest, alerted: true } }
  const now = ctx.now()
  return { ...workout, rest: { ...rest, deadline: Math.max(rest.startedAt, now, Math.min(now + MAX_REST, rest.deadline + command.seconds * 1000)) } }
}

function changeTimer(workout: Workout, command: TimerCommand, ctx: SessionContext): Workout {
  if (command.kind === 'timer-start') {
    const move = workout.moves.find(m => m.pendingSetId === command.setId)
    if (!move)
      throw ctx.changed()
    return { ...workout, rest: null, timer: startTimer(command.setId, command.targetSeconds, move.exercise, ctx.now()) }
  }
  const { timer } = workout
  if (command.kind === 'timer-clear' || !timer)
    return { ...workout, timer: null }
  if (command.kind === 'timer-alert')
    return timer.alerted ? workout : { ...workout, timer: { ...timer, alerted: true } }
  if (timer.stoppedAt !== null)
    return workout
  // Stopped inside the lead-in, or within the first second: nothing was timed.
  const now = ctx.now()
  return { ...workout, timer: now - timer.startedAt < 1000 ? null : { ...timer, stoppedAt: now } }
}

export function changeSession(workout: Workout, command: SessionCommand, settings: TrainingSettings, ctx: SessionContext): Workout {
  switch (command.kind) {
    case 'note':
      return { ...workout, note: command.note.slice(0, 4000) }
    case 'rest-adjust':
    case 'rest-alert':
      return changeRest(workout, command, ctx)
    case 'timer-start':
    case 'timer-stop':
    case 'timer-clear':
    case 'timer-alert':
      return changeTimer(workout, command, ctx)
  }
  const move = workout.moves.find(m => m.id === command.moveId)
  if (!move)
    throw ctx.changed()
  const current = activeMove(workout)
  const put = (next: ExerciseOccurrence) => workout.moves.map(m => m.id === move.id ? next : m)
  const base = { ...workout, activeId: current.id }

  switch (command.kind) {
    case 'reorder':
      return { ...base, moves: moveInBlocks(workout.moves, workout.moves.indexOf(move), command.delta) }
    case 'pair':
      return { ...base, moves: joinNext(workout.moves, move, ctx.id()) }
    case 'unpair':
      return { ...base, moves: splitAfter(workout.moves, move, ctx.id()) }
    case 'remove': {
      if (move.sets.length || move.skipped || workout.moves.length === 1)
        throw new Error('Recorded work cannot be removed here.')
      const moves = workout.moves.filter(m => m.id !== move.id)
      if (current.id !== move.id)
        return { ...base, moves }
      const first = moves.find(unfinished) ?? moves[0]!
      return { ...base, activeId: first.id, rest: null, moves: moves.map(m => m.id === first.id ? { ...m, pendingSetId: ctx.id(), done: false } : m) }
    }
    case 'activate':
    case 'next':
      if (command.kind === 'next' && (current.id !== move.id || move.pendingSetId))
        throw ctx.changed()
      return { ...base, activeId: move.id, rest: null, moves: leave(workout, move.id).map(m => m.id === move.id ? { ...m, pendingSetId: m.pendingSetId ?? ctx.id(), done: false } : { ...m, pendingSetId: null }) }
    case 'done':
      return { ...base, rest: null, moves: put({ ...move, pendingSetId: null, done: true }) }
    case 'skip':
      if (!move.pendingSetId)
        throw ctx.changed()
      return { ...base, rest: null, moves: put({ ...move, pendingSetId: null, done: false, skipped: move.skipped + 1, lastSkipped: true }) }
    case 'target':
      return { ...base, moves: put({ ...move, targetSets: command.targetSets, target: command.target }) }
    case 'warmup': {
      const others = move.warmups.filter(w => w.reps !== command.reps || w.loadGrams !== command.loadGrams)
      return { ...base, moves: put({ ...move, warmups: command.done ? [...others, { reps: command.reps, loadGrams: command.loadGrams, loggedAt: ctx.now() }].sort((a, b) => a.loadGrams - b.loadGrams) : others }) }
    }
    case 'reason':
      if (!move.sets.some(s => s.id === command.setId))
        throw ctx.changed()
      return { ...base, moves: put({ ...move, sets: move.sets.map(s => s.id === command.setId ? { ...s, reason: command.reason } : s) }) }
    case 'delete-set':
      if (workout.endedAt === null || !move.sets.some(s => s.id === command.setId) || setCount(workout) <= 1)
        throw new Error('Delete the session to remove its last recorded set.')
      return { ...base, moves: put({ ...move, sets: move.sets.filter(s => s.id !== command.setId) }) }
  }

  if (!validValues(command.actual, move.exercise))
    throw new Error('Check the values for this set.')
  if (command.kind === 'edit') {
    if (!move.sets.some(s => s.id === command.setId))
      throw ctx.changed()
    return { ...base, moves: put({ ...move, sets: move.sets.map(s => s.id === command.setId ? { ...s, actual: command.actual, effort: command.effort === undefined ? s.effort : command.effort } : s) }) }
  }
  const effort = command.effort ?? null
  if (command.kind === 'append')
    return { ...base, moves: put({ ...move, sets: [...move.sets, { id: ctx.id(), actual: command.actual, planned: null, loggedAt: ctx.now(), effort, suggested: null, reason: null }] }) }
  if (move.pendingSetId !== command.setId)
    throw ctx.changed()
  const now = ctx.now()
  const others = blockOf(workout.moves, move).filter(m => m.id !== move.id)
  if (others.some(m => m.sets.some(s => Math.abs(now - s.loggedAt) < DOUBLE_TAP)))
    return workout
  const logged: Workout = {
    ...base,
    rest: { moveId: move.id, startedAt: now, deadline: now + settings.restSeconds * 1000, alerted: false },
    moves: put({ ...move, pendingSetId: null, lastSkipped: false, sets: [...move.sets, { id: command.setId, actual: command.actual, planned: move.target, loggedAt: now, effort, suggested: command.suggested ?? null, reason: null }] }),
  }
  // Inside a round there is no rest: the next move opens straight away.
  const next = nextInGroup(logged, activeMove(logged))
  return next && !next.newRound
    ? { ...logged, rest: null, activeId: next.move.id, moves: logged.moves.map(m => m.id === next.move.id ? { ...m, pendingSetId: ctx.id() } : m) }
    : logged
}
