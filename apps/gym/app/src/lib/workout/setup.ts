import type { Exercise } from './exercises'
import type { LibraryDay, LibraryProgramme, LibrarySlot } from './library-programmes'
import type { Kit } from './profile'
import type { ProgrammeDraft, SlotDraft } from './programme'
import { findExercise } from './exercises'
import { supportedDays } from './library-programmes'
import { kitAllows } from './profile'

export interface ResolvedSlot extends SlotDraft {
  /** The written exercise this slot was swapped away from for the person's kit, if any. */
  swappedFrom: string | null
  /** No allowed alternative suits the kit: kept as written, and said so. */
  missing: boolean
}

function exerciseRef(e: Exercise) {
  return { id: e.id, name: e.name, equipment: e.equipment }
}

/** Keep the written exercise if the kit allows it, else the first allowed swap. A swap keeps the slot's sets and range. */
export function resolveSlot(slot: LibrarySlot, kit: Kit): ResolvedSlot {
  const written = findExercise(slot.exercise)
  if (!written)
    throw new Error(`Unknown library exercise ${slot.exercise}`)
  const base = { sets: slot.sets, repMin: slot.repMin, repMax: slot.repMax, startGrams: null }
  if (kitAllows(kit, written.equipment))
    return { ...base, exercise: exerciseRef(written), swaps: slot.swaps, swappedFrom: null, missing: false }
  const alternative = slot.swaps.map(id => findExercise(id)).find(e => e && kitAllows(kit, e.equipment))
  if (!alternative)
    return { ...base, exercise: exerciseRef(written), swaps: slot.swaps, swappedFrom: null, missing: true }
  return { ...base, exercise: exerciseRef(alternative), swaps: [written.id, ...slot.swaps.filter(id => id !== alternative.id)], swappedFrom: written.name, missing: false }
}

export function resolveDay(day: LibraryDay, kit: Kit): { name: string, slots: ResolvedSlot[] } {
  return { name: day.name, slots: day.slots.map(slot => resolveSlot(slot, kit)) }
}

export function variantFor(p: LibraryProgramme, daysPerWeek: number) {
  const days = supportedDays(p)
  const chosen = days.includes(daysPerWeek as 2) ? daysPerWeek : days.reduce((a, b) => Math.abs(b - daysPerWeek) < Math.abs(a - daysPerWeek) ? b : a)
  return { daysPerWeek: chosen, days: p.variants[chosen as 2]! }
}

export function daysLabel(days: number[]) {
  return `${days.length > 1 ? `${days.slice(0, -1).join(', ')} or ${days.at(-1)}` : days[0]} days a week`
}

/** The person's copy of a library programme: their variant, their kit and any weights they know, ready to start. */
export function draftFromLibrary(p: LibraryProgramme, answers: { daysPerWeek: number, kit: Kit, weekdays: number[], startGrams: Record<string, number> }): ProgrammeDraft {
  const { days } = variantFor(p, answers.daysPerWeek)
  return {
    name: p.name,
    origin: 'library',
    source: { id: p.id, version: p.version },
    weekdays: answers.weekdays,
    lighterEvery: p.lighterEvery,
    days: days.map((day) => {
      const resolved = resolveDay(day, answers.kit)
      return { name: resolved.name, slots: resolved.slots.map(({ swappedFrom: _from, missing: _missing, ...slot }) => ({ ...slot, startGrams: answers.startGrams[slot.exercise.id] ?? null })) }
    }),
  }
}
