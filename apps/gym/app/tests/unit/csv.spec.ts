import { describe, expect, it } from 'vitest'
import { historyCsv } from '@/lib/workout/csv'
import { draftFromHistory } from '@/lib/workout/drafts'
import { findExercise } from '@/lib/workout/exercises'
import { fixture } from './workout-fixtures'

const find = (id: string) => findExercise(id)!
/** The rows without the date, start and minutes, which follow this machine's clock. */
const rows = (csv: string) => csv.trimEnd().split('\r\n').slice(1).map(line => line.split(',').slice(3).join(','))

async function trained(note = '') {
  const f = fixture()
  const repo = f.repository()
  let lib = await repo.commitLibrary(0, { kind: 'add', exercise: find('bench-press') })
  const log = async (actual: { reps: number | null, loadGrams: number | null, seconds?: number }) => {
    const move = lib.active!.moves.at(-1)!
    lib = await repo.commitLibrary(lib.revision, { kind: 'log', moveId: move.id, setId: move.pendingSetId!, actual, effort: 'right' })
  }
  lib = await repo.commitLibrary(lib.revision, { kind: 'warmup', moveId: lib.active!.moves[0]!.id, reps: 8, loadGrams: 20_000, done: true })
  await log({ reps: 5, loadGrams: 62_500 })
  lib = await repo.commitLibrary(lib.revision, { kind: 'add', exercise: find('bodyweight-plank') })
  await log({ reps: null, loadGrams: null, seconds: 45 })
  f.advance(1_800_000)
  lib = await repo.commitLibrary(lib.revision, { kind: 'finish', note })
  return { f, repo, lib }
}

describe('history as a spreadsheet', () => {
  it('has a row for every set, with warm-ups marked and blanks for what was not measured', async () => {
    const { lib } = await trained()
    const csv = historyCsv(lib.history)
    expect(csv.startsWith('\uFEFFDate,Start,Minutes,Exercise,')).toBe(true)
    expect(rows(csv)).toEqual([
      'Bench press,Barbell,Warm-up,8,20,Total,,,',
      'Bench press,Barbell,1,5,62.5,Total,,Just right,',
      'Plank,Bodyweight,1,,,,45,Just right,',
    ])
    expect(csv).toMatch(/\r\n\d{4}-\d{2}-\d{2},\d{2}:\d{2},30,Bench press/)
  })

  it('keeps commas, quotes and lines in one cell, and never writes a formula', async () => {
    const { lib } = await trained('Felt "good", then\nslow')
    expect(historyCsv(lib.history)).toContain('Just right,"Felt ""good"", then\nslow"\r\n')
    const formula = await trained('=HYPERLINK("x")')
    expect(historyCsv(formula.lib.history)).toContain(`,"'=HYPERLINK(""x"")"`)
  })

  it('says how a load is held by the hands used, not the equipment', async () => {
    const f = fixture()
    const repo = f.repository()
    let lib = await repo.commitLibrary(0, { kind: 'add', exercise: find('dumbbell-press') })
    for (const id of ['dumbbells-goblet-squat', 'pull-up'])
      lib = await repo.commitLibrary(lib.revision, { kind: 'add', exercise: find(id), queue: true })
    for (const { id } of lib.active!.moves) {
      lib = await repo.commitLibrary(lib.revision, { kind: 'activate', moveId: id })
      const setId = lib.active!.moves.find(m => m.id === id)!.pendingSetId!
      lib = await repo.commitLibrary(lib.revision, { kind: 'log', moveId: id, setId, actual: { reps: 10, loadGrams: 24_000 } })
    }
    lib = await repo.commitLibrary(lib.revision, { kind: 'finish' })
    const held = (history: typeof lib.history) => rows(historyCsv(history)).map(row => row.split(',').slice(4, 6))
    expect(held(lib.history)).toEqual([['24', 'Each hand'], ['24', 'Total'], ['24', 'Added']])
    // A farmer's carry with a kettlebell in each hand.
    const pair = structuredClone(lib.history)
    Object.assign(pair[0]!.moves[0]!.exercise, { equipment: 'kettlebell', hands: 2 })
    expect(held(pair)[0]).toEqual(['24', 'Each hand'])
  })

  it('is only headings when nothing is finished', () => {
    expect(historyCsv([]).trimEnd().split('\r\n')).toHaveLength(1)
  })
})

