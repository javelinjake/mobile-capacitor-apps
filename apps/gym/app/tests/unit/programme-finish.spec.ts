import type { Library } from '@/lib/workout/library'
import { describe, expect, it } from 'vitest'
import { suggestionStats } from '@/lib/workout/engine'
import { findExercise, refOf } from '@/lib/workout/exercises'
import { libraryProgrammes } from '@/lib/workout/library-programmes'
import { isFinished, isLighterWeek, roundLabel, upNext } from '@/lib/workout/programme'
import { roundUp } from '@/lib/workout/round-up'
import { draftFromLibrary } from '@/lib/workout/setup'
import { fixture } from './workout-fixtures'

const bench = refOf(findExercise('bench-press')!)
const slot = { exercise: bench, swaps: [], sets: 1, min: 5, max: 8, startGrams: 40_000 }

async function start(weeks: number | null, lighterEvery: number | null = null) {
  const f = fixture()
  const repo = f.repository()
  let lib = await repo.commitLibrary(0, { kind: 'programme-create', activate: true, draft: { name: 'Short', origin: 'mine', source: null, weekdays: [], lighterEvery, weeks, days: ['A', 'B'].map(name => ({ name, slots: [slot] })) } })
  const programme = () => lib.programmes[0]!
  const run = async (command: Parameters<typeof repo.commitLibrary>[1]): Promise<Library> => lib = await repo.commitLibrary(lib.revision, command)
  async function train(kg = 40, reps = 5) {
    await run({ kind: 'programme-start', programmeId: programme().id, dayId: upNext(programme())!.id })
    const move = lib.active!.moves[0]!
    await run({ kind: 'log', moveId: move.id, setId: move.pendingSetId!, actual: { reps, loadGrams: kg * 1000 }, suggested: move.prescription!.suggested })
    f.advance(3_600_000)
    await run({ kind: 'finish' })
    f.advance(86_400_000)
  }
  return { f, programme, run, train, get lib() {
    return lib
  } }
}

describe('a programme with an end', () => {
  it('finishes after its last round and offers nothing up next', async () => {
    const p = await start(2)
    expect(roundLabel(p.programme())).toBe('Round 1 of 2')
    for (const kg of [40, 42.5, 45])
      await p.train(kg)
    expect(isFinished(p.programme())).toBe(false)
    expect(roundLabel(p.programme())).toBe('Round 2 of 2')
    await p.train(50)
    expect(isFinished(p.programme())).toBe(true)
    expect(roundLabel(p.programme())).toBe('Finished')
    expect(upNext(p.programme())).toBeNull()
    expect(p.lib.activeProgrammeId).toBe(p.programme().id)
  })

  it('sums the block up from its own sessions', async () => {
    const p = await start(1)
    await p.train(40, 6)
    await p.train(50, 6)
    await p.run({ kind: 'add', exercise: findExercise('push-up')! })
    const move = p.lib.active!.moves[0]!
    await p.run({ kind: 'log', moveId: move.id, setId: move.pendingSetId!, actual: { reps: 20, loadGrams: null } })
    await p.run({ kind: 'finish' })
    expect(roundUp(p.programme(), p.lib.history)).toMatchObject({ sessions: 2, sets: 2, minutes: 120, changes: [{ exercise: { id: 'bench-press' }, kind: 'estimate', from: 48_000, to: 60_000 }] })
  })

  it('goes round again as a fresh block, lighter weeks counted from its start', async () => {
    const p = await start(1, 2)
    await p.train()
    await p.train()
    await p.run({ kind: 'programme-again', programmeId: p.programme().id })
    expect(roundLabel(p.programme())).toBe('Round 1 of 1')
    expect(isLighterWeek(p.programme())).toBe(false)
    expect(upNext(p.programme())?.name).toBe('A')
    expect(roundUp(p.programme(), p.lib.history).sessions).toBe(0)
    await p.train(60)
    expect(roundUp(p.programme(), p.lib.history).sessions).toBe(1)
  })

  it('can run on with no end, or come off Today', async () => {
    const p = await start(1)
    await p.train()
    await p.train()
    await p.run({ kind: 'programme-keep-going', programmeId: p.programme().id })
    expect(roundLabel(p.programme())).toBe('Round 2')
    expect(upNext(p.programme())?.name).toBe('A')
    await p.run({ kind: 'programme-put-away', programmeId: p.programme().id })
    expect(p.lib.activeProgrammeId).toBeNull()
    expect(p.lib.programmes).toHaveLength(1)
  })

  it('comes back to Today when it is picked up again later', async () => {
    for (const kind of ['programme-again', 'programme-keep-going'] as const) {
      const p = await start(1)
      await p.train()
      await p.train()
      const programmeId = p.programme().id
      await p.run({ kind: 'programme-put-away', programmeId })
      await p.run({ kind, programmeId })
      expect(p.lib.activeProgrammeId).toBe(programmeId)
      expect(upNext(p.programme())?.name).toBe('A')
    }
  })

  it('takes its length from the library, and a programme without one never ends', async () => {
    const [foundations] = libraryProgrammes
    expect(draftFromLibrary(foundations!, { daysPerWeek: 3, kit: 'gym', weekdays: [], startGrams: {} }).weeks).toBe(foundations!.weeks)
    const p = await start(null)
    for (let i = 0; i < 6; i++)
      await p.train()
    expect(isFinished(p.programme())).toBe(false)
  })
})

describe('why a suggestion was changed', () => {
  it('is counted only while the set still differs from its suggestion', async () => {
    const p = await start(null)
    await p.train(35)
    const workout = p.lib.history[0]!
    const [move] = workout.moves
    const [set] = move!.sets
    await p.run({ kind: 'reason', workoutId: workout.id, moveId: move!.id, setId: set!.id, reason: 'hard' })
    const stats = () => suggestionStats(p.lib.history, { since: 0 })
    expect(stats()).toMatchObject({ changed: 1, reasons: [['hard', 1]] })
    await p.run({ kind: 'edit', workoutId: workout.id, moveId: move!.id, setId: set!.id, actual: set!.suggested! })
    expect(stats()).toMatchObject({ accepted: 1, changed: 0, reasons: [] })
  })
})
