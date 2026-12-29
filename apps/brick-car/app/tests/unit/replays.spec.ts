import type { ReplayRecord } from '@ld/brick-car-core'
import { applyCommand, CHALLENGES, compileVehicle, createStarter, getDefinition, initialRun, ReplayRecorder, startRun } from '@ld/brick-car-core'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { saveRun } from '@/lib/run-session'
import { getRun, getSnapshot, saveCar, storageForTests } from '@/lib/storage/db'
import { getReplay, rebalanceReplays, storeReplay } from '@/lib/storage/replays'

const car = createStarter('racer', 0, () => 0.3)
const definition = CHALLENGES.find(challenge => challenge.id === 'kitchen_sprint')!

function replay(id: string, runId: string, createdAt: number, sizeBytes = 100): ReplayRecord {
  return {
    schemaVersion: 2,
    id,
    runId,
    carSnapshotId: car.revisionId,
    wheelCount: 0,
    stride: 8,
    samples: [],
    events: [],
    cameraHints: [],
    clumps: [],
    rivals: [],
    loose: [],
    moment: null,
    duration: 1,
    sizeBytes,
    pinned: false,
    createdAt,
  }
}

beforeEach(async () => {
  for (const key of await storageForTests.keys())
    await storageForTests.remove(key)
})

describe('replay retention (AC22)', () => {
  it('keeps the latest and the best replay for a signature and trims the oldest others first', async () => {
    await storeReplay(replay('a', 'run-a', 1), 'sig')
    await storeReplay(replay('b', 'run-b', 2), 'sig')
    await storeReplay(replay('c', 'run-c', 3), 'sig')
    // Budget for two replays: the best (a) and the latest (c) are pinned, so only b can go.
    await rebalanceReplays('sig', 'run-a', 250)
    expect(await getReplay('a')).not.toBeNull()
    expect(await getReplay('b')).toBeNull()
    expect(await getReplay('c')).not.toBeNull()
  })
})

describe('a replay that cannot be written leaves nothing behind (storage full)', () => {
  const failOn = (prefix: string) => {
    const original = storageForTests.set
    vi.spyOn(storageForTests, 'set').mockImplementation(async (key, value) => {
      if (key.startsWith(prefix))
        throw new Error('QuotaExceededError')
      return original(key, value)
    })
  }
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('when the replay itself does not fit, no record of it is left to count against the budget', async () => {
    failOn('replay:')
    await expect(storeReplay(replay('a', 'run-a', 1), 'sig')).rejects.toThrow()
    vi.restoreAllMocks()
    expect((await storageForTests.keys()).filter(key => key.startsWith('replay'))).toEqual([])
  })

  it('when its record does not fit, the replay is not written, so it can never be stranded where eviction cannot see it', async () => {
    failOn('replaymeta:')
    await expect(storeReplay(replay('a', 'run-a', 1), 'sig')).rejects.toThrow()
    vi.restoreAllMocks()
    expect((await storageForTests.keys()).filter(key => key.startsWith('replay'))).toEqual([])
  })
})

describe('saving a run with a replay', () => {
  const finishedRun = () => ({ ...startRun(initialRun(), 0), status: 'finished' as const, startTick: 0, endTick: 300, metrics: { time: 5 }, peakSpeed: 3 })
  const vehicle = () => {
    const compiled = compileVehicle(car, getDefinition)
    if (!compiled.ok)
      throw new Error('compile')
    return compiled.vehicle
  }
  const input = (recorder: ReplayRecorder | { event: () => void, finish: () => never }) => ({
    car,
    vehicle: vehicle(),
    definition,
    run: finishedRun(),
    settings: { steeringHelp: true, motor: false, camera: 'chase' as const },
    startedAt: 1,
    endedAt: 2,
    recorder: recorder as ReplayRecorder,
  })

  it('links the replay to the run', async () => {
    const recorder = new ReplayRecorder(4)
    recorder.record(0, 0, { position: [0, 0, 0], rotation: [0, 0, 0, 1], wheels: Array.from({ length: 4 }, () => ({ steerAngle: 0, spin: 0, local: [0, 0, 0] })), speed: 0, lateralSpeed: 0, hitSolid: false, groundedWheels: 4 })
    const saved = await saveRun(input(recorder))
    expect(saved.record.replayId).not.toBeNull()
    expect((await getRun(saved.record.id))?.replayId).toBe(saved.record.replayId)
    expect(await getReplay(saved.record.replayId!)).not.toBeNull()
  })

  it('a replay that fails leaves the run and its metrics saved, with no replay', async () => {
    const broken = {
      event: () => {},
      finish: (): never => {
        throw new Error('no space')
      },
    }
    const saved = await saveRun(input(broken))
    const stored = await getRun(saved.record.id)
    expect(stored?.metrics.time).toBe(5)
    expect(stored?.replayId).toBeNull()
  })
})

describe('the run a result is compared with', () => {
  const compiled = compileVehicle(car, getDefinition)
  const save = (status: 'finished' | 'ended', endedAt: number) => {
    if (!compiled.ok)
      throw new Error('compile')
    const run = { ...startRun(initialRun(), 0), status, startTick: 0, endTick: 300, metrics: status === 'finished' ? { time: 5 } : {} }
    return saveRun({ car, vehicle: compiled.vehicle, definition, run, settings: { steeringHelp: true, motor: false, camera: 'chase' }, startedAt: endedAt - 1, endedAt })
  }

  it('is named on the run when it is saved, so the results need not read every run', async () => {
    const first = await save('finished', 10)
    expect(first.record.previousRunId).toBeNull()
    const ended = await save('ended', 20)
    expect(ended.record.previousRunId).toBe(first.record.id)
    const second = await save('finished', 30)
    expect((await getRun(second.record.id))?.previousRunId).toBe(first.record.id)
    const third = await save('finished', 40)
    expect(third.record.previousRunId).toBe(second.record.id)
  })
})

describe('historical snapshots (AC22)', () => {
  it('editing the saved car later does not change the car a past run used', async () => {
    await saveCar(car)
    const compiled = compileVehicle(car, getDefinition)
    if (!compiled.ok)
      throw new Error('compile')
    const run = { ...startRun(initialRun(), 0), status: 'finished' as const, startTick: 0, endTick: 300, metrics: { time: 5 } }
    await saveRun({ car, vehicle: compiled.vehicle, definition, run, settings: { steeringHelp: true, motor: false, camera: 'chase' }, startedAt: 1, endedAt: 2 })
    const edited = applyCommand(car, { type: 'swap-wheels', ids: car.instances.filter(i => i.defId === 'wheel_road').map(i => i.id), defId: 'wheel_offroad' }, { random: () => 0.7 })
    expect(edited.ok).toBe(true)
    if (edited.ok)
      await saveCar(edited.car)
    const old = await getSnapshot(car.revisionId)
    expect(old?.car.instances.filter(i => i.defId === 'wheel_road')).toHaveLength(4)
  })
})
