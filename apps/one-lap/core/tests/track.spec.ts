import { describe, expect, it } from 'vitest'
import { bendAt, cornersOf, cornerSteps, driveWithRobot, feelOf, KINDS, makeTrack, roundPoints, trailOf } from '../src'
import { harbourHairpins } from './tracks'

describe('making a track', () => {
  it('makes the same one from the same number', () => {
    expect(makeTrack(5)).toEqual(makeTrack(5))
    expect(makeTrack(5)!.points).not.toEqual(makeTrack(6)!.points)
  })

  it('knows what each day of the week is like', () => {
    const feels = ['2026-12-21', '2026-12-22', '2026-12-24', '2026-12-25', '2026-12-26', '2026-12-27'].map(day => feelOf(day))
    expect(feels).toEqual(['Quick and open', 'Mixed', 'Mixed', 'Short and fiddly', 'Long', 'Long and fiddly'])
  })
})

describe('corners', () => {
  const corners = cornersOf(harbourHairpins)

  it('finds them in order, turning the way the road does', () => {
    expect(corners.length).toBeGreaterThan(6)
    expect(corners.map(corner => corner.number)).toEqual(corners.map((_, i) => i + 1))
    for (const corner of corners)
      expect(Math.sign(bendAt(harbourHairpins.points, corner.at))).toBe(corner.way === 'right' ? 1 : -1)
  })

  it('times them so that they add up to the lap', () => {
    const { steps, changes } = driveWithRobot(harbourHairpins)
    const { reached } = trailOf(harbourHairpins, changes)!
    const times = cornerSteps(corners, reached, steps!)
    expect(times.reduce((sum, one) => sum + one, 0)).toBe(steps)
    expect(Math.min(...times)).toBeGreaterThan(20)
  })

  it('finds some on every kind of track', () => {
    for (const day of ['2026-12-21', '2026-12-25', '2026-12-26', '2026-12-27']) {
      const track = { points: roundPoints(makeTrack(4, KINDS[feelOf(day)])!.points) }
      expect(cornersOf(track).length).toBeGreaterThan(4)
    }
  })
})
