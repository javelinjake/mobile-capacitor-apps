import { describe, expect, it } from 'vitest'
import { DEFAULT_CONFIG, groupOf, groupSizes, RoomError, viewFor } from '../src'
import { Table } from './helpers'

const config = DEFAULT_CONFIG

function start(players: number) {
  const table = new Table(players)
  table.send(0, { t: 'host.start', game: 'sounds' })
  table.wait(config.room.introMs)
  return table
}

const mates = (table: Table, id: string) => groupOf(table.sounds, id)!.players.filter(other => other !== id)

describe('sounds like trouble', () => {
  it('pairs everyone up, with a trio when the numbers are odd', () => {
    expect(groupSizes(4)).toEqual([2, 2])
    expect(groupSizes(5)).toEqual([2, 3])
    expect(groupSizes(12)).toEqual([2, 2, 2, 2, 2, 2])
    const table = start(7)
    const { groups } = table.sounds
    expect(groups.map(group => group.players.length)).toEqual([2, 2, 3])
    expect(new Set(groups.flatMap(group => group.players)).size).toBe(7)
    // One family a round, a different sound for each group.
    expect(new Set(groups.map(group => group.sound.id)).size).toBe(3)
    expect(groups.every(group => group.sound.id.startsWith(`sound-${table.sounds.family!.id.slice(-1)}`))).toBe(true)
  })

  it('shows each player their own sound only, and how many share it', () => {
    const table = start(5)
    const trio = table.sounds.groups.find(group => group.players.length === 3)!
    const seen = viewFor(table.room, trio.players[0], config).game!
    expect(seen).toMatchObject({ kind: 'sounds', yourSound: trio.sound, matches: 2 })
    expect(JSON.stringify(seen)).not.toContain('"groups"')
    expect(viewFor(table.room, null, config).game).toMatchObject({ yourSound: null, matches: 0 })
  })

  it('scores 2 for each right name and takes 1 for each wrong one', () => {
    const table = start(4)
    table.wait(config.sounds.lookMs)
    expect(table.sounds.phase).toBe('perform')
    const [a, b] = table.sounds.groups[0].players
    const [c] = table.sounds.groups[1].players
    table.send(a, { t: 'sounds.pick', round: 0, playerIds: [b] })
    table.send(b, { t: 'sounds.pick', round: 0, playerIds: [c] })
    table.send(c, { t: 'sounds.pick', round: 0, playerIds: [b] })
    table.send(c, { t: 'sounds.pick', round: 0, playerIds: mates(table, c) })
    table.wait(config.sounds.performMs)
    expect(table.sounds.reveal!.gained).toMatchObject({ [a]: 2, [b]: -1, [c]: 2 })
  })

  it('refuses more names than there are matches, yourself, or a stranger', () => {
    const table = start(4)
    const [a] = table.sounds.groups[0].players
    const others = table.sounds.players.filter(id => id !== a)
    expect(() => table.send(a, { t: 'sounds.pick', round: 0, playerIds: others.slice(0, 2) })).toThrow(RoomError)
    expect(() => table.send(a, { t: 'sounds.pick', round: 0, playerIds: [a] })).toThrow(RoomError)
    expect(() => table.send(a, { t: 'sounds.pick', round: 0, playerIds: ['nobody'] })).toThrow(RoomError)
  })

  it('plays three rounds with a new family each, then ranks by points and names found', () => {
    const table = start(4)
    const families = new Set<string>()
    for (let round = 0; round < config.sounds.rounds; round++) {
      families.add(table.sounds.family!.id)
      table.wait(config.sounds.lookMs)
      for (const id of table.sounds.players)
        table.send(id, { t: 'sounds.pick', round, playerIds: id === 'p0' ? mates(table, id) : [] })
      table.wait(config.sounds.performMs)
      table.wait(config.sounds.revealMs)
    }
    expect(families.size).toBe(config.sounds.rounds)
    expect(table.sounds.phase).toBe('results')
    expect(table.sounds.scores.p0).toBe(config.sounds.rounds * config.sounds.rightPoints)
    expect(table.room.lastGain.p0).toBe(config.leaderboard.points[0])
  })
})
