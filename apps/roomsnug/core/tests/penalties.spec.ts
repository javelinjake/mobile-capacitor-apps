import { describe, expect, it } from 'vitest'
import { DEFAULT_CONFIG, kickRoles, matchDecided, penaltiesRanking, RoomError, zoneColumn } from '../src'
import { Table } from './helpers'

const config = DEFAULT_CONFIG

function start(players: number) {
  const table = new Table(players)
  table.send(0, { t: 'host.start', game: 'penalties' })
  table.wait(config.room.introMs)
  return table
}

/** Plays one kick in every match: `aim` and `dive` choose the zones from the match and the kick. */
function playKick(table: Table, aim: (kick: number) => number, dive: (kick: number) => number) {
  const { kick, matches } = table.penalties
  for (const match of matches.filter(item => !item.done)) {
    const { shooter, keeper } = kickRoles(match, kick)
    table.send(shooter, { t: 'pens.choose', kick, zone: aim(kick) })
    table.send(keeper, { t: 'pens.choose', kick, zone: dive(kick) })
  }
  expect(table.penalties.phase).toBe('resolve')
  table.wait(config.penalties.resolveMs)
}

describe('penalties', () => {
  it('pairs everyone at random, and with an odd number one player watches', () => {
    const table = start(5)
    const { matches, bye } = table.penalties
    expect(matches).toHaveLength(2)
    expect(new Set([...matches.flatMap(match => [match.a, match.b]), bye]).size).toBe(5)
    expect(start(4).penalties.bye).toBeNull()
  })

  it('saves a shot when the keeper picks the same column, high or low', () => {
    expect([0, 1, 2, 3, 4, 5].map(zone => zoneColumn(zone, config))).toEqual([0, 1, 2, 0, 1, 2])
    const table = start(2)
    const [match] = table.penalties.matches
    // Top left against low left: same column, a save.
    table.send(match.a, { t: 'pens.choose', kick: 0, zone: 0 })
    expect(table.penalties.phase).toBe('aim')
    table.send(match.b, { t: 'pens.choose', kick: 0, zone: 3 })
    expect(table.penalties.matches[0]).toMatchObject({ goals: [0, 0], saves: [0, 1], last: { shooter: match.a, aim: 0, dive: 3, goal: false } })
    table.wait(config.penalties.resolveMs)
    // Now b shoots top right and a dives middle: a goal.
    table.send(match.b, { t: 'pens.choose', kick: 1, zone: 2 })
    table.send(match.a, { t: 'pens.choose', kick: 1, zone: 4 })
    expect(table.penalties.matches[0]).toMatchObject({ goals: [0, 1], last: { shooter: match.b, goal: true } })
  })

  it('locks a choice in and refuses one for another kick or an unknown zone', () => {
    const table = start(2)
    const [match] = table.penalties.matches
    table.send(match.a, { t: 'pens.choose', kick: 0, zone: 1 })
    table.send(match.a, { t: 'pens.choose', kick: 0, zone: 2 })
    expect(table.penalties.matches[0].choices[match.a]).toBe(1)
    expect(() => table.send(match.b, { t: 'pens.choose', kick: 1, zone: 1 })).toThrow(RoomError)
    expect(() => table.send(match.b, { t: 'pens.choose', kick: 0, zone: 6 })).toThrow(RoomError)
  })

  it('picks a missing choice at random at the deadline', () => {
    const table = start(2)
    table.wait(config.penalties.kickMs)
    const { last } = table.penalties.matches[0]
    expect(table.penalties.phase).toBe('resolve')
    expect(last!.aim).toBeGreaterThanOrEqual(0)
    expect(last!.aim).toBeLessThan(6)
    expect(last!.goal).toBe(zoneColumn(last!.aim, config) !== zoneColumn(last!.dive, config))
  })

  it('plays five kicks each and ends when one side leads', () => {
    const table = start(2)
    // a (even kicks) always scores; b (odd kicks) is always saved.
    for (let kick = 0; kick < 10; kick++)
      playKick(table, () => 0, current => (current % 2 === 0 ? 1 : 0))
    expect(table.penalties.phase).toBe('results')
    expect(table.penalties.matches[0]).toMatchObject({ goals: [5, 0], saves: [5, 0], done: true })
  })

  it('goes to sudden death when level, for up to three rounds, and then it is a draw', () => {
    const table = start(2)
    for (let kick = 0; kick < 10; kick++)
      playKick(table, () => 0, () => 1)
    expect(table.penalties).toMatchObject({ phase: 'aim', kick: 10 })
    for (let kick = 10; kick < 16; kick++)
      playKick(table, () => 0, () => 0)
    expect(table.penalties.phase).toBe('results')
    expect(table.penalties.matches[0]).toMatchObject({ goals: [5, 5], done: true })
  })

  it('ends sudden death as soon as a round leaves one side ahead', () => {
    const table = start(2)
    for (let kick = 0; kick < 10; kick++)
      playKick(table, () => 0, () => 1)
    playKick(table, () => 0, () => 1)
    expect(table.penalties.phase).toBe('aim')
    playKick(table, () => 0, () => 0)
    expect(table.penalties.phase).toBe('results')
    expect(table.penalties.matches[0].goals).toEqual([6, 5])
  })

  it('knows when a match is decided', () => {
    const match = { a: 'a', b: 'b', goals: [3, 3] as [number, number], saves: [0, 0] as [number, number], choices: {}, last: null, done: false }
    expect(matchDecided({ ...match, goals: [5, 0] }, 9, config)).toBe(false)
    expect(matchDecided({ ...match, goals: [5, 0] }, 10, config)).toBe(true)
    expect(matchDecided(match, 10, config)).toBe(false)
    expect(matchDecided({ ...match, goals: [4, 3] }, 11, config)).toBe(false)
    expect(matchDecided(match, 16, config)).toBe(true)
  })

  it('ranks by goals scored, then saves made, with the watcher last', () => {
    const table = start(3)
    const state = table.penalties
    const ranked = penaltiesRanking({
      ...state,
      matches: [{ ...state.matches[0], goals: [3, 3], saves: [1, 2] }],
    })
    const [match] = state.matches
    expect(ranked.map(row => [row.playerId, row.rank, row.watched])).toEqual([[match.b, 1, false], [match.a, 2, false], [state.bye, 3, true]])
  })
})
