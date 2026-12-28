import { daysOf, differenceBetween, driveWithRobot, LEVELS, problemsWith, replay, ROBOTS, seasonById, starsFor, starTimes, TOO_ALIKE, TRACKS_COMPARED } from '@ld/one-lap-core'
import { describe, expect, it } from 'vitest'
import { allTracks, LEVELS_MADE, SEASONS_MADE } from '../src'

const SETS = [...Object.entries(SEASONS_MADE), ['levels', LEVELS_MADE] as const]

describe.each(SETS)('%s', (_, tracks) => {
  it('has a name for each, short enough for a phone', () => {
    expect(tracks.map(track => track.name).filter(name => /not named/i.test(name) || name.length > 20)).toEqual([])
  })

  it('has only tracks that can be driven, by anybody, with stars that take some driving', () => {
    expect(tracks.flatMap(track => problemsWith(track).map(problem => `${track.name}: ${problem}`))).toEqual([])
  })

  it('replays a lap of every one to exactly the same time, once it has been saved and read', () => {
    for (const track of tracks) {
      for (const pace of ['normal', 'slower'] as const) {
        const { steps, changes } = track.quick[pace]
        expect(replay(track, JSON.parse(JSON.stringify(changes)), pace), track.name).toBe(steps)
      }
    }
  })

  it('never has one that looks like any of the ten before it', () => {
    tracks.forEach((track, i) => {
      for (const before of tracks.slice(Math.max(0, i - TRACKS_COMPARED), i))
        expect(differenceBetween(track.points, before.points), `${track.name} and ${before.name}`).toBeGreaterThanOrEqual(TOO_ALIKE)
    })
  })
})

it('has a track for every day of a season, in order', () => {
  for (const [id, tracks] of Object.entries(SEASONS_MADE))
    expect(tracks.map(track => track.id)).toEqual(daysOf(seasonById(id)!))
})

it('has a track for every level, in order', () => {
  expect(LEVELS_MADE.map(track => track.id)).toEqual(LEVELS.map(level => level.id))
})

it('never uses a name twice', () => {
  const names = allTracks().map(track => track.name)
  expect(new Set(names).size).toBe(names.length)
})

it('lets an ordinary driver earn a star on every track of the first cup', () => {
  const stuck = LEVELS_MADE.slice(0, 10).filter(track => starsFor(driveWithRobot(track, ROBOTS.ordinary).steps!, starTimes(track.quick.normal.steps)) === 0)
  expect(stuck.map(track => track.name)).toEqual([])
})
