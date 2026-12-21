import { describe, expect, it } from 'vitest'
import { DEFAULT_CONFIG, dishCount, gameTick, rankBy, RoomError, serveDishes, viewFor } from '../src'
import { Table } from './helpers'

const config = DEFAULT_CONFIG

function start(players: number) {
  const table = new Table(players)
  table.send(0, { t: 'host.start', game: 'roastie' })
  table.wait(config.room.introMs)
  return table
}

const dishes = (table: Table) => table.roastie.menu!.dishes.map(dish => dish.id)

describe('the last roastie', () => {
  it('serves more dishes to a bigger room, always the best and the worst', () => {
    expect([2, 5, 6, 8, 9, 12].map(players => dishCount(players, config))).toEqual([3, 3, 4, 4, 5, 5])
    const menu = [6, 5, 3, 2, 1].map(points => ({ id: `d${points}`, name: `${points}`, points }))
    expect(serveDishes(menu, 3).map(dish => dish.points)).toEqual([6, 3, 1])
    expect(serveDishes(menu, 4).map(dish => dish.points)).toEqual([6, 5, 2, 1])
    expect(serveDishes(menu, 5)).toHaveLength(5)
    expect(start(7).roastie.menu!.dishes).toHaveLength(4)
  })

  it('scores a dish you have to yourself and nothing for a clash', () => {
    const table = start(3)
    const [best, middle] = dishes(table)
    table.send(0, { t: 'roastie.pick', round: 0, dishId: best })
    table.send(1, { t: 'roastie.pick', round: 0, dishId: best })
    table.send(2, { t: 'roastie.pick', round: 0, dishId: middle })
    table.wait(config.roastie.settleMs)
    expect(table.roastie.phase).toBe('reveal')
    expect(table.roastie.reveal!.gained).toEqual({ p0: 0, p1: 0, p2: 3 })
    expect(table.roastie.scores).toEqual({ p0: 0, p1: 0, p2: 3 })
  })

  it('leaves the game untouched by a tick that changes nothing once everyone has picked', () => {
    const table = start(3)
    const [best] = dishes(table)
    for (const player of [0, 1, 2])
      table.send(player, { t: 'roastie.pick', round: 0, dishId: best })
    expect(table.roastie.phase).toBe('pick')
    expect(gameTick(table.room, table.ctx).game).toBe(table.room.game)
  })

  it('lets a pick change until the round closes, and keeps picks secret until then', () => {
    const table = start(3)
    const [best, middle, worst] = dishes(table)
    table.send(0, { t: 'roastie.pick', round: 0, dishId: best })
    table.send(0, { t: 'roastie.pick', round: 0, dishId: worst })
    table.send(1, { t: 'roastie.pick', round: 0, dishId: middle })
    const seenBy1 = viewFor(table.room, 'p1', config).game
    expect(seenBy1).toMatchObject({ kind: 'roastie', decided: ['p0', 'p1'], yourPick: middle, reveal: null })
    expect(seenBy1).not.toHaveProperty('picks')
    table.wait(config.roastie.pickMs)
    expect(table.roastie.reveal!.picks).toEqual({ p0: worst, p1: middle })
  })

  it('closes the round soon after the last pick, but never later than its deadline', () => {
    const table = start(2)
    const [best, middle] = dishes(table)
    table.send(0, { t: 'roastie.pick', round: 0, dishId: best })
    table.wait(1_000)
    expect(table.roastie.phase).toBe('pick')
    const deadline = table.roastie.deadlineAt
    table.send(1, { t: 'roastie.pick', round: 0, dishId: middle })
    expect(table.roastie.deadlineAt).toBe(Math.min(deadline, table.now + config.roastie.settleMs))
    table.wait(config.roastie.settleMs)
    expect(table.roastie.phase).toBe('reveal')
  })

  it('does not wait for a player who has gone away', () => {
    const table = start(3)
    const [best, middle] = dishes(table)
    table.apply({ t: 'gone', playerId: 'p2' })
    table.send(0, { t: 'roastie.pick', round: 0, dishId: best })
    table.send(1, { t: 'roastie.pick', round: 0, dishId: middle })
    table.wait(config.roastie.settleMs)
    expect(table.roastie.phase).toBe('reveal')
    expect(table.roastie.reveal!.gained.p2).toBe(0)
  })

  it('refuses a dish off the menu and a pick for another round', () => {
    const table = start(2)
    expect(() => table.send(0, { t: 'roastie.pick', round: 0, dishId: 'gravy-boat' })).toThrow(RoomError)
    expect(() => table.send(0, { t: 'roastie.pick', round: 1, dishId: dishes(table)[0] })).toThrow(RoomError)
  })

  it('doubles the final round and ranks by points, then by dishes had alone', () => {
    const table = start(2)
    for (let round = 0; round < config.roastie.rounds; round++) {
      const [best, , worst] = dishes(table)
      // p0 takes the best every time; p1 takes the worst, except in the final round where they clash.
      table.send(0, { t: 'roastie.pick', round, dishId: best })
      table.send(1, { t: 'roastie.pick', round, dishId: round === config.roastie.rounds - 1 ? best : worst })
      table.wait(config.roastie.settleMs)
      expect(table.roastie.reveal!.multiplier).toBe(round === config.roastie.rounds - 1 ? config.roastie.finalMultiplier : 1)
      table.wait(config.roastie.revealMs)
    }
    expect(table.roastie.phase).toBe('results')
    expect(table.roastie.scores).toEqual({ p0: 6 * 5, p1: 1 * 5 })
    expect(table.room.lastGain).toEqual({ p0: config.leaderboard.points[0], p1: config.leaderboard.points[1] })
  })

  it('deals menus the room has not had until it runs out', () => {
    const table = start(2)
    const first = table.roastie.menuIds
    expect(new Set(first).size).toBe(config.roastie.rounds)
    table.send(0, { t: 'host.end' })
    table.send(0, { t: 'host.start', game: 'roastie' })
    // Eight menus in the test content, six used: the next game has the last two, then the deck is shuffled back in.
    expect(table.roastie.menuIds).toEqual(expect.arrayContaining(['menu-0', 'menu-1', 'menu-2', 'menu-3', 'menu-4', 'menu-5', 'menu-6', 'menu-7'].filter(id => !first.includes(id))))
  })

  it('ranks level players together', () => {
    const ranked = rankBy([{ playerId: 'a', s: 3 }, { playerId: 'b', s: 5 }, { playerId: 'c', s: 3 }], row => [row.s])
    expect(ranked.map(row => [row.playerId, row.rank])).toEqual([['b', 1], ['a', 2], ['c', 2]])
  })
})
