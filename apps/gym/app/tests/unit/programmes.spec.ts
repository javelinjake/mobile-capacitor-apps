import type { Library } from '@/lib/workout/library'
import { describe, expect, it } from 'vitest'
import { draftFromHistory, draftFromSaved } from '@/lib/workout/drafts'
import { exercises } from '@/lib/workout/exercises'
import { activeMove } from '@/lib/workout/model'
import { nextTrainingDay, upNext } from '@/lib/workout/programme'
import { fixture } from './workout-fixtures'

const DAY = 86_400_000
const find = (id: string) => exercises.find(e => e.id === id)!

async function logAll(repo: ReturnType<ReturnType<typeof fixture>['repository']>, start: Library) {
  let lib = start
  for (const move of lib.active!.moves) {
    lib = await repo.commitLibrary(lib.revision, { kind: 'activate', moveId: move.id })
    const current = activeMove(lib.active!)
    lib = await repo.commitLibrary(lib.revision, { kind: 'log', moveId: current.id, setId: current.pendingSetId!, actual: current.target ?? { reps: 8, loadGrams: current.exercise.equipment === 'bodyweight' ? null : 10_000 } })
  }
  return lib
}

describe('programme schedule', () => {
  it('monday, Wednesday and Friday: a missed day waits, a quick log never advances it, and finishing advances once', async () => {
    const db = fixture()
    const repo = db.repository()
    let lib = await repo.commitLibrary(0, { kind: 'programme-create', draft: { name: 'Three days', origin: 'mine', source: null, weekdays: [1, 3, 5], lighterEvery: null, weeks: null, days: ['A', 'B', 'C'].map(name => ({ name: `Day ${name}`, slots: [] })) } })
    const programme = lib.programmes[0]!
    expect(lib.activeProgrammeId).toBe(programme.id)
    const [a, b, c] = programme.days
    for (const [day, exercise] of [[a, 'bench-press'], [b, 'back-squat'], [c, 'push-up']] as const)
      lib = await repo.commitLibrary(lib.revision, { kind: 'programme-slot-add', programmeId: programme.id, dayId: day!.id, exercise: find(exercise) })
    expect(lib.programmes[0]!.days[0]!.slots[0]).toMatchObject({ sets: 3, min: 8, max: 10, startGrams: null })

    // Monday: day A.
    lib = await repo.commitLibrary(lib.revision, { kind: 'programme-start', programmeId: programme.id, dayId: a!.id })
    expect(lib.active!.scheduled).toEqual({ programmeId: programme.id, dayId: a!.id, cycle: 0 })
    expect(lib.active!.moves[0]!.prescription?.reason).toMatch(/Start light/)
    lib = await logAll(repo, lib)
    const finishA = lib.revision
    lib = await repo.commitLibrary(finishA, { kind: 'finish' })
    await expect(repo.commitLibrary(finishA, { kind: 'finish' })).rejects.toThrow()
    expect(upNext(lib.programmes[0]!)?.name).toBe('Day B')

    // Wednesday missed. Thursday: an unrelated quick log.
    db.advance(3 * DAY)
    lib = await repo.commitLibrary(lib.revision, { kind: 'add', exercise: find('dumbbell-curl') })
    lib = await logAll(repo, lib)
    lib = await repo.commitLibrary(lib.revision, { kind: 'finish' })
    expect(upNext(lib.programmes[0]!)?.name).toBe('Day B')

    // Friday: Wednesday's work, then C follows.
    db.advance(DAY)
    lib = await repo.commitLibrary(lib.revision, { kind: 'programme-start', programmeId: programme.id, dayId: b!.id })
    lib = await logAll(repo, lib)
    lib = await repo.commitLibrary(lib.revision, { kind: 'finish' })
    expect(upNext(lib.programmes[0]!)?.name).toBe('Day C')
    expect(lib.programmes[0]!.queue).toEqual([c!.id])

    // C done early from another day's slot: the round ends and starts again at A.
    lib = await repo.commitLibrary(lib.revision, { kind: 'programme-start', programmeId: programme.id, dayId: c!.id, short: true })
    lib = await logAll(repo, lib)
    lib = await repo.commitLibrary(lib.revision, { kind: 'finish' })
    expect(lib.programmes[0]!).toMatchObject({ cycle: 1, queue: [a!.id, b!.id, c!.id] })
    expect(await db.repository().readLibrary()).toEqual(lib)
  })

  it('a day done early or swapped leaves the rest waiting; a cancelled draft does not advance', async () => {
    const db = fixture()
    const repo = db.repository()
    let lib = await repo.commitLibrary(0, { kind: 'programme-create', draft: { name: 'P', origin: 'mine', source: null, weekdays: [], lighterEvery: null, weeks: null, days: [{ name: 'A', slots: [] }, { name: 'B', slots: [] }] } })
    const p = lib.programmes[0]!
    lib = await repo.commitLibrary(lib.revision, { kind: 'programme-bring-forward', programmeId: p.id, dayId: p.days[1]!.id })
    expect(upNext(lib.programmes[0]!)?.name).toBe('B')
    lib = await repo.commitLibrary(lib.revision, { kind: 'programme-slot-add', programmeId: p.id, dayId: p.days[1]!.id, exercise: find('push-up') })
    lib = await repo.commitLibrary(lib.revision, { kind: 'programme-start', programmeId: p.id, dayId: p.days[1]!.id })
    lib = await repo.commitLibrary(lib.revision, { kind: 'discard' })
    expect(lib.programmes[0]!.queue).toEqual([p.days[1]!.id, p.days[0]!.id])
  })

  it('library programmes keep their structure until copied, but allow swaps', async () => {
    const db = fixture()
    const repo = db.repository()
    let lib = await repo.commitLibrary(0, { kind: 'programme-create', draft: { name: 'Lib', origin: 'library', source: { id: 'x', version: 1 }, weekdays: [], lighterEvery: 4, weeks: null, days: [{ name: 'A', slots: [{ exercise: find('back-squat'), swaps: ['dumbbells-goblet-squat'], sets: 3, min: 5, max: 8, startGrams: null }] }] } })
    const p = lib.programmes[0]!
    const slot = p.days[0]!.slots[0]!
    await expect(repo.commitLibrary(lib.revision, { kind: 'programme-slot-update', programmeId: p.id, dayId: p.days[0]!.id, slotId: slot.id, sets: 4, min: 5, max: 8 })).rejects.toThrow(/own copy/)
    await expect(repo.commitLibrary(lib.revision, { kind: 'programme-slot-swap', programmeId: p.id, dayId: p.days[0]!.id, slotId: slot.id, exerciseId: 'deadlift' })).rejects.toThrow(/allowed swap/)
    lib = await repo.commitLibrary(lib.revision, { kind: 'programme-slot-swap', programmeId: p.id, dayId: p.days[0]!.id, slotId: slot.id, exerciseId: 'dumbbells-goblet-squat' })
    expect(lib.programmes[0]!.days[0]!.slots[0]).toMatchObject({ id: slot.id, exercise: { id: 'dumbbells-goblet-squat' }, swaps: ['back-squat'], sets: 3 })
    lib = await repo.commitLibrary(lib.revision, { kind: 'programme-own', programmeId: p.id })
    lib = await repo.commitLibrary(lib.revision, { kind: 'programme-slot-update', programmeId: p.id, dayId: p.days[0]!.id, slotId: slot.id, sets: 4, min: 5, max: 8 })
    expect(lib.programmes[0]).toMatchObject({ origin: 'mine', name: 'Lib (my copy)', source: { id: 'x', version: 1 } })
  })

  it('builds drafts from saved workouts and sessions, and names the next training day', () => {
    const draft = draftFromSaved({ id: 't', name: 'Push', moves: [{ exercise: { ...find('bench-press') }, targetSets: 3, target: { reps: 8, loadGrams: 40_000 }, group: null }] })
    expect(draft.days[0]!.slots[0]).toMatchObject({ min: 8, max: 10, startGrams: 40_000 })
    expect(nextTrainingDay([1, 3, 5], 2)).toBe('tomorrow')
    expect(nextTrainingDay([1], 1)).toBe('today')
    expect(nextTrainingDay([1], 3)).toBe('Monday')
    expect(nextTrainingDay([], 3)).toBeNull()
    expect(draftFromHistory({ version: 1, revision: 1, id: 'w', source: 'quick-log', scheduled: null, startedAt: 0, endedAt: 1, note: '', rest: null, timer: null, activeId: null, moves: [] }, 'X').days[0]!.slots).toEqual([])
  })
})
