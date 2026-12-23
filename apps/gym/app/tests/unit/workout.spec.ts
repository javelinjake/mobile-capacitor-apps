import { describe, expect, it } from 'vitest'
import { createWorkoutController } from '@/lib/workout/controller'
import { exercises, findExercise, searchExercises } from '@/lib/workout/exercises'
import { activeMove, setCount } from '@/lib/workout/model'
import { WorkoutChanged } from '@/lib/workout/repository'
import { displaySet, parseSet } from '@/lib/workout/set-values'
import { fixture } from './workout-fixtures'

const bench = exercises[0]!
const pushups = exercises.find(exercise => exercise.id === 'push-up')!
const actual = { reps: 8, loadGrams: 40_000 }

describe('workout repository', () => {
  it('starts empty; selects a lift; saves exactly once despite a simultaneous retry and recovers on reopening', async () => {
    const db = fixture()
    const first = db.repository()
    expect(await first.read()).toBeNull()
    const draft = await first.commit(0, { kind: 'add', exercise: bench })
    const move = activeMove(draft)
    const log = { kind: 'log', moveId: move.id, setId: move.pendingSetId!, actual } as const
    const [saved, retried] = await Promise.all([first.commit(draft.revision, log), db.repository().commit(draft.revision, log)])
    expect(saved).toEqual(retried)
    expect(setCount(saved)).toBe(1)
    expect(activeMove(saved).sets[0]).toMatchObject({ id: log.setId, planned: null, actual })
    expect(await db.repository().read()).toEqual(saved)
    const edited = await db.repository().commit(saved.revision, { ...log, kind: 'edit', actual: { ...actual, reps: 7 } })
    expect(activeMove(edited).sets[0]).toEqual({ ...activeMove(saved).sets[0], actual: { ...actual, reps: 7 } })
    expect(await first.commit(draft.revision, log)).toEqual(edited)
    expect(await db.repository().read()).toEqual(edited)
  })

  it('locks stale commands and supports another set and another exercise without replacing records', async () => {
    const db = fixture()
    const repo = db.repository()
    const draft = await repo.commit(0, { kind: 'add', exercise: bench })
    await expect(repo.commit(0, { kind: 'add', exercise: pushups })).rejects.toBeInstanceOf(WorkoutChanged)
    const move = activeMove(draft)
    await expect(repo.commit(draft.revision, { kind: 'add', exercise: pushups })).rejects.toThrow()
    const saved = await repo.commit(draft.revision, { kind: 'log', moveId: move.id, setId: move.pendingSetId!, actual })
    const next = await repo.commit(saved.revision, { kind: 'next', moveId: move.id })
    await expect(repo.commit(saved.revision, { kind: 'next', moveId: move.id })).rejects.toBeInstanceOf(WorkoutChanged)
    const second = await repo.commit(next.revision, { kind: 'log', moveId: move.id, setId: activeMove(next).pendingSetId!, actual })
    const added = await repo.commit(second.revision, { kind: 'add', exercise: pushups })
    const bodyweight = activeMove(added)
    const command = { kind: 'log', moveId: bodyweight.id, setId: bodyweight.pendingSetId! } as const
    // A push-up may carry extra weight, but it is never a length of time.
    await expect(repo.commit(added.revision, { ...command, actual: { reps: null, loadGrams: null, seconds: 40 } })).rejects.toThrow()
    const finished = await repo.commit(added.revision, { ...command, actual: { reps: 12, loadGrams: null } })
    expect(finished.moves[0]).toEqual(second.moves[0])
    expect(setCount(finished)).toBe(3)
  })

  it('retains the pending ID and approved results after a failed commit', async () => {
    const db = fixture()
    const repo = db.repository()
    const draft = await repo.commit(0, { kind: 'add', exercise: bench })
    const move = activeMove(draft)
    const command = { kind: 'log', moveId: move.id, setId: move.pendingSetId!, actual } as const
    db.failNext()
    await expect(repo.commit(draft.revision, command)).rejects.toThrow('QuotaExceededError')
    expect(await repo.read()).toEqual(draft)
    expect(setCount(await db.repository().commit(draft.revision, command))).toBe(1)
  })

  it.each([{ version: 2, workouts: ['original'] }, null, { version: 1 }])('never resets an unreadable version (%j)', async (raw) => {
    const db = fixture()
    db.seed(raw)
    const repo = db.repository()
    await expect(repo.read()).rejects.toThrow()
    await expect(repo.commit(0, { kind: 'add', exercise: bench })).rejects.toThrow()
    expect(db.raw()).toEqual(raw)
  })

  it('blocks double taps synchronously and exposes a retry after failure', async () => {
    const db = fixture()
    const controller = createWorkoutController(db.repository())
    await controller.load()
    const add = { kind: 'add', exercise: bench } as const
    const pending = controller.commit(add, 0)
    expect(controller.snapshot().saving).toBe(true)
    expect(await controller.commit(add, 0)).toBe(false)
    expect(await pending).toBe(true)
    const draft = controller.snapshot().workout!
    const move = activeMove(draft)
    const log = { kind: 'log', moveId: move.id, setId: move.pendingSetId!, actual } as const
    db.failNext()
    expect(await controller.commit(log, draft.revision)).toBe(false)
    expect(controller.snapshot()).toMatchObject({ saving: false, workout: draft, error: expect.any(String) })
    expect(await controller.commit(log, draft.revision)).toBe(true)
    expect(setCount(controller.snapshot().workout!)).toBe(1)
  })
})

describe('inputs', () => {
  it('searches names and aliases', () => {
    expect(searchExercises('press ups').map(exercise => exercise.id)).toContain('push-up')
    expect(searchExercises('not an exercise')).toEqual([])
  })

  it('keeps kg precise and describes dumbbells per hand', () => {
    const curl = findExercise('dumbbell-curl')!
    expect(parseSet({ reps: '8', kg: '2,125' }, curl)).toEqual({ reps: 8, loadGrams: 2125 })
    expect(displaySet({ reps: 8, loadGrams: 2125 }, curl)).toBe('8 × 2.125 kg each')
    expect(parseSet({ reps: '12', kg: '' }, pushups)).toEqual({ reps: 12, loadGrams: null })
    expect(parseSet({ reps: '1', kg: '0' }, bench)).toEqual({ reps: 1, loadGrams: 0 })
    for (const [reps, load] of [['', '40'], ['2.5', '40'], ['0', '40'], ['8', ''], ['8', '-5'], ['8', '1e3'], ['8', '2.1234']])
      expect(parseSet({ reps, kg: load }, bench)).toBeNull()
  })
})