describe('doing a past session again', () => {
  it('starts it fresh, with its exercises and targets, and leaves the record alone', async () => {
    const { repo, lib } = await trained()
    const before = structuredClone(lib.history)
    const again = await repo.commitLibrary(lib.revision, { kind: 'repeat-session', workoutId: lib.history[0]!.id })
    expect(again.active!.moves.map(m => [m.exercise.id, m.targetSets, m.sets.length, m.warmups.length])).toEqual([['bench-press', 1, 0, 0], ['bodyweight-plank', 1, 0, 0]])
    expect(again.active!.scheduled).toBeNull()
    expect(again.history).toEqual(before)
    await expect(repo.commitLibrary(again.revision, { kind: 'repeat-session', workoutId: lib.history[0]!.id })).rejects.toThrow()
  })

  it('keeps every planned set of an exercise that was never reached', async () => {
    const f = fixture()
    const repo = f.repository()
    let lib = await repo.commitLibrary(0, { kind: 'add', exercise: find('bench-press') })
    lib = await repo.commitLibrary(lib.revision, { kind: 'add', exercise: find('barbell-row'), queue: true })
    const [bench, row] = lib.active!.moves
    lib = await repo.commitLibrary(lib.revision, { kind: 'target', moveId: row!.id, targetSets: 4, target: { reps: 8, loadGrams: 40_000 } })
    lib = await repo.commitLibrary(lib.revision, { kind: 'activate', moveId: bench!.id })
    const setId = lib.active!.moves[0]!.pendingSetId!
    lib = await repo.commitLibrary(lib.revision, { kind: 'log', moveId: bench!.id, setId, actual: { reps: 5, loadGrams: 60_000 } })
    lib = await repo.commitLibrary(lib.revision, { kind: 'finish' })
    lib = await repo.commitLibrary(lib.revision, { kind: 'repeat-session', workoutId: lib.history[0]!.id })
    expect(lib.active!.moves.map(m => [m.exercise.id, m.targetSets])).toEqual([['bench-press', 1], ['barbell-row', 4]])
  })

  it('counts one dumbbell once from now on, whatever an old session says', async () => {
    const f = fixture()
    const repo = f.repository()
    let lib = await repo.commitLibrary(0, { kind: 'add', exercise: find('dumbbells-goblet-squat') })
    const [move] = lib.active!.moves
    lib = await repo.commitLibrary(lib.revision, { kind: 'log', moveId: move!.id, setId: move!.pendingSetId!, actual: { reps: 10, loadGrams: 24_000 } })
    lib = await repo.commitLibrary(lib.revision, { kind: 'finish' })
    // As a session from before exercises knew how they are held comes through the upgrade.
    const old = structuredClone(lib)
    old.history[0]!.moves[0]!.exercise.hands = 2
    f.seed(old)
    const workoutId = old.history[0]!.id
    expect(draftFromHistory(old.history[0]!, 'Legs').days[0]!.slots[0]!.exercise.hands).toBe(1)
    lib = await repo.commitLibrary(old.revision, { kind: 'save-template', workoutId, name: 'Legs' })
    expect(lib.saved[0]!.moves[0]!.exercise.hands).toBe(1)
    lib = await repo.commitLibrary(lib.revision, { kind: 'repeat-session', workoutId })
    expect(lib.active!.moves[0]!.exercise.hands).toBe(1)
    expect(lib.history[0]!.moves[0]!.exercise.hands).toBe(2)
  })
})
