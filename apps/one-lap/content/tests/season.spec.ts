import { DAYS_COMPARED, daysOf, differenceBetween, driveWithRobot, problemsWith, replay, seasonById, TOO_ALIKE } from '@ld/one-lap-core'
import { describe, expect, it } from 'vitest'
import { SEASONS_MADE } from '../src'

describe.each(Object.entries(SEASONS_MADE))('%s', (id, tracks) => {
  it('has a track for every day, in order', () => {
    expect(tracks.map(track => track.day)).toEqual(daysOf(seasonById(id)!))
  })

  it('has a name for each, all different', () => {
    const names = tracks.map(track => track.name)
    expect(new Set(names).size).toBe(names.length)
    expect(names.filter(name => /not named/i.test(name) || name.length > 20)).toEqual([])
  })

  it('has only tracks that can be driven, by anybody', () => {
    expect(tracks.flatMap(track => problemsWith(track.day, track.points).map(problem => `${track.name}: ${problem}`))).toEqual([])
  })

  it('replays a lap of every one to exactly the same time', () => {
    for (const track of tracks) {
      for (const pace of ['normal', 'slower'] as const) {
        const { steps, changes } = driveWithRobot(track, undefined, pace)
        expect(steps, track.name).not.toBeNull()
        expect(replay(track, JSON.parse(JSON.stringify(changes)), pace), track.name).toBe(steps)
      }
    }
  })

  it('never has one that looks like any of the ten before it', () => {
    tracks.forEach((track, i) => {
      for (const before of tracks.slice(Math.max(0, i - DAYS_COMPARED), i)) {
        expect(differenceBetween(track.points, before.points), `${track.name} and ${before.name}`).toBeGreaterThanOrEqual(TOO_ALIKE)
      }
    })
  })
})
