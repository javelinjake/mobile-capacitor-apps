import type { CarDocument, CarSnapshot, PlayerPreferences, ProgressRecord, RunRecord } from '@ld/brick-car-core'
import { CarSnapshotSchema, migrateCar, ProgressRecordSchema, readPreferences, RunRecordSchema } from '@ld/brick-car-core'
import { createIdbStorage } from '@ld/offline'

/**
 * Everything the game keeps, on this device: cars, the car each run used, run results, personal bests and settings.
 * One IndexedDB store with a key prefix per kind. Each write replaces one whole record, which the database does
 * atomically, so a car is always either the old version or the new one. A run, its car snapshot and the personal-best
 * update are written through a small journal so a crash between them is repaired on the next launch.
 */
const kv = createIdbStorage('brick-car', 'game')

/** The raw store, for tests that need to simulate a crash between two writes. */
export const storageForTests = kv

export const keys = {
  car: (id: string) => `car:${id}`,
  /** The untouched original of a car that was brought up from an older version, kept until the car is deleted. */
  backup: (carKey: string, version: number) => `backup:${carKey}:v${version}`,
  snapshot: (id: string) => `snap:${id}`,
  run: (id: string) => `run:${id}`,
  progress: (signature: string) => `prog:${signature}`,
  prefs: 'prefs',
  journal: 'journal',
}

async function readAll<T>(prefix: string, parse: (value: unknown) => T | null): Promise<T[]> {
  const found = await kv.keys()
  const items: Array<T | null> = await Promise.all(found.filter(key => key.startsWith(prefix)).map(async key => parse(await kv.get(key))))
  return items.filter((item): item is T => item !== null)
}

function safe<T>(schema: { safeParse: (value: unknown) => { success: boolean, data?: T } }) {
  return (value: unknown) => {
    const result = schema.safeParse(value)
    return result.success ? (result.data as T) : null
  }
}

export async function saveCar(car: CarDocument): Promise<void> {
  await kv.set(keys.car(car.carId), car)
}

/**
 * Reads a saved car, bringing an older save up to date. The untouched original is kept as a backup before anything is
 * rewritten, and a save from a newer version of the game (or one that cannot be read) is left exactly as it is.
 */
async function readCar(key: string): Promise<CarDocument | null> {
  const raw = await kv.get(key)
  // The key decides the id, so a migrated car is written back where it was and the next save replaces it.
  const result = migrateCar(raw, { carId: key.slice('car:'.length) })
  if (!result.ok)
    return null
  if (result.migrated) {
    await kv.set(keys.backup(key, result.from), raw)
    await kv.set(key, result.car)
  }
  return result.car
}

export async function getCar(id: string): Promise<CarDocument | null> {
  return readCar(keys.car(id))
}

export async function listCars(): Promise<CarDocument[]> {
  const found = (await kv.keys()).filter(key => key.startsWith('car:'))
  const cars = (await Promise.all(found.map(readCar))).filter((car): car is CarDocument => car !== null)
  return cars.sort((a, b) => b.updatedAt - a.updatedAt)
}

export async function deleteCar(id: string): Promise<void> {
  await kv.remove(keys.car(id))
  const backups = (await kv.keys()).filter(key => key.startsWith(`backup:${keys.car(id)}:`))
  await Promise.all(backups.map(key => kv.remove(key)))
}

/**
 * The exact car a past run used. Its car goes through the same migration as a garage car, so an old result keeps its
 * picture and replay after the car format changes. It is not written back: a snapshot never changes.
 */
export async function getSnapshot(id: string): Promise<CarSnapshot | null> {
  const raw = await kv.get<Record<string, unknown>>(keys.snapshot(id))
  if (typeof raw !== 'object' || raw === null)
    return null
  const migrated = migrateCar(raw.car)
  return migrated.ok ? safe<CarSnapshot>(CarSnapshotSchema)({ ...raw, car: migrated.car }) : null
}

export async function getRun(id: string): Promise<RunRecord | null> {
  return safe<RunRecord>(RunRecordSchema)(await kv.get(keys.run(id)))
}

export async function listRuns(): Promise<RunRecord[]> {
  const runs = await readAll<RunRecord>('run:', safe<RunRecord>(RunRecordSchema))
  return runs.sort((a, b) => b.endedAt - a.endedAt)
}

export async function getProgress(signature: string): Promise<ProgressRecord | null> {
  return safe<ProgressRecord>(ProgressRecordSchema)(await kv.get(keys.progress(signature)))
}

export async function listProgress(): Promise<ProgressRecord[]> {
  return readAll<ProgressRecord>('prog:', safe<ProgressRecord>(ProgressRecordSchema))
}

interface Journal {
  run: RunRecord
  snapshot: CarSnapshot
  progress: ProgressRecord
}

async function applyJournal(journal: Journal) {
  // Same keys every time, so replaying after a crash (or a retried save) never makes a second record.
  await kv.set(keys.snapshot(journal.snapshot.id), journal.snapshot)
  await kv.set(keys.run(journal.run.id), journal.run)
  await kv.set(keys.progress(journal.progress.signature), journal.progress)
  await kv.remove(keys.journal)
}

/** Saves a run, the exact car it used, and the personal-best update, all or nothing. */
export async function commitRun(journal: Journal): Promise<void> {
  await kv.set(keys.journal, journal)
  await applyJournal(journal)
}

/** Finishes any save a crash interrupted. Called once at start-up. */
export async function recoverJournal(): Promise<boolean> {
  const pending = await kv.get<Journal>(keys.journal)
  if (!pending?.run || !pending.snapshot || !pending.progress)
    return false
  await applyJournal(pending)
  return true
}

/** The player's settings. One that no longer reads falls back to its default without taking the others with it. */
export async function loadPreferences(): Promise<PlayerPreferences> {
  return readPreferences(await kv.get(keys.prefs))
}

export async function savePreferences(prefs: PlayerPreferences): Promise<void> {
  await kv.set(keys.prefs, prefs)
}

/** Asks the browser not to clear this data under storage pressure. Harmless if refused. */
export async function requestDurableStorage() {
  try {
    await navigator.storage?.persist?.()
  }
  catch {
    // Not available: the data is still saved.
  }
}
