import type { WorkoutCommand } from '@/lib/workout/commands'
import type { Library } from '@/lib/workout/library'
import { describe, expect, it } from 'vitest'
import { draftFromHistory, draftFromSaved } from '@/lib/workout/drafts'
import { findExercise } from '@/lib/workout/exercises'
import { estimateMinutes, fitToTime } from '@/lib/workout/finder'
import { canJoin, groupLabel, joinNext, moveInBlocks, splitAfter, tidyGroups } from '@/lib/workout/groups'
import { activeMove } from '@/lib/workout/model'
import { shortened } from '@/lib/workout/programme-commands'
import { nextUp, supersetNote } from '@/lib/workout/rounds'
import { fixture } from './workout-fixtures'

const find = (id: string) => findExercise(id)!
/** "a b(1) c(1)": names with their group, so a whole plan reads as one string. */
const show = (items: { name: string, group?: string | null }[]) => items.map(i => i.group ? `${i.name}(${i.group})` : i.name).join(' ')
function list(text: string) {
  return text.split(' ').map((part) => {
    const [, name, group] = /^(\w+)(?:\((.+)\))?$/.exec(part)!
    return { name: name!, group: group ?? null }
  })
}

describe('grouping', () => {
  it('only ever keeps runs of two or more neighbours', () => {
    expect(show(tidyGroups(list('a(1) b c(1)')))).toBe('a b c')
    expect(show(tidyGroups(list('a(1) b(1) c a2(1) b2(1)')))).toBe('a(1) b(1) c a2(1+) b2(1+)')
    const tidy = list('a(1) b(1) c')
    expect(tidyGroups(tidy)).toBe(tidy)
  })

  it('joins neighbours, up to four, and takes in a superset next door', () => {
    const items = list('a b c(1) d(1) e')
    expect(show(joinNext(items, items[0]!, 'n'))).toBe('a(n) b(n) c(1) d(1) e')
    expect(show(joinNext(items, items[1]!, 'n'))).toBe('a b(1) c(1) d(1) e')
    // The join is between neighbours, so only the last of a superset can take in the next move.
    expect(canJoin(items, items[2]!)).toBeNull()
    expect(canJoin(items, items[4]!)).toBeNull()
    const four = list('a(1) b(1) c(1) d(1) e')
    expect(canJoin(four, four[3]!)).toBeNull()
    expect(joinNext(four, four[3]!, 'n')).toBe(four)
  })

  it('splits where asked, and one left alone is no longer paired', () => {
    const items = list('a(1) b(1) c(1) d(1)')
    expect(show(splitAfter(items, items[1]!, 'n'))).toBe('a(1) b(1) c(n) d(n)')
    expect(show(splitAfter(items, items[0]!, 'n'))).toBe('a b(n) c(n) d(n)')
    expect(splitAfter(items, items[3]!, 'n')).toBe(items)
  })

  it('moves members inside a superset and the whole superset at its edge', () => {
    const items = list('a b(1) c(1) d')
    expect(show(moveInBlocks(items, 1, 1))).toBe('a c(1) b(1) d')
    expect(show(moveInBlocks(items, 1, -1))).toBe('b(1) c(1) a d')
    expect(show(moveInBlocks(items, 2, 1))).toBe('a d b(1) c(1)')
    // A move on its own steps over the superset, never into it.
    expect(show(moveInBlocks(items, 0, 1))).toBe('b(1) c(1) a d')
    expect(moveInBlocks(items, 0, -1)).toBe(items)
    expect(groupLabel(items, items[2]!)).toBe('Superset 2 of 2')
    expect(groupLabel(items, items[0]!)).toBeNull()
  })
})

async function session(...ids: string[]) {
  const db = fixture()
  const repo = db.repository()
  let lib = await repo.readLibrary()
  const run = async (command: WorkoutCommand) => {
    db.advance(1000)
    lib = await repo.commitLibrary(lib.revision, command)
    return lib
  }
  for (const [i, id] of ids.entries())
    await run({ kind: 'add', exercise: find(id), queue: i > 0 })
  const move = (id: string) => lib.active!.moves.find(m => m.exercise.id === id)!
  const log = async () => {
    const open = activeMove(lib.active!)
    return run({ kind: 'log', moveId: open.id, setId: open.pendingSetId!, actual: { reps: 8, loadGrams: open.exercise.measure === 'load-reps' ? 40_000 : null } })
  }
  /** Take the main button until the plan is finished, and note what each tap did. */
  const play = async () => {
    const steps: string[] = []
    for (let i = 0; i < 40; i++) {
      const open = activeMove(lib.active!)
      if (open.pendingSetId) {
        await log()
        steps.push(`${open.exercise.id}${lib.active!.rest ? ' rest' : ''}`)
        continue
      }
      const up = nextUp(lib.active!)
      if (!up)
        break
      await run({ kind: up.kind === 'set' ? 'next' : 'activate', moveId: up.move.id })
    }
    return steps
  }
  return { db, repo, run, log, play, move, lib: () => lib, workout: () => lib.active! }
}

