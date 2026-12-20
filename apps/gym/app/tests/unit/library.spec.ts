import { describe, expect, it } from 'vitest'
import { findExercise, patternOf } from '@/lib/workout/exercises'
import { libraryProgrammes, supportedDays } from '@/lib/workout/library-programmes'
import { LEVELS } from '@/lib/workout/profile'
import { draftFromLibrary, resolveSlot, variantFor } from '@/lib/workout/setup'
import { fixture } from './workout-fixtures'

describe('programme library content', () => {
  it('has six programmes covering three levels, two to five days and the three structures', () => {
    expect(libraryProgrammes).toHaveLength(6)
    expect(new Set(libraryProgrammes.flatMap(p => p.levels))).toEqual(new Set(LEVELS))
    expect(new Set(libraryProgrammes.flatMap(supportedDays))).toEqual(new Set([2, 3, 4, 5]))
    expect(new Set(libraryProgrammes.map(p => p.id)).size).toBe(6)
  })

  it('names only real exercises, with swaps in the same movement family and valid ranges', () => {
    for (const p of libraryProgrammes) {
      for (const day of Object.values(p.variants).flat()) {
        for (const slot of day.slots) {
          const written = findExercise(slot.exercise)
          expect(written, `${p.id}: ${slot.exercise}`).toBeDefined()
          expect(slot.repMin).toBeLessThanOrEqual(slot.repMax)
          for (const swap of slot.swaps) {
            const alt = findExercise(swap)
            expect(alt, `${p.id}: swap ${swap}`).toBeDefined()
            expect(swap).not.toBe(slot.exercise)
            // Core and hinge families mix bridges and raises; the rest stay within their pattern.
            if (!['core', 'hinge'].includes(patternOf(written!.name)) && !(patternOf(written!.name) === 'pull' && alt!.id === 'bodyweight-chin-ups'))
              expect(patternOf(alt!.name), `${slot.exercise} → ${swap}`).toBe(patternOf(written!.name))
          }
        }
      }
    }
  })
})

describe('programme set-up', () => {
  it('swaps for missing kit, keeps the slot, and flags a slot with no alternative', () => {
    const squat = { exercise: 'back-squat', swaps: ['barbell-front-squat', 'dumbbells-goblet-squat', 'bodyweight-squats'], sets: 3, repMin: 6, repMax: 8 }
    expect(resolveSlot(squat, 'gym')).toMatchObject({ exercise: { id: 'back-squat' }, swappedFrom: null })
    expect(resolveSlot(squat, 'dumbbells')).toMatchObject({ exercise: { id: 'dumbbells-goblet-squat' }, swappedFrom: 'Back squat', sets: 3, repMin: 6, swaps: ['back-squat', 'barbell-front-squat', 'bodyweight-squats'] })
    expect(resolveSlot({ exercise: 'dumbbells-lateral-raise', swaps: [], sets: 2, repMin: 12, repMax: 15 }, 'bodyweight')).toMatchObject({ missing: true })
  })

  it('picks the nearest supported variant and starts a library programme that progresses the swapped exercise', async () => {
    const ppl = libraryProgrammes.find(p => p.id === 'push-pull-legs')!
    expect(variantFor(ppl, 4).daysPerWeek).toBe(3)
    const foundations = libraryProgrammes.find(p => p.id === 'foundations')!
    const draft = draftFromLibrary(foundations, { daysPerWeek: 3, kit: 'dumbbells', weekdays: [1, 3, 5], startGrams: { 'dumbbells-goblet-squat': 16_000 } })
    expect(draft).toMatchObject({ origin: 'library', source: { id: 'foundations', version: 1 }, lighterEvery: 4 })
    expect(draft.days).toHaveLength(3)
    expect(draft.days[0]!.slots[0]).toMatchObject({ exercise: { id: 'dumbbells-goblet-squat' }, startGrams: 16_000 })
    const db = fixture()
    let lib = await db.repository().commitLibrary(0, { kind: 'programme-create', draft, activate: true })
    const p = lib.programmes[0]!
    lib = await db.repository().commitLibrary(lib.revision, { kind: 'programme-start', programmeId: p.id, dayId: p.days[0]!.id })
    expect(lib.active!.moves[0]!.prescription).toMatchObject({ slotId: p.days[0]!.slots[0]!.id, suggested: { loadGrams: 15_000 } })
    expect(lib.active!.moves[0]!.prescription!.reason).toMatch(/rounded down/)
    expect(foundations.variants[3]![0]!.slots[0]!.exercise).toBe('back-squat')
  })
})
