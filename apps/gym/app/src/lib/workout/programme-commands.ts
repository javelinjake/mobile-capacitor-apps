import type { Exercise } from './exercises'
import type { Library } from './library'
import type { ExerciseOccurrence, Workout } from './model'
import type { Profile } from './profile'
import type { Day, DayDraft, Programme, ProgrammeDraft, Slot, SlotDraft } from './programme'
import { suggestStart } from './engine'
import { findExercise } from './exercises'
import { bringForward, DEFAULT_SLOT, isLighterWeek, withDays } from './programme'

export type ProgrammeCommand
  = | { kind: 'programme-create', draft: ProgrammeDraft, activate?: boolean }
    | { kind: 'programme-update', programmeId: string, patch: Partial<Pick<Programme, 'name' | 'weekdays' | 'paused' | 'lighterEvery'>> }
    | { kind: 'programme-activate' | 'programme-delete' | 'programme-own', programmeId: string }
    | { kind: 'programme-day-add', programmeId: string, name: string }
    | { kind: 'programme-day-rename', programmeId: string, dayId: string, name: string }
    | { kind: 'programme-day-remove', programmeId: string, dayId: string }
    | { kind: 'programme-bring-forward', programmeId: string, dayId: string }
    | { kind: 'programme-day-move', programmeId: string, dayId: string, delta: number }
    | { kind: 'programme-slot-add', programmeId: string, dayId: string, exercise: Exercise }
    | { kind: 'programme-slot-update', programmeId: string, dayId: string, slotId: string, sets: number, repMin: number, repMax: number }
    | { kind: 'programme-slot-remove', programmeId: string, dayId: string, slotId: string }
    | { kind: 'programme-slot-move', programmeId: string, dayId: string, slotId: string, delta: number }
    | { kind: 'programme-slot-swap', programmeId: string, dayId: string, slotId: string, exerciseId: string }
    | { kind: 'programme-start', programmeId: string, dayId: string, short?: boolean }
    | { kind: 'start-day', day: DayDraft }
    | { kind: 'save-draft', name: string, day: DayDraft }
    | { kind: 'profile', profile: Profile }

export interface CommandContext {
  id: () => string
  now: () => number
  makeMove: (exercise: Exercise, pending: boolean) => ExerciseOccurrence
  newWorkout: (moves: ExerciseOccurrence[], source: Workout['source'], revision: number) => Workout
  changed: () => Error
}

const STRUCTURE = new Set(['programme-day-add', 'programme-day-rename', 'programme-day-remove', 'programme-day-move', 'programme-slot-add', 'programme-slot-update', 'programme-slot-remove', 'programme-slot-move'])

/** A new custom exercise, or the catalogue one. Shared with quick log so both paths validate names the same way. */
export function resolveExercise(lib: Library, exercise: Exercise, id: () => string) {
  if (exercise.id !== 'new-custom')
    return { exercise, custom: lib.custom }
  const name = exercise.name.trim()
  if (!name)
    throw new Error('Name required.')
  if (lib.custom.some(e => e.name.toLowerCase() === name.toLowerCase() && e.equipment === exercise.equipment))
    throw new Error('Exercise already exists.')
  const created = { ...exercise, id: id(), name }
  return { exercise: created, custom: [...lib.custom, created] }
}

function move<T>(list: T[], index: number, delta: number) {
  const to = index + delta
  if (index < 0 || to < 0 || to >= list.length)
    return list
  const next = [...list]
  const [item] = next.splice(index, 1)
  next.splice(to, 0, item!)
  return next
}

function validRange(sets: number, repMin: number, repMax: number) {
  return [sets, repMin, repMax].every(Number.isInteger) && sets >= 1 && sets <= 20 && repMin >= 1 && repMax <= 100 && repMin <= repMax
}

