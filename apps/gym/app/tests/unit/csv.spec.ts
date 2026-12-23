import { describe, expect, it } from 'vitest'
import { historyCsv } from '@/lib/workout/csv'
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
})
