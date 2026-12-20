import type { AtomicStorage } from '@ld/offline'
import type { Exercise } from './exercises'
import type { Library, TrainingSettings } from './library'
import type { Effort, ExerciseOccurrence, SetValues, Workout } from './model'
import type { CommandContext, ProgrammeCommand } from './programme-commands'
import { createAtomicIdbStorage } from '@ld/offline'
import { readLibrary } from './library'
import { activeMove, setCount, validValues } from './model'
import { completeDay } from './programme'
import { changeProgramme, resolveExercise } from './programme-commands'

export const WORKOUT_KEY = 'active-workout'
type Command
  = | { kind: 'add', exercise: Exercise, queue?: boolean, replaceId?: string }
    | { kind: 'next' | 'activate' | 'done' | 'skip' | 'remove', moveId: string }
    | { kind: 'reorder', moveId: string, delta: number }
    | { kind: 'target', moveId: string, targetSets: number, target: SetValues | null }
    | { kind: 'log' | 'edit', moveId: string, setId: string, actual: SetValues, workoutId?: string, effort?: Effort | null, suggested?: SetValues | null }
    | { kind: 'append', workoutId: string, moveId: string, actual: SetValues, effort?: Effort | null }
    | { kind: 'delete-set', workoutId: string, moveId: string, setId: string }
    | { kind: 'rest-adjust', seconds: number }
    | { kind: 'rest-alert' }
    | { kind: 'finish', note?: string }
    | { kind: 'discard' }
    | { kind: 'note', workoutId: string, note: string }
    | { kind: 'delete-history', workoutId: string }
    | { kind: 'save-template', workoutId: string, name: string }
    | { kind: 'repeat' | 'delete-template', templateId: string }
    | { kind: 'settings', settings: TrainingSettings }
    | { kind: 'favourite', exerciseId: string }
    | { kind: 'restore', library: Library }
    | ProgrammeCommand

export type WorkoutCommand = Command
export interface WorkoutRepository {
  read: () => Promise<Workout | null>
  commit: (expectedRevision: number, command: Command) => Promise<Workout>
  readLibrary: () => Promise<Library>
  commitLibrary: (expectedRevision: number, command: Command) => Promise<Library>
}
export class WorkoutChanged extends Error {
  constructor() {
    super('This workout changed in another window. Reload the saved workout before continuing.')
  }
}