describe('logging a superset', () => {
  it('alternates, and rests after the round', async () => {
    const s = await session('bench-press', 'barbell-row', 'push-up')
    await s.run({ kind: 'pair', moveId: s.move('bench-press').id })
    await s.run({ kind: 'target', moveId: s.move('push-up').id, targetSets: 1, target: null })
    expect(await s.play()).toEqual(['bench-press', 'barbell-row rest', 'bench-press', 'barbell-row rest', 'bench-press', 'barbell-row rest', 'push-up rest'])
    expect(s.workout().moves.map(m => m.sets.length)).toEqual([3, 3, 1])
  })

  it('carries on with whichever move has sets left, and lets one be finished early', async () => {
    const s = await session('bench-press', 'barbell-row', 'push-up')
    await s.run({ kind: 'pair', moveId: s.move('bench-press').id })
    await s.run({ kind: 'pair', moveId: s.move('barbell-row').id })
    await s.run({ kind: 'target', moveId: s.move('barbell-row').id, targetSets: 1, target: null })
    await s.log()
    await s.log()
    await s.log()
    await s.run({ kind: 'done', moveId: s.move('push-up').id })
    expect(await s.play()).toEqual(['bench-press rest', 'bench-press rest'])
  })

  it('logs one set for a double tap, even though the next move opens under the finger', async () => {
    const s = await session('bench-press', 'barbell-row')
    await s.run({ kind: 'pair', moveId: s.move('bench-press').id })
    await s.log()
    const row = activeMove(s.workout())
    expect(row.exercise.id).toBe('barbell-row')
    s.db.advance(150)
    const again = await s.repo.commitLibrary(s.lib().revision, { kind: 'log', moveId: row.id, setId: row.pendingSetId!, actual: { reps: 8, loadGrams: 40_000 } })
    expect(again.active!.moves.map(m => m.sets.length)).toEqual([1, 0])
    expect(activeMove(again.active!).pendingSetId).toBe(row.pendingSetId)
  })

  it('says where the set sits, what was just logged and what follows', async () => {
    const s = await session('bench-press', 'barbell-row')
    expect(supersetNote(s.workout(), activeMove(s.workout()))).toBeNull()
    await s.run({ kind: 'pair', moveId: s.move('bench-press').id })
    expect(supersetNote(s.workout(), activeMove(s.workout()))).toEqual({ label: 'Superset 1 of 2', logged: null, then: 'Barbell row straight after, no rest.' })
    await s.log()
    expect(supersetNote(s.workout(), activeMove(s.workout()))).toEqual({ label: 'Superset 2 of 2', logged: 'Bench press set 1 logged.', then: 'Rest after this one.' })
  })
})

describe('changing a superset mid-session', () => {
  async function paired() {
    const s = await session('bench-press', 'barbell-row', 'push-up')
    await s.run({ kind: 'pair', moveId: s.move('bench-press').id })
    return s
  }
  const plan = (lib: Library) => lib.active!.moves.map(m => `${m.exercise.id}${m.group ? '*' : ''}`)

  it('stays a pair through reorder, and ends when one is removed', async () => {
    const s = await paired()
    await s.run({ kind: 'reorder', moveId: s.move('push-up').id, delta: -1 })
    expect(plan(s.lib())).toEqual(['push-up', 'bench-press*', 'barbell-row*'])
    await s.run({ kind: 'remove', moveId: s.move('barbell-row').id })
    expect(plan(s.lib())).toEqual(['push-up', 'bench-press'])
  })

  it('a swap takes the place in the pair and leaves the recorded sets alone', async () => {
    const s = await paired()
    await s.log()
    await s.log()
    await s.run({ kind: 'add', exercise: find('dumbbell-press'), replaceId: s.move('bench-press').id })
    expect(plan(s.lib())).toEqual(['bench-press*', 'dumbbell-press*', 'barbell-row*', 'push-up'])
    expect(s.move('bench-press')).toMatchObject({ done: true, sets: [{ actual: { loadGrams: 40_000 } }] })
    // One round is done, so two are left for each.
    expect(s.move('dumbbell-press').targetSets).toBe(2)
    await s.run({ kind: 'target', moveId: s.move('push-up').id, targetSets: 1, target: null })
    expect(await s.play()).toEqual(['dumbbell-press', 'barbell-row rest', 'dumbbell-press', 'barbell-row rest', 'push-up rest'])
  })

  it('a skipped set counts for the round, and splitting goes back to resting after every set', async () => {
    const s = await paired()
    await s.run({ kind: 'skip', moveId: s.move('bench-press').id })
    expect(nextUp(s.workout())).toMatchObject({ kind: 'move', move: { exercise: { id: 'barbell-row' } } })
    await s.run({ kind: 'activate', moveId: s.move('barbell-row').id })
    await s.run({ kind: 'unpair', moveId: s.move('bench-press').id })
    expect(plan(s.lib())).toEqual(['bench-press', 'barbell-row', 'push-up'])
    await s.log()
    expect(s.workout().rest).not.toBeNull()
  })
})

