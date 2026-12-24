import type { Exercise } from './exercises'
import type { Library, TrainingSettings } from './library'
import type { Workout } from './model'
import type { ProgrammeCommand } from './programme-commands'
import type { SessionCommand, SessionContext } from './session'
import { planRefOf } from './exercises'
import { tidyGroups } from './groups'
import { readLibrary } from './library'
import { setCount } from './model'
import { completeDay } from './programme'
import { changeProgramme, isProgrammeCommand, resolveExercise } from './programme-commands'
import { addMove, changeSession, finishWorkout, newMove, newWorkout, settle } from './session'

export type WorkoutCommand
  = | { kind: 'add', exercise: Exercise, queue?: boolean, replaceId?: string }
    | { kind: 'finish', note?: string }
    | { kind: 'discard' }
    | { kind: 'delete-history', workoutId: string }
    | { kind: 'save-template', workoutId: string, name: string }
    | { kind: 'repeat' | 'delete-template', templateId: string }
    | { kind: 'repeat-session', workoutId: string }
    | { kind: 'settings', settings: TrainingSettings }
    | { kind: 'favourite', exerciseId: string }
    | { kind: 'restore', library: Library }
    | SessionCommand
    | ProgrammeCommand

/** A finished session as a plan: each exercise with the sets done, or planned if it was never reached, the target it was working to and its superset. */
function templateMoves(workout: Workout) {
  return tidyGroups(workout.moves
    .filter(m => m.sets.length || m.target)
    .map(m => ({ exercise: planRefOf(m.exercise), targetSets: Math.min(99, m.sets.length + m.skipped || m.targetSets), target: m.target ?? m.sets.at(-1)?.actual ?? null, group: m.group })))
}

/** A fresh workout from a plan. It never belongs to a programme, so it cannot move one on. */
function fromTemplate(moves: ReturnType<typeof templateMoves>, lib: Library, ctx: SessionContext) {
  return newWorkout(moves.map((m, i) => ({ ...newMove(m.exercise, !i, ctx), targetSets: m.targetSets, target: m.target, group: m.group })), 'saved-workout', lib.revision + 1, ctx)
}

/** One command applied to the whole library. Pure: ids and the clock come from the context. */
export function changeLibrary(lib: Library, command: WorkoutCommand, ctx: SessionContext): Library {
  if (isProgrammeCommand(command))
    return changeProgramme(lib, command, ctx)
  const { active } = lib
  switch (command.kind) {
    case 'restore':
      return readLibrary(command.library)
    case 'settings':
      return { ...lib, settings: command.settings }
    case 'favourite':
      return { ...lib, favourites: lib.favourites.includes(command.exerciseId) ? lib.favourites.filter(e => e !== command.exerciseId) : [...lib.favourites, command.exerciseId] }
    case 'delete-template':
      return { ...lib, saved: lib.saved.filter(t => t.id !== command.templateId) }
    case 'delete-history':
      return { ...lib, history: lib.history.filter(w => w.id !== command.workoutId) }
    case 'discard':
      if (!active || setCount(active))
        throw new Error('Only empty workouts may be discarded.')
      return { ...lib, active: null }
    case 'repeat': {
      const template = lib.saved.find(t => t.id === command.templateId)
      if (!template || active)
        throw ctx.changed()
      return { ...lib, active: fromTemplate(template.moves, lib, ctx) }
    }
    case 'repeat-session': {
      const workout = lib.history.find(w => w.id === command.workoutId)
      if (!workout || active)
        throw ctx.changed()
      return { ...lib, active: fromTemplate(templateMoves(workout), lib, ctx) }
    }
    case 'save-template': {
      const workout = lib.history.find(w => w.id === command.workoutId)
      if (!workout || !command.name.trim())
        throw new Error('Choose a name.')
      return { ...lib, saved: [...lib.saved, { id: ctx.id(), name: command.name.trim(), moves: templateMoves(workout) }] }
    }
    case 'add': {
      const { exercise, custom } = resolveExercise(lib, command.exercise, ctx.id)
      const next = active ? settle(addMove(active, exercise, command, ctx)) : newWorkout([newMove(exercise, true, ctx)], 'quick-log', lib.revision + 1, ctx)
      return { ...lib, custom, active: next }
    }
    case 'finish': {
      if (!active)
        throw ctx.changed()
      const { scheduled } = active
      // Only the session started for a programme day advances that programme, once, in this same transaction.
      const programmes = scheduled ? lib.programmes.map(p => p.id === scheduled.programmeId ? completeDay(p, scheduled) : p) : lib.programmes
      return { ...lib, active: null, history: [...lib.history, finishWorkout(active, command.note, ctx)], programmes }
    }
  }
  const workoutId = 'workoutId' in command ? command.workoutId : undefined
  const workout = workoutId ? lib.history.find(w => w.id === workoutId) ?? (active?.id === workoutId ? active : null) : active
  if (!workout)
    throw ctx.changed()
  const next = settle(changeSession(workout, command, lib.settings, ctx))
  return next.id === active?.id ? { ...lib, active: next } : { ...lib, history: lib.history.map(old => old.id === next.id ? next : old) }
}
