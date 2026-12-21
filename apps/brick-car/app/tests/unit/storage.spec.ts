import type { CarSnapshot, ProgressRecord, RunRecord } from '@ld/brick-car-core'
import { createStarter } from '@ld/brick-car-core'
import { beforeEach, describe, expect, it } from 'vitest'
import { commitRun, deleteCar, getCar, getProgress, getRun, getSnapshot, keys, listCars, listRuns, recoverJournal, saveCar, storageForTests } from '@/lib/storage/db'

const car = createStarter('racer', 100, () => 0.42)

function run(id: string): RunRecord {
  return {
    id,
    carSnapshotId: car.revisionId,
    carId: car.carId,
    carName: car.name,
    challengeId: 'kitchen_sprint',
    challengeVersion: 1,
    physicsVersion: 1,
    surfaceSignature: 'v1',
    settings: { steeringHelp: true, motor: false, camera: 'chase' },
    startedAt: 1,
    endedAt: 2,
    status: 'finished',
    endReason: null,
    metrics: { time: 5.7 },
    peakSpeed: 3,
    resets: 0,
    practiceReasons: [],
    eligible: true,
    replayId: null,
    build: { partCount: 13, mass: 0.88, wheelCount: 4, wheelSignature: 'road' },
  }
}
const snapshot: CarSnapshot = { id: car.revisionId, car, takenAt: 2 }
const progress: ProgressRecord = { signature: 'sig', challengeId: 'kitchen_sprint', bestRunId: 'r1', bestValue: 5.7, finished: true, great: true, lastRunId: 'r1', attempts: 1 }

beforeEach(async () => {
  for (const key of await storageForTests.keys())
    await storageForTests.remove(key)
})

describe('garage storage', () => {
  it('keeps a car and lists it', async () => {
    await saveCar(car)
    expect((await getCar(car.carId))?.name).toBe('Racer')
    expect(await listCars()).toHaveLength(1)
  })

  it('ignores a damaged record instead of crashing the garage', async () => {
    await saveCar(car)
    await storageForTests.set('car:broken', { nonsense: true })
    expect(await listCars()).toHaveLength(1)
  })

  it('deleting a car keeps the copy that earlier results used (AC27)', async () => {
    await saveCar(car)
    await commitRun({ run: run('r1'), snapshot, progress })
    await deleteCar(car.carId)
    expect(await getCar(car.carId)).toBeNull()
    expect((await getSnapshot(car.revisionId))?.car.name).toBe('Racer')
    expect(await getRun('r1')).not.toBeNull()
  })
})

describe('older saves (AC26)', () => {
  it('migrates a prototype save, keeps the original as a backup, and leaves newer saves alone', async () => {
    await storageForTests.set('car:car_old', { id: 'car_old', name: 'Old', parts: [{ id: 'a', type: 'brick_2x2', at: [0, 0, 0], turns: 0 }] })
    await storageForTests.set('car:car_future', { schemaVersion: 99, whatever: true })
    const cars = await listCars()
    expect(cars.map(c => c.name)).toEqual(['Old'])
    expect(await storageForTests.get('backup:car:car_old:v0')).toMatchObject({ id: 'car_old' })
    expect(await storageForTests.get('car:car_future')).toEqual({ schemaVersion: 99, whatever: true })
    // Loading again does not migrate twice.
    expect((await getCar('car_old'))?.schemaVersion).toBe(1)
  })

  it('a prototype save with no id keeps the key it was stored under, so saving it again does not make a second car', async () => {
    await storageForTests.set('car:car_noid', { name: 'No id', parts: [{ id: 'a', type: 'brick_2x2', at: [0, 0, 0], turns: 0 }] })
    const [loaded] = await listCars()
    expect(loaded?.carId).toBe('car_noid')
    await saveCar({ ...loaded!, name: 'Renamed' })
    const carKeys = (await storageForTests.keys()).filter(key => key.startsWith('car:'))
    expect(carKeys).toEqual(['car:car_noid'])
    expect((await getCar('car_noid'))?.name).toBe('Renamed')
  })

  it('deleting a migrated car removes the backup of its old save too', async () => {
    await storageForTests.set('car:car_old', { id: 'car_old', name: 'Old', parts: [{ id: 'a', type: 'brick_2x2', at: [0, 0, 0], turns: 0 }] })
    await listCars()
    expect(await storageForTests.get('backup:car:car_old:v0')).toBeDefined()
    await deleteCar('car_old')
    expect((await storageForTests.keys()).filter(key => key.includes('car_old'))).toEqual([])
  })

  it('the car a past result used is brought up to date when read, like a garage car', async () => {
    await storageForTests.set(keys.snapshot('snap_old'), { id: 'snap_old', takenAt: 3, car: { id: 'car_old', name: 'Old', parts: [{ id: 'a', type: 'brick_2x2', at: [0, 0, 0], turns: 0 }] } })
    const old = await getSnapshot('snap_old')
    expect(old?.car.schemaVersion).toBe(1)
    expect(old?.car.name).toBe('Old')
    // A snapshot that is not one at all is still ignored.
    await storageForTests.set(keys.snapshot('junk'), { nonsense: true })
    expect(await getSnapshot('junk')).toBeNull()
  })
})

describe('saving a run (AC25)', () => {
  it('a retried save does not make a second record', async () => {
    await commitRun({ run: run('r1'), snapshot, progress })
    await commitRun({ run: run('r1'), snapshot, progress })
    expect(await listRuns()).toHaveLength(1)
    expect((await getProgress('sig'))?.attempts).toBe(1)
  })

  it('a crash after the journal but before the records is repaired on the next launch', async () => {
    await storageForTests.set(keys.journal, { run: run('r1'), snapshot, progress })
    expect(await listRuns()).toHaveLength(0)
    expect(await recoverJournal()).toBe(true)
    expect(await listRuns()).toHaveLength(1)
    expect(await getSnapshot(car.revisionId)).not.toBeNull()
    expect(await getProgress('sig')).not.toBeNull()
    expect(await recoverJournal()).toBe(false)
  })

  it('nothing to repair when the last save finished', async () => {
    await commitRun({ run: run('r1'), snapshot, progress })
    expect(await recoverJournal()).toBe(false)
  })
})
