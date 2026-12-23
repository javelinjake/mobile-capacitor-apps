import type { SavedWorkout } from './library'
import type { ExerciseRef } from './measures'
import type { SetValues, Workout } from './model'
import type { ProgrammeDraft } from './programme'
import { amountStep } from './engine'
import { planRefOf, refOf } from './exercises'
import { tidyGroups } from './groups'
import { isTimed } from './measures'
import { MAX_REPS_TARGET, MAX_SECONDS } from './model'
import { defaultSlot } from './programme'
import { amountOf } from './set-values'

/** Two steps of room above a known amount: 8 reps becomes 8–10, a 30 second hold 30–40 s, 10 minutes 10–12. */
export function rangeFrom(low: number, exercise: ExerciseRef, high = low) {
  const max = isTimed(exercise) ? MAX_SECONDS : MAX_REPS_TARGET
  const min = Math.min(low, max)
  return { min, max: Math.min(max, Math.max(min + 2 * amountStep(exercise), high)) }
}

export function rangeForTarget(target: SetValues | null, exercise: ExerciseRef) {
  if (target)
    return rangeFrom(amountOf(target), exercise)
  const { min, max } = defaultSlot(exercise)
  return { min, max }
}

export function blankDraft(name = 'My programme'): ProgrammeDraft {
  return { name, origin: 'mine', source: null, days: [{ name: 'Day A', slots: [] }], weekdays: [], lighterEvery: null, weeks: null }
}

/** A saved workout becomes one day. Its target reps or time start the range; its target weight is the known starting weight. */
export function draftFromSaved(saved: SavedWorkout): ProgrammeDraft {
  return {
    ...blankDraft(saved.name),
    days: [{
      name: saved.name.slice(0, 60),
      slots: saved.moves.map(m => ({
        exercise: refOf(m.exercise),
        swaps: [],
        sets: Math.min(20, m.targetSets),
        ...rangeForTarget(m.target, m.exercise),
        startGrams: m.target?.loadGrams ?? null,
        group: m.group,
      })),
    }],
  }
}

/** A finished session becomes one day, with the range drawn from what was actually done. History supplies the weights. */
export function draftFromHistory(workout: Workout, name: string): ProgrammeDraft {
  return {
    ...blankDraft(name),
    days: [{
      name: name.slice(0, 60),
      slots: tidyGroups(workout.moves.filter(m => m.sets.length).map((m) => {
        const amounts = m.sets.map(s => amountOf(s.actual))
        return { exercise: planRefOf(m.exercise), swaps: [], sets: Math.min(20, Math.max(1, m.sets.length + m.skipped)), ...rangeFrom(Math.min(...amounts), m.exercise, Math.max(...amounts)), startGrams: null, group: m.group }
      })),
    }],
  }
}