describe('supersets in saved workouts and programmes', () => {
  it('survive finishing, saving, repeating and becoming a programme', async () => {
    const s = await session('bench-press', 'barbell-row', 'push-up')
    await s.run({ kind: 'pair', moveId: s.move('bench-press').id })
    await s.play()
    let lib = await s.run({ kind: 'finish' })
    lib = await s.run({ kind: 'save-template', workoutId: lib.history[0]!.id, name: 'Pairs' })
    const paired = [true, true, false]
    expect(lib.saved[0]!.moves.map(m => !!m.group)).toEqual(paired)
    expect(draftFromSaved(lib.saved[0]!).days[0]!.slots.map(d => !!d.group)).toEqual(paired)
    expect(draftFromHistory(lib.history[0]!, 'x').days[0]!.slots.map(d => !!d.group)).toEqual(paired)
    lib = await s.run({ kind: 'repeat', templateId: lib.saved[0]!.id })
    expect(lib.active!.moves.map(m => !!m.group)).toEqual(paired)
  })

  it('can be paired and split in a day, and a shorter session keeps only whole pairs', async () => {
    const db = fixture()
    const repo = db.repository()
    let lib = await repo.commitLibrary(0, { kind: 'programme-create', draft: { name: 'Mine', origin: 'mine', source: null, weekdays: [], lighterEvery: null, weeks: null, days: [{ name: 'A', slots: [] }] } })
    const ids = () => ({ programmeId: lib.programmes[0]!.id, dayId: lib.programmes[0]!.days[0]!.id })
    for (const id of ['bench-press', 'barbell-row', 'push-up'])
      lib = await repo.commitLibrary(lib.revision, { kind: 'programme-slot-add', ...ids(), exercise: find(id) })
    const slots = () => lib.programmes[0]!.days[0]!.slots
    lib = await repo.commitLibrary(lib.revision, { kind: 'programme-slot-pair', ...ids(), slotId: slots()[1]!.id })
    expect(slots().map(s => !!s.group)).toEqual([false, true, true])
    lib = await repo.commitLibrary(lib.revision, { kind: 'programme-slot-move', ...ids(), slotId: slots()[0]!.id, delta: 1 })
    expect(slots().map(s => s.exercise.id)).toEqual(['barbell-row', 'push-up', 'bench-press'])
    const started = await repo.commitLibrary(lib.revision, { kind: 'programme-start', ...ids() })
    expect(started.active!.moves.map(m => !!m.group)).toEqual([true, true, false])
    lib = await repo.commitLibrary(started.revision, { kind: 'programme-slot-unpair', ...ids(), slotId: slots()[0]!.id })
    expect(slots().some(s => s.group)).toBe(false)

    const plan = ['a', 'b', 'c', 'd', 'e'].map((name, i) => ({ name, sets: 3, group: i > 2 ? 'g' : null }))
    expect(shortened(plan).map(p => p.group)).toEqual([null, null, null, null])
  })

  it('the finder counts one rest for the pair and never trims to half of one', () => {
    const slot = (id: string, group: string | null) => ({ exercise: find(id), swaps: [], sets: 3, min: 8, max: 10, startGrams: null, group, swappedFrom: null, missing: false })
    const pair = [slot('bench-press', 'g'), slot('barbell-row', 'g')]
    expect(estimateMinutes(pair, 'muscle')).toBeLessThan(estimateMinutes(pair.map(p => ({ ...p, group: null })), 'muscle'))
    const fit = fitToTime([slot('back-squat', null), slot('deadlift', null), ...pair], 5, 'muscle')
    expect(fit.slots.map(p => p.group)).toEqual([null, null, null])
  })
})
