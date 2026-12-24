import { describe, expect, it } from 'vitest'
import { suggestStart } from '@/lib/workout/engine'
import { backupFromText, readLibrary, volume } from '@/lib/workout/library'
import { activeMove, setCount } from '@/lib/workout/model'
import draftV1 from './fixtures/draft-v1.json'
import libraryV2 from './fixtures/library-v2.json'
import libraryV3 from './fixtures/library-v3.json'
import { fixture } from './workout-fixtures'

/** Written by the app at each old version (by running that version's own repository), not by hand. */
const files = { 'draft-v1': draftV1, 'library-v2': libraryV2, 'library-v3': libraryV3 }
const old = (name: keyof typeof files) => JSON.stringify(files[name])

type Raw = Record<string, unknown>
/** Every record in the old file, with the keys this version adds or renames taken out of both sides. */
function withoutNew(value: unknown): unknown {
  if (Array.isArray(value))
    return value.map(withoutNew)
  if (typeof value !== 'object' || value === null)
    return value
  const { measure: _m, hands: _h, pattern: _p, aliases: _a, repMin, repMax, min, max, ...rest } = value as Raw
  const range = repMin ?? min
  return Object.fromEntries(Object.entries({ ...rest, ...(range === undefined ? {} : { range: [range, repMax ?? max] }) }).map(([k, v]) => [k, withoutNew(v)]))
}

describe('older libraries', () => {
  it('opens a version 1 workout as the active one, sets and all', async () => {
    const db = fixture()
    db.seed(JSON.parse(old('draft-v1')))
    const lib = await db.repository().readLibrary()
    expect(lib).toMatchObject({ version: 4, revision: 20, history: [] })
    expect(activeMove(lib.active!)).toMatchObject({ exercise: { id: 'bench-press', measure: 'load-reps', hands: 1 }, sets: [{ actual: { reps: 8, loadGrams: 30_000 } }] })
  })

  it.each(['library-v2', 'library-v3'] as const)('opens %s with every record kept, from storage and as a backup', async (name) => {
    const raw = JSON.parse(old(name)) as Raw
    const lib = readLibrary(raw)
    expect(lib.version).toBe(4)
    expect(withoutNew(lib)).toMatchObject(withoutNew({ ...raw, version: 4 }) as Raw)
    expect(backupFromText(old(name))).toEqual(lib)
    // Opening is a read; the first change writes the new version, and reading that back changes nothing.
    const db = fixture()
    db.seed(raw)
    expect(db.raw()).toEqual(raw)
    const saved = await db.repository().commitLibrary(lib.revision, { kind: 'favourite', exerciseId: 'dip' })
    expect(db.raw()).toMatchObject({ version: 4 })
    expect(await db.repository().readLibrary()).toEqual(saved)
    expect({ ...saved, revision: 0, favourites: [], active: null }).toEqual({ ...lib, revision: 0, favourites: [], active: null })
  })

  it('version 2: keeps totals as they were recorded, and plans with how a weight is really held', () => {
    const lib = readLibrary(JSON.parse(old('library-v2')))
    // 23 bench reps at 40 kg, and ten goblet squats that were logged as 12.5 kg "each".
    expect(volume(lib.history[0]!)).toBe(920 + 250)
    expect(lib.saved[0]!.moves.map(m => [m.exercise.id, m.exercise.measure, m.exercise.hands])).toEqual([['bench-press', 'load-reps', 1], ['push-up', 'reps', 1], ['dumbbells-goblet-squat', 'load-reps', 1]])
    expect(lib.custom[0]).toMatchObject({ name: 'Landmine press', measure: 'load-reps', pattern: 'push' })
    expect(lib.settings).toMatchObject({ bar: 15_000, restSeconds: 120, dumbbellStep: 2500, machineStep: 5000 })
  })

  it('version 3: a half-done programme session carries on and still advances the programme', async () => {
    const db = fixture()
    db.seed(JSON.parse(old('library-v3')))
    const repo = db.repository()
    let lib = await repo.readLibrary()
    expect(lib.active!.moves[0]!.prescription).toMatchObject({ min: 8, max: 10, suggested: { reps: 10 } })
    expect(lib.custom[0]).toMatchObject({ name: 'Sled drag', measure: 'reps', pattern: null })
    const before = lib.programmes[0]!.queue.length
    const count = setCount(lib.active!)
    const move = activeMove(lib.active!)
    lib = await repo.commitLibrary(lib.revision, { kind: 'next', moveId: move.id })
    const open = activeMove(lib.active!)
    lib = await repo.commitLibrary(lib.revision, { kind: 'log', moveId: open.id, setId: open.pendingSetId!, actual: { reps: 9, loadGrams: 50_000 } })
    lib = await repo.commitLibrary(lib.revision, { kind: 'finish' })
    expect(setCount(lib.history.at(-1)!)).toBe(count + 1)
    expect(lib.programmes[0]!.queue).toHaveLength(before - 1)
    // The engine reads the old sessions exactly as before.
    expect(suggestStart({ history: lib.history, exercise: { id: 'back-squat', equipment: 'barbell', measure: 'load-reps' }, range: { min: 8, max: 10 }, settings: lib.settings, now: lib.history.at(-1)!.endedAt! }).reason).not.toMatch(/No history/)
  })

  it('refuses a newer or damaged file and leaves what is stored alone', async () => {
    expect(() => backupFromText(old('library-v3').replace('"version":3', '"version":5'))).toThrow(/version 2 to 4/)
    expect(() => backupFromText(old('library-v3').replace('"equipment":"barbell"', '"equipment":"spanner"'))).toThrow()
    const db = fixture()
    const newer = { ...JSON.parse(old('library-v3')) as Raw, version: 9 }
    db.seed(newer)
    await expect(db.repository().commitLibrary(0, { kind: 'favourite', exerciseId: 'dip' })).rejects.toThrow()
    expect(db.raw()).toEqual(newer)
  })
})
