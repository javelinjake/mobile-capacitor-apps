import type { Workout } from '@/lib/workout/model'
import { describe, expect, it } from 'vitest'
import { suggestStart } from '@/lib/workout/engine'
import { findExercise, refOf } from '@/lib/workout/exercises'
import { defaultSettings, sessionTotals, volume } from '@/lib/workout/library'
import { platePlan } from '@/lib/workout/plates'
import { exerciseProgress } from '@/lib/workout/progress'
import { personalBests } from '@/lib/workout/records'
import { wantsWarmup, warmupList, warmupPlan } from '@/lib/workout/warmups'
import { fixture } from './workout-fixtures'

const find = (id: string) => findExercise(id)!
const plan = (kg: number, settings = defaultSettings) => warmupPlan(kg * 1000, settings).map(w => [w.reps, w.loadGrams / 1000])

describe('warm-up sets', () => {
  it('climbs from the bar to just under the work, with fewer reps each time', () => {
    expect(plan(100)).toEqual([[8, 20], [5, 50], [3, 70], [2, 85]])
    expect(plan(60)).toEqual([[8, 20], [5, 30], [3, 40], [2, 50]])
  })

  it('leaves out steps that would repeat, and asks for none at a light weight', () => {
    expect(plan(40)).toEqual([[8, 20], [3, 27.5], [2, 32.5]])
    expect(plan(27.5)).toEqual([])
    expect(plan(20)).toEqual([])
  })

  it('only ever uses plates the person has', () => {
    const settings = { ...defaultSettings, plates: [{ grams: 20_000, pairs: 2 }, { grams: 5000, pairs: 1 }] }
    const steps = warmupPlan(100_000, settings)
    expect(steps.every(s => platePlan(s.loadGrams, settings).exact)).toBe(true)
    expect(steps.map(s => s.loadGrams / 1000)).toEqual([20, 30, 70])
    expect(plan(60, { ...defaultSettings, plates: [] })).toEqual([[8, 20]])
  })

  it('is offered once, before the first set of the first barbell lift', async () => {
    const f = fixture()
    const repo = f.repository()
    let lib = await repo.commitLibrary(0, { kind: 'add', exercise: find('dumbbell-press') })
    lib = await repo.commitLibrary(lib.revision, { kind: 'add', exercise: find('back-squat'), queue: true })
    lib = await repo.commitLibrary(lib.revision, { kind: 'add', exercise: find('bench-press'), queue: true })
    const wants = (w: Workout) => w.moves.map(m => wantsWarmup(w, m))
    expect(wants(lib.active!)).toEqual([false, true, false])
    lib = await repo.commitLibrary(lib.revision, { kind: 'activate', moveId: lib.active!.moves[1]!.id })
    const squat = lib.active!.moves[1]!
    lib = await repo.commitLibrary(lib.revision, { kind: 'log', moveId: squat.id, setId: squat.pendingSetId!, actual: { reps: 5, loadGrams: 80_000 } })
    expect(wants(lib.active!)).toEqual([false, false, false])
  })

  it('stays out of sets, totals, records, progress and the engine', async () => {
    const f = fixture()
    const repo = f.repository()
    let lib = await repo.commitLibrary(0, { kind: 'add', exercise: find('back-squat') })
    const move = () => lib.active!.moves[0]!
    const tick = async (reps: number, kg: number, done = true) => {
      lib = await repo.commitLibrary(lib.revision, { kind: 'warmup', moveId: move().id, reps, loadGrams: kg * 1000, done })
    }
    await tick(5, 50)
    await tick(8, 20)
    await tick(8, 20)
    expect(move().warmups.map(w => w.loadGrams)).toEqual([20_000, 50_000])
    await tick(5, 50, false)
    expect(move().warmups.map(w => w.loadGrams)).toEqual([20_000])
    // A lighter working weight keeps what was done and offers only what is left above it.
    await tick(5, 50)
    expect(warmupList(move(), 70_000, defaultSettings).map(w => [w.loadGrams / 1000, w.done])).toEqual([[20, true], [50, true], [57.5, false]])
    expect(lib.active!.rest).toBeNull()

    lib = await repo.commitLibrary(lib.revision, { kind: 'log', moveId: move().id, setId: move().pendingSetId!, actual: { reps: 5, loadGrams: 40_000 } })
    lib = await repo.commitLibrary(lib.revision, { kind: 'finish' })
    const [done] = lib.history
    expect(done!.moves[0]!.warmups).toHaveLength(2)
    expect(volume(done!)).toBe(200)
    expect(sessionTotals(done!)).toEqual(['200 kg'])
    const squat = refOf(find('back-squat'))
    expect(personalBests(lib.history, squat).find(b => b.kind === 'load')?.value).toBe(40_000)
    expect(exerciseProgress(lib.history, squat).sessions[0]!.sets).toHaveLength(1)
    expect(suggestStart({ history: lib.history, exercise: squat, range: { min: 5, max: 5 }, startGrams: null, settings: lib.settings, now: 1_798_000_100_000 }).values?.loadGrams).toBeLessThan(50_000)
  })

  it('a workout with only warm-ups in it is still empty', async () => {
    const f = fixture()
    const repo = f.repository()
    let lib = await repo.commitLibrary(0, { kind: 'add', exercise: find('back-squat') })
    lib = await repo.commitLibrary(lib.revision, { kind: 'warmup', moveId: lib.active!.moves[0]!.id, reps: 8, loadGrams: 20_000, done: true })
    await expect(repo.commitLibrary(lib.revision, { kind: 'finish' })).rejects.toThrow('Log at least one set.')
    expect((await repo.commitLibrary(lib.revision, { kind: 'discard' })).active).toBeNull()
  })
})
