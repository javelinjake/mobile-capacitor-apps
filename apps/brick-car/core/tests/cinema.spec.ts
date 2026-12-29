import type { Moment, Vec3 } from '../src'
import { describe, expect, it } from 'vitest'
import { FILM, filmAt, filmLength, planShots, TrackKeeper } from '../src'

const crash: Moment = { kind: 'crash', at: 10, from: 7.6, to: 11.3, point: [0, 0.3, 14], heading: [0, 0, 1], takeoff: null, strength: 7 }
const jump: Moment = { kind: 'jump', at: 5, from: 3, to: 6.3, point: [0, 0.3, 6], heading: [0, 0, 1], takeoff: { at: 4.2, point: [0, 2, 0] }, strength: 4 }
const open = () => 1
const options = { radius: 0.5, clear: open }

describe('the slow-motion film', () => {
  it('shows a crash from at least three different places, slowly, with the hit in every one', () => {
    const shots = planShots(crash, options)
    expect(shots.length).toBeGreaterThanOrEqual(3)
    for (const shot of shots) {
      expect(shot.rate).toBeLessThan(0.5)
      expect(shot.from).toBeLessThan(crash.at)
      expect(shot.to).toBeGreaterThan(crash.at)
    }
    shots.forEach((a, i) => shots.slice(i + 1).forEach(b => expect(Math.hypot(...a.eye.map((value, axis) => value - b.eye[axis]!))).toBeGreaterThan(0.8)))
    // Long enough to enjoy, short enough to sit through.
    expect(filmLength(shots)).toBeGreaterThan(5)
    expect(filmLength(shots)).toBeLessThan(11)
  })

  it('shows a jump leaving the ramp, in the air and coming down', () => {
    const shots = planShots(jump, options)
    expect(shots[0]!.from).toBeLessThan(jump.takeoff!.at)
    expect(shots.at(-1)!.to).toBeGreaterThan(jump.at)
    expect(shots.some(shot => shot.from <= 4.6 && shot.to >= 4.6)).toBe(true)
  })

  it('never puts the camera under the floor, or shows a time there is no picture of', () => {
    for (const moment of [crash, jump, { ...crash, from: 9.95, to: 10.1 }]) {
      for (const shot of planShots(moment, options)) {
        expect(shot.eye[1]).toBeGreaterThan(0.1)
        expect(shot.from).toBeGreaterThanOrEqual(moment.from)
        expect(shot.to).toBeLessThanOrEqual(moment.to)
      }
    }
  })

  it('films from the side with the better view, and comes closer when neither is clear', () => {
    const leftBlocked = planShots(crash, { radius: 0.5, clear: (_: Vec3, to: Vec3) => to[0] > 0 ? 0.3 : 1 })
    expect(leftBlocked.every(shot => shot.eye[0] < 0)).toBe(true)
    const far = planShots(crash, options)[0]!
    const near = planShots(crash, { radius: 0.5, clear: () => 0.5 })[0]!
    expect(Math.abs(near.eye[0])).toBeLessThan(Math.abs(far.eye[0]))
  })

  it('plays the shots one after another and then ends', () => {
    const shots = planShots(crash, options)
    expect(filmAt(shots, 0)).toMatchObject({ index: 0, time: shots[0]!.from })
    const second = filmAt(shots, (shots[0]!.to - shots[0]!.from) / shots[0]!.rate + 0.01)!
    expect(second.index).toBe(1)
    expect(second.time).toBeCloseTo(shots[1]!.from, 2)
    expect(filmAt(shots, filmLength(shots) + 0.01)).toBeNull()
    expect(FILM.liveRate).toBeLessThan(1)
  })
})

describe('what a replay keeps besides the car', () => {
  const at = (z: number) => ({ position: [0, 0, z], rotation: [0, 0, 0, 1] })

  it('starts a track for a piece when it comes off, and closes it when the car is put back together', () => {
    const keeper = new TrackKeeper()
    keeper.record(0, { clumps: [], rivals: [], loose: [] })
    keeper.record(1, { clumps: [{ ids: ['a'], ...at(0) }], rivals: [], loose: [] })
    keeper.record(2, { clumps: [{ ids: ['a'], ...at(1) }, { ids: ['b', 'c'], ...at(0) }], rivals: [], loose: [] })
    keeper.record(3, { clumps: [], rivals: [], loose: [] })
    expect(keeper.clumps.map(track => [track.ids, track.samples.length / 8, track.until])).toEqual([[['a'], 2, 3], [['b', 'c'], 1, 3]])
  })

  it('writes down loose things only while they move, from where they lay', () => {
    const keeper = new TrackKeeper()
    for (const [time, z] of [[0, 0], [1, 0], [2, 0], [3, 0.5], [4, 1], [5, 1], [6, 1]] as const)
      keeper.record(time, { clumps: [], rivals: [], loose: [at(z), at(9)] })
    expect(keeper.looseTracks).toHaveLength(1)
    const { index, samples } = keeper.looseTracks[0]!
    expect(index).toBe(0)
    expect(samples.filter((_, part) => part % 8 === 0)).toEqual([2, 3, 4])
    expect(samples.filter((_, part) => part % 8 === 3)).toEqual([0, 0.5, 1])
  })
})
