import type { RunRecord } from '../src'
import { describe, expect, it } from 'vitest'
import { CHALLENGES, comparisonText, crossesGate, delta, formatPrimary, formatRunClock, greatRunText, initialRun, settingsSignature, startRun, stepRun, updateProgress } from '../src'

const sprint = CHALLENGES.find(c => c.id === 'kitchen_sprint')!
const build = { partCount: 10, mass: 1, wheelCount: 4, wheelSignature: 'a' }
function record(id: string, time: number, eligible = true): RunRecord {
  return {
    id,
    carSnapshotId: 's',
    carId: 'c',
    carName: 'x',
    challengeId: sprint.id,
    challengeVersion: 1,
    physicsVersion: 1,
    surfaceSignature: 'v1',
    settings: { steeringHelp: true, motor: false, camera: 'chase' },
    startedAt: 0,
    endedAt: 1,
    status: 'finished',
    endReason: null,
    metrics: { time },
    peakSpeed: 3,
    resets: eligible ? 0 : 1,
    practiceReasons: eligible ? [] : ['reset'],
    eligible,
    replayId: null,
    build,
  }
}

describe('gates and finishing (AC18)', () => {
  const sample = (tick: number, z: number) => ({ tick, position: [0, 0, z] as [number, number, number], forwardSpeed: 3, speed: 3, brake: 0, throttle: 0, lateralSpeed: 0, hitSolid: false, groundedWheels: 4, wheelCount: 4, upsideDown: false, wheelspin: false })

  it('a finish only counts after every checkpoint, in order', () => {
    let run = startRun(initialRun(), 0)
    // Jump straight to the finish line without passing the checkpoints.
    run = stepRun(run, sample(1, 12), sprint, 60)
    run = stepRun(run, sample(2, 14), sprint, 60)
    expect(run.status).toBe('running')
    expect(run.metrics.time).toBeUndefined()
  })

  it('a clean run finishes with a time measured from the start tick', () => {
    let run = startRun(initialRun(), 0)
    const zs = [0.7, 5.5, 10.6, 12, 14]
    zs.forEach((z, i) => {
      run = stepRun(run, sample(60 * (i + 1), z), sprint, 60)
    })
    expect(run.status).toBe('finished')
    expect(run.metrics.time).toBe(5)
  })

  it('crossing backwards does not count', () => {
    const gate = sprint.finish!
    expect(crossesGate([0, 0, 15], [0, 0, 12], gate)).toBe(false)
    expect(crossesGate([0, 0, 12], [0, 0, 15], gate)).toBe(true)
  })

  it('falling off ends the run with no time', () => {
    let run = startRun(initialRun(), 0)
    run = stepRun(run, { ...sample(10, 3), position: [0, -3, 3] }, sprint, 60)
    expect(run.status).toBe('ended')
    expect(run.endReason).toBe('fell')
    expect(run.metrics.time).toBeUndefined()
  })
})

describe('results and comparison (AC23)', () => {
  it('lower time is an improvement', () => {
    expect(delta(sprint, 5, 6).direction).toBe('better')
    expect(delta(sprint, 7, 6).direction).toBe('worse')
    expect(comparisonText(sprint, 5.4, 5.8)).toMatch(/0\.4 seconds quicker/)
  })

  it('signatures differ when steering help differs, and not when only the build differs', () => {
    const a = settingsSignature(sprint, { steeringHelp: true, motor: false, camera: 'chase' })
    expect(settingsSignature(sprint, { steeringHelp: false, motor: false, camera: 'chase' })).not.toBe(a)
    expect(settingsSignature(sprint, { steeringHelp: true, motor: false, camera: 'high' })).toBe(a)
  })

  it('the first eligible run sets the best; a practice run never does', () => {
    const first = updateProgress(undefined, record('r1', 6), sprint, 'sig')
    expect(first.isPersonalBest).toBe(true)
    const practice = updateProgress(first.progress, record('r2', 4, false), sprint, 'sig')
    expect(practice.isPersonalBest).toBe(false)
    expect(practice.progress.bestValue).toBe(6)
    const better = updateProgress(first.progress, record('r3', 5), sprint, 'sig')
    expect(better.isPersonalBest).toBe(true)
    expect(better.previousBest).toBe(6)
  })
})

describe('the words on a result', () => {
  const challenge = (id: string) => CHALLENGES.find(c => c.id === id)!

  it('says what a Great run needs in the metric\'s own direction and format', () => {
    expect(greatRunText(challenge('kitchen_sprint'))).toBe('Great run: 00:03.6 or quicker')
    expect(greatRunText(challenge('kitchen_acceleration'))).toBe('Great run: 0.70 s or quicker')
    expect(greatRunText(challenge('kitchen_braking'))).toBe('Great run: 1.20 m or less')
    expect(greatRunText(challenge('kitchen_drift'))).toBe('Great run: 90 pts or more')
    expect(greatRunText(challenge('kitchen_coast'))).toBe('Great run: 2.30 m/s or more')
    expect(greatRunText(challenge('garden_jump'))).toBe('Great run: 0.90 m or more')
  })

  it('shows a time as a clock and other numbers with their unit', () => {
    expect(formatPrimary(sprint.primary, 65.34)).toBe('01:05.3')
    expect(formatPrimary(challenge('kitchen_drift').primary, 61.6)).toBe('62 pts')
    expect(formatPrimary(challenge('garage_crash').primary, 6)).toBe('6 m/s')
    expect(formatPrimary(challenge('garage_smash').primary, 31)).toBe('31 bricks')
    expect(formatPrimary(sprint.primary, undefined)).toBe('Not measured')
  })

  it('a clock never shows 60 seconds', () => {
    expect(formatRunClock(59.96)).toBe('01:00.0')
    expect(formatRunClock(0)).toBe('00:00.0')
  })
})

describe('the previous finished run is kept on the progress record', () => {
  it('points at the last finished run, so a result can find the one before without reading every run', () => {
    const first = updateProgress(undefined, record('r1', 5), sprint, 'sig').progress
    expect(first.lastFinishedRunId).toBe('r1')
    const ended = updateProgress(first, { ...record('r2', 0), status: 'ended', metrics: {} }, sprint, 'sig').progress
    expect(ended.lastFinishedRunId).toBe('r1')
    const second = updateProgress(ended, record('r3', 4), sprint, 'sig').progress
    expect(second.lastFinishedRunId).toBe('r3')
  })

  it('a record saved before it was kept stays unknown until a run finishes', () => {
    const old = { signature: 'sig', challengeId: sprint.id, bestRunId: 'r1', bestValue: 5, finished: true, great: false, lastRunId: 'r1', attempts: 1 }
    expect(updateProgress(old, { ...record('r2', 0), status: 'ended', metrics: {} }, sprint, 'sig').progress.lastFinishedRunId).toBeUndefined()
    expect(updateProgress(old, record('r3', 4), sprint, 'sig').progress.lastFinishedRunId).toBe('r3')
  })
})
