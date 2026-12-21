import { describe, expect, it } from 'vitest'
import { exercises } from '@/lib/workout/exercises'
import { backupFromText, defaultSettings, lastActual, volume } from '@/lib/workout/library'
import { activeMove, setCount } from '@/lib/workout/model'
import { platePlan } from '@/lib/workout/plates'
import { fixture } from './workout-fixtures'

describe('plate layout', () => {
  it('finds exact, smaller-bar and impossible loads without rounding the recorded weight', () => {
    expect(platePlan(40_000, defaultSettings)).toEqual({ exact: true, total: 40_000, plates: [10_000] })
    expect(platePlan(25_000, { ...defaultSettings, bar: 10_000 })).toEqual({ exact: true, total: 25_000, plates: [5000, 2500] })
    expect(platePlan(22_000, defaultSettings)).toMatchObject({ exact: false, total: 22_500 })
    expect(platePlan(10_000, defaultSettings)).toMatchObject({ exact: false, total: 20_000 })
    expect(platePlan(24_000, { ...defaultSettings, plates: [{ grams: 2500, pairs: 0 }] })).toEqual({ exact: false, total: 20_000, plates: [] })
  })
})

describe('quick log completion', () => {
  it('keeps rest deadlines, stable position and completed work on plan edits', async () => {
    const db = fixture()
    const repo = db.repository()
    let lib = await repo.commitLibrary(0, { kind: 'add', exercise: exercises[0]! })
    const move = activeMove(lib.active!)
    lib = await repo.commitLibrary(lib.revision, { kind: 'log', moveId: move.id, setId: move.pendingSetId!, actual: { reps: 8, loadGrams: 40_000 } })
    const rest = lib.active!.rest!
    expect(rest.deadline - rest.startedAt).toBe(90_000)
    db.advance(20_000)
    lib = await repo.commitLibrary(lib.revision, { kind: 'rest-adjust', seconds: -15 })
    expect(lib.active!.rest!.deadline).toBe(rest.deadline - 15_000)
    lib = await repo.commitLibrary(lib.revision, { kind: 'add', exercise: exercises[1]!, queue: true })
    lib = await repo.commitLibrary(lib.revision, { kind: 'reorder', moveId: move.id, delta: 1 })
    expect(activeMove(lib.active!).id).toBe(move.id)
    expect(lib.active!.rest!.deadline).toBe(rest.deadline - 15_000)
    lib = await repo.commitLibrary(lib.revision, { kind: 'add', exercise: exercises[2]!, replaceId: move.id, queue: true })
    expect(lib.active!.moves.find(m => m.id === move.id)?.sets).toHaveLength(1)
    expect(activeMove(lib.active!).exercise.id).toBe(exercises[2]!.id)
    const replacement = activeMove(lib.active!)
    lib = await repo.commitLibrary(lib.revision, { kind: 'skip', moveId: replacement.id })
    expect(activeMove(lib.active!).skipped).toBe(1)
    expect(await db.repository().readLibrary()).toEqual(lib)
  })

  it('finishes once, corrects the sample volume, saves reusable targets, restores and repeats', async () => {
    const db = fixture()
    const repo = db.repository()
    let lib = await repo.readLibrary()
    for (const [exerciseId, reps, loadGrams] of [
      ['bench-press', [8, 8, 7], 40_000],
      ['overhead-press', [10, 10, 10], 25_000],
      ['push-up', [12, 12, 10], null],
      ['dip', [10, 9, 8], null],
    ] as const) {
      lib = await repo.commitLibrary(lib.revision, { kind: 'add', exercise: exercises.find(e => e.id === exerciseId)! })
      for (const [i, rep] of reps.entries()) {
        if (i)
          lib = await repo.commitLibrary(lib.revision, { kind: 'next', moveId: activeMove(lib.active!).id })
        const move = activeMove(lib.active!)
        lib = await repo.commitLibrary(lib.revision, { kind: 'log', moveId: move.id, setId: move.pendingSetId!, actual: { reps: rep, loadGrams } })
      }
    }
    db.advance(44 * 60_000)
    const revision = lib.revision
    lib = await repo.commitLibrary(revision, { kind: 'finish' })
    expect(lib.active).toBeNull()
    await expect(repo.commitLibrary(revision, { kind: 'finish' })).rejects.toThrow()
    const w = lib.history[0]!
    expect(setCount(w)).toBe(12)
    expect(volume(w)).toBe(1670)
    expect(w.endedAt! - w.startedAt).toBe(44 * 60_000)
    lib = await repo.commitLibrary(lib.revision, { kind: 'edit', workoutId: w.id, moveId: w.moves[0]!.id, setId: w.moves[0]!.sets[2]!.id, actual: { reps: 8, loadGrams: 40_000 } })
    expect(volume(lib.history[0]!)).toBe(1710)
    expect(lastActual(lib, 'bench-press')?.reps).toBe(8)
    lib = await repo.commitLibrary(lib.revision, { kind: 'save-template', workoutId: w.id, name: 'Push day' })
    const backup = backupFromText(JSON.stringify(lib))
    expect(backup).toEqual(lib)
    expect(() => backupFromText(JSON.stringify({ ...lib, history: [w, w] }))).toThrow()
    const newDb = fixture()
    const restored = await newDb.repository().commitLibrary(0, { kind: 'restore', library: backup })
    expect(restored.history).toEqual(lib.history)
    lib = await repo.commitLibrary(lib.revision, { kind: 'repeat', templateId: lib.saved[0]!.id })
    expect(lib.active!.id).not.toBe(w.id)
    expect(setCount(lib.active!)).toBe(0)
    expect(lib.active!.moves[0]!.target).toEqual({ reps: 8, loadGrams: 40_000 })
    expect(lib.history[0]!.moves[0]!.sets).toHaveLength(3)
  })
})