export function createWorkoutRepository(storage: AtomicStorage, { id, now }: { id: () => string, now: () => number }): WorkoutRepository {
  const read = async () => readLibrary(await storage.read(WORKOUT_KEY))
  function makeMove(exercise: Exercise, pending: boolean): ExerciseOccurrence {
    const { id: exerciseId, name, equipment } = exercise
    return { id: id(), exercise: { id: exerciseId, name, equipment }, sets: [], pendingSetId: pending ? id() : null, targetSets: 3, target: null, skipped: 0, done: false, lastSkipped: false, prescription: null }
  }
  function newWorkout(moves: ExerciseOccurrence[], source: Workout['source'], revision: number): Workout {
    return { version: 1, revision, id: id(), source, scheduled: null, startedAt: now(), moves, activeId: moves[0]!.id, endedAt: null, note: '', rest: null }
  }
  const ctx: CommandContext = { id, now, makeMove, newWorkout, changed: () => new WorkoutChanged() }

  function change(lib: Library, command: Command): Library {
    const active = lib.active
    if (command.kind.startsWith('programme-') || command.kind === 'start-day' || command.kind === 'save-draft' || command.kind === 'profile')
      return changeProgramme(lib, command as ProgrammeCommand, ctx)
    if (command.kind === 'restore')
      return readLibrary(command.library)
    if (command.kind === 'settings')
      return { ...lib, settings: command.settings }
    if (command.kind === 'favourite')
      return { ...lib, favourites: lib.favourites.includes(command.exerciseId) ? lib.favourites.filter(e => e !== command.exerciseId) : [...lib.favourites, command.exerciseId] }
    if (command.kind === 'delete-template')
      return { ...lib, saved: lib.saved.filter(t => t.id !== command.templateId) }
    if (command.kind === 'delete-history')
      return { ...lib, history: lib.history.filter(w => w.id !== command.workoutId) }
    if (command.kind === 'discard') {
      if (!active || setCount(active))
        throw new Error('Only empty workouts may be discarded.')
      return { ...lib, active: null }
    }
    if (command.kind === 'repeat') {
      const t = lib.saved.find(t => t.id === command.templateId)
      if (!t || active)
        throw new WorkoutChanged()
      return { ...lib, active: newWorkout(t.moves.map((m, i) => ({ ...makeMove(m.exercise, !i), targetSets: m.targetSets, target: m.target })), 'saved-workout', lib.revision + 1) }
    }
    if (command.kind === 'save-template') {
      const w = lib.history.find(w => w.id === command.workoutId)
      if (!w || !command.name.trim())
        throw new Error('Choose a name.')
      return { ...lib, saved: [...lib.saved, { id: id(), name: command.name.trim(), moves: w.moves.filter(m => m.sets.length || m.target).map(m => ({ exercise: { ...m.exercise, aliases: [] }, targetSets: Math.min(99, Math.max(1, m.sets.length + m.skipped)), target: m.target ?? m.sets.at(-1)?.actual ?? null })) }] }
    }
    if (command.kind === 'add') {
      const { exercise, custom } = resolveExercise(lib, command.exercise, id)
      if (!active)
        return { ...lib, custom, active: newWorkout([makeMove(exercise, true)], 'quick-log', lib.revision + 1) }
      if (!command.queue && !command.replaceId && activeMove(active).pendingSetId)
        throw new Error('Log the open set before adding another exercise.')
      const move = makeMove(exercise, !command.queue)
      let moves = [...active.moves.map(m => !command.queue && m.id === activeMove(active).id && m.sets.length + m.skipped >= m.targetSets ? { ...m, done: true } : m), move]
      if (command.replaceId) {
        const old = active.moves.find(m => m.id === command.replaceId)
        if (!old)
          throw new WorkoutChanged()
        const index = active.moves.indexOf(old)
        // Only the remaining targets move across. Recorded work stays under the exercise it was done on.
        const replacement = { ...move, pendingSetId: activeMove(active).id === old.id ? id() : null, targetSets: Math.max(1, old.targetSets - old.sets.length - old.skipped), target: old.prescription ? null : old.target, prescription: old.prescription && { ...old.prescription, suggested: null, reason: 'Swapped in: no suggestion until it has history.' } }
        moves = [...active.moves]
        moves.splice(index, 1, ...(old.sets.length || old.skipped ? [{ ...old, pendingSetId: null, done: true }] : []), replacement)
        return { ...lib, custom, active: { ...active, moves, activeId: activeMove(active).id === old.id ? replacement.id : activeMove(active).id, rest: active.rest?.moveId === old.id ? null : active.rest } }
      }
      return { ...lib, custom, active: { ...active, moves, activeId: command.queue ? activeMove(active).id : move.id, rest: command.queue ? active.rest : null } }
    }
    const workoutId = 'workoutId' in command ? command.workoutId : undefined
    const workout = workoutId ? lib.history.find(w => w.id === workoutId) ?? (active?.id === workoutId ? active : null) : active
    if (!workout)
      throw new WorkoutChanged()
    function update(w: Workout): Library {
      return w.id === active?.id ? { ...lib, active: w } : { ...lib, history: lib.history.map(old => old.id === w.id ? w : old) }
    }
    if (command.kind === 'note')
      return update({ ...workout, note: command.note.slice(0, 4000) })
    if (command.kind === 'finish') {
      if (!setCount(workout))
        throw new Error('Log at least one set.')
      const finished = { ...workout, endedAt: Math.max(now(), workout.startedAt), rest: null, note: command.note === undefined ? workout.note : command.note.slice(0, 4000), moves: workout.moves.map(m => ({ ...m, pendingSetId: null })) }
      // Only the session started for a programme day advances that programme, once, in this same transaction.
      const scheduled = workout.scheduled
      const programmes = scheduled ? lib.programmes.map(p => p.id === scheduled.programmeId ? completeDay(p, scheduled) : p) : lib.programmes
      return { ...lib, active: null, history: [...lib.history, finished], programmes }
    }
    if (command.kind === 'rest-adjust' || command.kind === 'rest-alert') {
      if (!workout.rest)
        throw new WorkoutChanged()
      const rest = workout.rest
      if (command.kind === 'rest-alert' && rest.alerted)
        return lib
      return update({ ...workout, rest: command.kind === 'rest-alert' ? { ...rest, alerted: true } : { ...rest, deadline: Math.max(rest.startedAt, now(), Math.min(now() + 3600000, rest.deadline + command.seconds * 1000)), alerted: rest.alerted } })
    }
    if (!('moveId' in command))
      throw new WorkoutChanged()
    const move = workout.moves.find(m => m.id === command.moveId)
    if (!move)
      throw new WorkoutChanged()
    let moves = [...workout.moves]
    let next = { ...workout, activeId: activeMove(workout).id }
    const index = moves.indexOf(move)
    if (command.kind === 'delete-set') {
      if (workout.endedAt === null || !move.sets.some(s => s.id === command.setId) || setCount(workout) <= 1)
        throw new Error('Delete the session to remove its last recorded set.')
      moves[index] = { ...move, sets: move.sets.filter(s => s.id !== command.setId) }
    }
    else if (command.kind === 'reorder') {
      const to = index + command.delta
      if (to >= 0 && to < moves.length) {
        moves.splice(index, 1)
        moves.splice(to, 0, move)
      }
    }
    else if (command.kind === 'remove') {
      if (move.sets.length || move.skipped || moves.length === 1)
        throw new Error('Recorded work cannot be removed here.')
      moves = moves.filter(m => m.id !== move.id)
      if (activeMove(workout).id === move.id) {
        const replacement = moves[0]!
        next.activeId = replacement.id
        next.rest = null
        moves = moves.map(m => m.id === replacement.id ? { ...m, pendingSetId: id(), done: false } : m)
      }
    }
    else if (command.kind === 'activate' || command.kind === 'next') {
      if (command.kind === 'next' && (activeMove(workout).id !== move.id || move.pendingSetId))
        throw new WorkoutChanged()
      next = { ...next, activeId: move.id, rest: null }
      moves = moves.map(m => ({ ...m, pendingSetId: m.id === move.id ? m.pendingSetId ?? id() : null, done: m.id === move.id ? false : m.done || (m.id === activeMove(workout).id && m.sets.length + m.skipped >= m.targetSets) }))
    }
    else if (command.kind === 'done' || command.kind === 'skip') {
      if (command.kind === 'skip' && !move.pendingSetId)
        throw new WorkoutChanged()
      const skipped = move.skipped + (command.kind === 'skip' ? 1 : 0)
      moves[index] = { ...move, pendingSetId: null, done: command.kind === 'done', skipped, lastSkipped: command.kind === 'skip' || move.lastSkipped }
      next.rest = null
    }
    else if (command.kind === 'target') {
      moves[index] = { ...move, targetSets: command.targetSets, target: command.target }
    }
    else if (command.kind === 'log' || command.kind === 'edit' || command.kind === 'append') {
      if (!validValues(command.actual, move))
        throw new Error('Check reps and load.')
      const effort = command.effort ?? null
      if (command.kind === 'edit') {
        if (!move.sets.some(s => s.id === command.setId))
          throw new WorkoutChanged()
        moves[index] = { ...move, sets: move.sets.map(s => s.id === command.setId ? { ...s, actual: command.actual, effort: command.effort === undefined ? s.effort : effort } : s) }
      }
      else {
        if (command.kind === 'log' && move.pendingSetId !== command.setId)
          throw new WorkoutChanged()
        const suggested = command.kind === 'log' ? command.suggested ?? null : null
        moves[index] = { ...move, pendingSetId: null, lastSkipped: false, sets: [...move.sets, { id: command.kind === 'log' ? command.setId : id(), actual: command.actual, planned: command.kind === 'log' ? move.target : null, loggedAt: now(), effort, suggested }] }
        if (command.kind === 'log')
          next.rest = { moveId: move.id, startedAt: now(), deadline: now() + lib.settings.restSeconds * 1000, alerted: false }
      }
    }
    return update({ ...next, moves })
  }
  async function commitLibrary(expectedRevision: number, command: Command) {
    return storage.change(WORKOUT_KEY, (raw) => {
      const lib = readLibrary(raw)
      if (command.kind === 'log' && [...lib.history, ...(lib.active ? [lib.active] : [])].some(w => w.moves.some(m => m.id === command.moveId && m.sets.some(s => s.id === command.setId))))
        return lib
      if (lib.revision !== expectedRevision)
        throw new WorkoutChanged()
      const next = change(lib, command)
      const revision = lib.revision + 1
      return readLibrary({ ...next, revision, active: next.active && { ...next.active, revision } })
    })
  }
  return { read: async () => (await read()).active, readLibrary: read, commit: async (revision, command) => (await commitLibrary(revision, command)).active!, commitLibrary }
}

export const workoutRepository = createWorkoutRepository(createAtomicIdbStorage('gym-training', 'workouts'), { id: () => Array.from(globalThis.crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, '0')).join(''), now: () => Date.now() })
