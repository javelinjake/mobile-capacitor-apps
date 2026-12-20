import type { SavedWorkout } from './library'
import type { Workout } from './model'
import type { ProgrammeDraft, SlotDraft } from './programme'
import { DEFAULT_SLOT } from './programme'

const RANGE_WIDTH = 2

function exerciseOf(e: { id: string, name: string, equipment: SlotDraft['exercise']['equipment'] }) {
  return { id: e.id, name: e.name, equipment: e.equipment }
}

export function blankDraft(name = 'My programme'): ProgrammeDraft {
  return { name, origin: 'mine', source: null, days: [{ name: 'Day A', slots: [] }], weekdays: [], lighterEvery: null }
}

/** A saved workout becomes one day. Its target reps start the range; its target weight is the known starting weight. */
export function draftFromSaved(saved: SavedWorkout): ProgrammeDraft {
  return {
    ...blankDraft(saved.name),
    days: [{
      name: saved.name.slice(0, 60),
      slots: saved.moves.map(m => ({
        exercise: exerciseOf(m.exercise),
        swaps: [],
        sets: Math.min(20, m.targetSets),
        repMin: m.target?.reps ?? DEFAULT_SLOT.repMin,
        repMax: Math.min(100, (m.target?.reps ?? DEFAULT_SLOT.repMin) + RANGE_WIDTH),
        startGrams: m.target?.loadGrams ?? null,
      })),
    }],
  }
}

/** A finished session becomes one day, with the range drawn from the reps actually done. History supplies the weights. */
export function draftFromHistory(workout: Workout, name: string): ProgrammeDraft {
  return {
    ...blankDraft(name),
    days: [{
      name: name.slice(0, 60),
      slots: workout.moves.filter(m => m.sets.length).map((m) => {
        const reps = m.sets.map(s => s.actual.reps)
        const low = Math.min(...reps)
        return { exercise: exerciseOf(m.exercise), swaps: [], sets: Math.min(20, Math.max(1, m.sets.length + m.skipped)), repMin: low, repMax: Math.min(100, Math.max(low + RANGE_WIDTH, ...reps)), startGrams: null }
      }),
    }],
  }
}
