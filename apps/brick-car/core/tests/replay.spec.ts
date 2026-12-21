import type { SmartInput } from '../src'
import { describe, expect, it } from 'vitest'
import { cameraHintsFrom, frameAt, packSample, REPLAY_MARKS, ReplayRecorder, replaysToEvict, sampleStride, smartFraming, viewAt } from '../src'

function state(x: number, over: Partial<{ speed: number, lateralSpeed: number, hitSolid: boolean, groundedWheels: number }> = {}) {
  return {
    position: [x, 0.3, 0],
    rotation: [0, 0, 0, 1],
    wheels: [{ steerAngle: 0, spin: x, local: [0, -0.1, 0] }],
    speed: 3,
    lateralSpeed: 0,
    hitSolid: false,
    groundedWheels: 4,
    ...over,
  }
}

describe('replay recording and playback (AC22)', () => {
  it('samples at 15 Hz and plays back by blending between samples', () => {
    const recorder = new ReplayRecorder(1)
    for (let tick = 0; tick <= 120; tick++)
      recorder.record(tick, tick / 60, state(tick / 60))
    const replay = recorder.finish(2, { id: 'r', runId: 'run', carSnapshotId: 's', createdAt: 0 })
    expect(replay.samples.length / replay.stride).toBeGreaterThanOrEqual(30)
    expect(replay.samples.length / replay.stride).toBeLessThanOrEqual(32)
    const mid = frameAt(replay, 1.03)
    expect(mid.position[0]).toBeCloseTo(1.03, 1)
    expect(frameAt(replay, -5).position[0]).toBeCloseTo(0, 5)
    expect(frameAt(replay, 99).position[0]).toBeCloseTo(2, 1)
  })

  it('takes every tick for half a second around an impact so it is not smoothed away', () => {
    const recorder = new ReplayRecorder(1)
    for (let tick = 0; tick <= 60; tick++)
      recorder.record(tick, tick / 60, state(tick / 60, { hitSolid: tick === 30, speed: tick === 30 ? 0 : 3 }))
    const replay = recorder.finish(1, { id: 'r', runId: 'run', carSnapshotId: 's', createdAt: 0 })
    expect(replay.events.some(event => event.kind === 'impact')).toBe(true)
    const around = replay.samples.filter((_, i) => i % replay.stride === 0).filter(t => t >= 0.5 && t <= 1)
    expect(around.length).toBeGreaterThan(20)
  })

  it('records airborne and landing events and picks a side view for a jump', () => {
    const recorder = new ReplayRecorder(1)
    for (let tick = 0; tick <= 240; tick++)
      recorder.record(tick, tick / 60, state(tick / 60, { groundedWheels: tick > 120 && tick < 160 ? 0 : 4 }))
    const replay = recorder.finish(4, { id: 'r', runId: 'run', carSnapshotId: 's', createdAt: 0 })
    expect(replay.events.map(event => event.kind)).toEqual(expect.arrayContaining(['airborne', 'landing']))
    expect(viewAt(replay.cameraHints, 2.4)).toBe('side')
    expect(viewAt(replay.cameraHints, 0.1)).toBe('chase')
  })

  it('marks a slide at most once every two seconds, and only at speed', () => {
    const recorder = new ReplayRecorder(1)
    for (let tick = 0; tick <= 300; tick++)
      recorder.record(tick, tick / 60, state(tick / 60, { lateralSpeed: 0.6, speed: tick < 60 ? 1 : 3 }))
    const slides = recorder.events.filter(event => event.kind === 'slide').map(event => event.t)
    // Too slow for the first second; then one at 1 s and the next only after two more seconds.
    expect(slides[0]).toBeCloseTo(1, 5)
    expect(slides[1]! - slides[0]!).toBeGreaterThan(REPLAY_MARKS.slideGapSeconds)
    expect(slides).toHaveLength(2)
  })

  it('keeps the wheel layout so the exact car can be redrawn', () => {
    expect(sampleStride(4)).toBe(20)
    expect(packSample(1, state(0))).toHaveLength(sampleStride(1))
  })

  it('shots never overlap', () => {
    const hints = cameraHintsFrom([{ t: 1, kind: 'airborne' }, { t: 1.2, kind: 'impact' }, { t: 5, kind: 'finish' }], 8)
    for (let i = 1; i < hints.length; i++)
      expect(hints[i]!.from).toBeGreaterThanOrEqual(hints[i - 1]!.to)
  })
})

describe('replay storage budget', () => {
  it('evicts the oldest unpinned replays first and never a pinned one', () => {
    const replays = [
      { id: 'a', sizeBytes: 40, pinned: true, createdAt: 1 },
      { id: 'b', sizeBytes: 40, pinned: false, createdAt: 2 },
      { id: 'c', sizeBytes: 40, pinned: false, createdAt: 3 },
    ]
    expect(replaysToEvict(replays, 100)).toEqual(['b'])
    expect(replaysToEvict(replays, 50)).toEqual(['b', 'c'])
    expect(replaysToEvict(replays, 1000)).toEqual([])
  })
})

describe('smart camera safety (AC21)', () => {
  const calm: SmartInput = { now: 20, lastChange: 0, current: 'chase', locked: false, steering: 0, speed: 4, yawRate: 0.1, sinceImpact: 99, hazardDistance: 20, upsideDown: false, airborne: false, clearView: true }

  it('changes on a calm straight', () => {
    expect(smartFraming(calm)).toBe('high')
  })

  it('never changes within four seconds of the last change', () => {
    expect(smartFraming({ ...calm, now: 3.9 })).toBeNull()
    expect(smartFraming({ ...calm, now: 4.1 })).not.toBeNull()
  })

  it.each([
    ['locked', { locked: true }],
    ['tight bend', { yawRate: 1.4 }],
    ['heavy steering', { steering: 0.9 }],
    ['near a hazard', { hazardDistance: 1 }],
    ['after a collision', { sinceImpact: 1 }],
    ['upside down', { upsideDown: true }],
    ['poor view', { clearView: false }],
  ] as const)('stays put when %s', (_, over) => {
    expect(smartFraming({ ...calm, ...over })).toBeNull()
  })

  it('may change during a calm stretch of air', () => {
    expect(smartFraming({ ...calm, speed: 0.5, airborne: true })).not.toBeNull()
  })
})