/** Planned moves with the engine's first-set suggestion as each target, and the reason kept with it. */
export function movesFromSlots(lib: Library, slots: (SlotDraft & { id?: string })[], ctx: CommandContext, lighter = false): ExerciseOccurrence[] {
  return slots.map((s, i) => {
    const suggestion = suggestStart({ history: lib.history, exercise: s.exercise, range: s, startGrams: s.startGrams, settings: lib.settings, now: ctx.now(), lighter })
    return {
      ...ctx.makeMove({ ...s.exercise, aliases: [] }, i === 0),
      targetSets: s.sets,
      target: suggestion.values,
      prescription: { slotId: s.id ?? null, repMin: s.repMin, repMax: s.repMax, reason: suggestion.reason, suggested: suggestion.values },
    }
  })
}

/** Short on time: the first four slots, one set fewer each (never below two). */
export function shortened<T extends { sets: number }>(slots: T[]): T[] {
  return slots.slice(0, 4).map(s => ({ ...s, sets: Math.min(s.sets, Math.max(2, s.sets - 1)) }))
}

export function changeProgramme(lib: Library, command: ProgrammeCommand, ctx: CommandContext): Library {
  if (command.kind === 'profile')
    return { ...lib, profile: command.profile }
  if (command.kind === 'programme-create') {
    const days: Day[] = command.draft.days.map(d => ({ id: ctx.id(), name: d.name.slice(0, 60) || 'Day', slots: d.slots.map(s => ({ ...s, id: ctx.id() })) }))
    if (!days.length)
      throw new Error('A programme needs at least one day.')
    const programme: Programme = { id: ctx.id(), name: command.draft.name.trim().slice(0, 120) || 'My programme', origin: command.draft.origin, source: command.draft.source, days, weekdays: [...new Set(command.draft.weekdays)].sort(), queue: days.map(d => d.id), cycle: 0, paused: false, lighterEvery: command.draft.lighterEvery, createdAt: ctx.now() }
    return { ...lib, programmes: [...lib.programmes, programme], activeProgrammeId: command.activate || !lib.activeProgrammeId ? programme.id : lib.activeProgrammeId }
  }
  if (command.kind === 'start-day' || command.kind === 'save-draft') {
    if (!command.day.slots.length)
      throw new Error('Choose at least one exercise.')
    const moves = movesFromSlots(lib, command.day.slots, ctx)
    if (command.kind === 'save-draft') {
      const name = command.name.trim()
      if (!name)
        throw new Error('Choose a name.')
      return { ...lib, saved: [...lib.saved, { id: ctx.id(), name: name.slice(0, 120), moves: moves.map(m => ({ exercise: { ...m.exercise, aliases: [] }, targetSets: m.targetSets, target: m.target })) }] }
    }
    if (lib.active)
      throw ctx.changed()
    return { ...lib, active: ctx.newWorkout(moves, 'finder', lib.revision + 1) }
  }

  const programme = lib.programmes.find(p => p.id === command.programmeId)
  if (!programme)
    throw ctx.changed()
  if (STRUCTURE.has(command.kind) && programme.origin === 'library')
    throw new Error('Make your own copy before changing the structure of a library programme.')
  const save = (p: Programme): Library => ({ ...lib, programmes: lib.programmes.map(old => old.id === p.id ? p : old) })

  switch (command.kind) {
    case 'programme-update': {
      const { name, weekdays, paused, lighterEvery } = command.patch
      if (name !== undefined && !name.trim())
        throw new Error('Choose a name.')
      return save({
        ...programme,
        ...(name !== undefined && { name: name.trim().slice(0, 120) }),
        ...(weekdays !== undefined && { weekdays: [...new Set(weekdays)].sort() }),
        ...(paused !== undefined && { paused }),
        ...(lighterEvery !== undefined && { lighterEvery }),
      })
    }
    case 'programme-activate':
      return { ...lib, activeProgrammeId: programme.id, programmes: lib.programmes.map(p => p.id === programme.id ? { ...p, paused: false } : p) }
    case 'programme-delete':
      // Finished and active sessions keep their own snapshot of the plan; only the plan goes.
      return { ...lib, programmes: lib.programmes.filter(p => p.id !== programme.id), activeProgrammeId: lib.activeProgrammeId === programme.id ? null : lib.activeProgrammeId }
    case 'programme-own':
      return save({ ...programme, origin: 'mine', name: programme.origin === 'library' ? `${programme.name} (my copy)`.slice(0, 120) : programme.name })
    case 'programme-bring-forward':
      return save(bringForward(programme, command.dayId))
    case 'programme-day-add':
      return save(withDays(programme, [...programme.days, { id: ctx.id(), name: command.name.trim().slice(0, 60) || `Day ${programme.days.length + 1}`, slots: [] }]))
    case 'programme-start': {
      if (lib.active)
        throw ctx.changed()
      const dayToRun = programme.days.find(d => d.id === command.dayId)
      if (!dayToRun?.slots.length)
        throw new Error('Add an exercise to this day first.')
      const slots = command.short ? shortened(dayToRun.slots) : dayToRun.slots
      const workout = ctx.newWorkout(movesFromSlots(lib, slots, ctx, isLighterWeek(programme)), 'programme', lib.revision + 1)
      return { ...lib, active: { ...workout, scheduled: { programmeId: programme.id, dayId: dayToRun.id, cycle: programme.cycle } } }
    }
  }

  const day = programme.days.find(d => d.id === command.dayId)
  if (!day)
    throw ctx.changed()
  const saveDay = (d: Day | null) => save(withDays(programme, d ? programme.days.map(old => old.id === d.id ? d : old) : programme.days.filter(old => old.id !== day.id)))
  switch (command.kind) {
    case 'programme-day-rename':
      if (!command.name.trim())
        throw new Error('Choose a name.')
      return saveDay({ ...day, name: command.name.trim().slice(0, 60) })
    case 'programme-day-remove':
      if (programme.days.length === 1)
        throw new Error('A programme needs at least one day.')
      return saveDay(null)
    case 'programme-day-move':
      return save({ ...programme, days: move(programme.days, programme.days.indexOf(day), command.delta) })
    case 'programme-slot-add': {
      const { exercise, custom } = resolveExercise(lib, command.exercise, ctx.id)
      const slot: Slot = { id: ctx.id(), exercise: { id: exercise.id, name: exercise.name, equipment: exercise.equipment }, swaps: [], ...DEFAULT_SLOT, startGrams: null }
      return { ...saveDay({ ...day, slots: [...day.slots, slot] }), custom }
    }
  }

  const slot = day.slots.find(s => s.id === command.slotId)
  if (!slot)
    throw ctx.changed()
  switch (command.kind) {
    case 'programme-slot-update':
      if (!validRange(command.sets, command.repMin, command.repMax))
        throw new Error('Sets from 1 to 20, and a rep range from low to high.')
      return saveDay({ ...day, slots: day.slots.map(s => s.id === slot.id ? { ...s, sets: command.sets, repMin: command.repMin, repMax: command.repMax } : s) })
    case 'programme-slot-remove':
      return saveDay({ ...day, slots: day.slots.filter(s => s.id !== slot.id) })
    case 'programme-slot-move':
      return saveDay({ ...day, slots: move(day.slots, day.slots.indexOf(slot), command.delta) })
    case 'programme-slot-swap': {
      // A swap keeps the slot: its sets, range and identity. Progression follows the exercise actually used.
      const exercise = findExercise(command.exerciseId, lib.custom)
      if (!exercise || (programme.origin === 'library' && !slot.swaps.includes(exercise.id) && exercise.id !== slot.exercise.id))
        throw new Error('That exercise is not an allowed swap here.')
      const swaps = [...new Set([slot.exercise.id, ...slot.swaps])].filter(e => e !== exercise.id)
      return saveDay({ ...day, slots: day.slots.map(s => s.id === slot.id ? { ...s, exercise: { id: exercise.id, name: exercise.name, equipment: exercise.equipment }, swaps, startGrams: null } : s) })
    }
  }
}
