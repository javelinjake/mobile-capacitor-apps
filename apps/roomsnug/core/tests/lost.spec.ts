import type { LostView } from '../src'
import { describe, expect, it } from 'vitest'
import { DEFAULT_CONFIG, RoomError, viewFor } from '../src'
import { Table } from './helpers'

const config = DEFAULT_CONFIG
const { lost } = config

function start(count: number) {
  const table = new Table(count)
  table.send(0, { t: 'host.start', game: 'lost' })
  table.wait(config.room.introMs)
  return table
}

const viewOf = (table: Table, playerId: string) => viewFor(table.room, playerId, config).game as LostView

/** Whoever holds what `playerId`'s customer is after sends it over. Returns who sent it. */
function serve(table: Table, playerId: string) {
  const customer = table.lost.customers[playerId]!
  table.send(customer.holderId, { t: 'lost.send', itemId: customer.itemId, to: playerId })
  return customer.holderId
}

/** Something on `from`'s counter that `to`'s customer is not after. */
function wrongItem(table: Table, from: string, to: string) {
  return table.lost.counters[from].find(itemId => itemId !== table.lost.customers[to]?.itemId)!
}

describe('lost property office', () => {
  it('deals every counter and gives everyone a customer after something on another counter', () => {
    const table = start(3)
    const game = table.lost
    expect(game.phase).toBe('shift')
    for (const id of game.players) {
      expect(game.counters[id]).toHaveLength(lost.counterSize)
      const customer = game.customers[id]!
      expect(customer.holderId).not.toBe(id)
      expect(game.counters[customer.holderId]).toContain(customer.itemId)
    }
    const wanted = game.players.map(id => game.customers[id]!.itemId)
    expect(new Set(wanted).size).toBe(wanted.length)
    // The back room has at least one spare for each counter.
    expect(game.pool.length).toBeGreaterThanOrEqual(game.players.length)
  })

  it('serves a customer with the right item, tops the counter up and lets the next customer in', () => {
    const table = start(3)
    const first = table.lost.customers.p0!
    const sender = serve(table, 'p0')
    const game = table.lost
    expect(game.served.p0).toBe(1)
    expect(game.sent[sender]).toBe(1)
    expect(game.shiftTotals[0]).toBe(1)
    expect(game.counters[sender]).toHaveLength(lost.counterSize)
    expect(game.counters[sender]).not.toContain(first.itemId)
    expect(game.pool).toContain(first.itemId)
    expect(game.customers.p0!.id).not.toBe(first.id)
    expect(viewOf(table, 'p0').thanks).toMatchObject({ itemId: first.itemId, from: sender })
  })

  it('sends a wrong item back, and makes the sender wait', () => {
    const table = start(3)
    const itemId = wrongItem(table, 'p1', 'p0')
    table.send(1, { t: 'lost.send', itemId, to: 'p0' })
    expect(table.lost.counters.p1).toContain(itemId)
    expect(table.lost.served.p0).toBe(0)
    expect(table.lost.mixUps[0]).toBe(1)
    expect(viewOf(table, 'p1').miss).toMatchObject({ itemId, to: 'p0' })
    expect(() => table.send(1, { t: 'lost.send', itemId, to: 'p2' })).toThrow(RoomError)
    table.now += lost.wrongLockMs
    table.send(1, { t: 'lost.send', itemId: wrongItem(table, 'p1', 'p2'), to: 'p2' })
    expect(table.lost.mixUps[0]).toBe(2)
  })

  it('refuses sending to yourself, sending what you do not have, and sending once the shift is over', () => {
    const table = start(3)
    const mine = table.lost.counters.p0[0]
    expect(() => table.send(0, { t: 'lost.send', itemId: mine, to: 'p0' })).toThrow(RoomError)
    expect(() => table.send(0, { t: 'lost.send', itemId: table.lost.counters.p1[0], to: 'p2' })).toThrow(RoomError)
    table.wait(lost.shiftMs)
    table.now += lost.sendGraceMs
    expect(() => table.send(0, { t: 'lost.send', itemId: mine, to: 'p1' })).toThrow(RoomError)
  })

  it('lets a player send a customer away, for a moment of their time', () => {
    const table = start(4)
    const before = table.lost.customers.p2!
    table.send(2, { t: 'lost.skip', customer: before.id })
    expect(table.lost.customers.p2!.id).not.toBe(before.id)
    expect(() => table.send(2, { t: 'lost.skip', customer: table.lost.customers.p2!.id })).toThrow(RoomError)
    expect(table.lost.lockedUntil.p2).toBe(table.now + lost.skipLockMs)
  })

  it('moves a customer on when the player holding their item goes away', () => {
    const table = start(4)
    const holder = table.lost.customers.p0!.holderId
    table.apply({ t: 'gone', playerId: holder })
    table.wait(lost.checkMs)
    const customer = table.lost.customers.p0!
    expect(customer.holderId).not.toBe(holder)
    expect(table.lost.customers[holder]).toBeNull()
  })

  it('never shows anyone who holds a customer\'s item, and hides the picture on the words shift', () => {
    const table = start(4)
    expect(JSON.stringify(viewOf(table, 'p0'))).not.toContain('holderId')
    expect(viewOf(table, 'p0').customer!.item).not.toBeNull()
    table.wait(lost.shiftMs + lost.sendGraceMs)
    expect(table.lost.phase).toBe('break')
    table.wait(lost.breakMs)
    expect(table.lost.shift).toBe(1)
    const view = viewOf(table, 'p0')
    expect(view.byWords).toBe(true)
    expect(view.customer!.item).toBeNull()
    expect(view.customer!.says).toBe(table.lost.items.find(item => item.id === table.lost.customers.p0!.itemId)!.says)
    // The holder's counter never carries the words, or a phone could match them to what it hears.
    const holder = table.lost.customers.p0!.holderId
    const holderView = viewOf(table, holder)
    expect(holderView.counter!.some(item => item.id === table.lost.customers.p0!.itemId)).toBe(true)
    expect(JSON.stringify(holderView.counter)).not.toContain(view.customer!.says)
    expect(holderView.counter!.every(item => !('says' in item))).toBe(true)
    // Lookalikes: the second shift deals whole families.
    const families = new Set(table.lost.items.map(item => item.family))
    expect(table.lost.items).toHaveLength(families.size * 6)
  })

  it('plays two shifts to the results, ranked by right sends and customers served', () => {
    const table = start(3)
    serve(table, 'p0')
    serve(table, 'p1')
    table.wait(lost.shiftMs + lost.sendGraceMs)
    table.send(0, { t: 'host.next' })
    expect(table.lost.phase).toBe('shift')
    serve(table, 'p2')
    table.wait(lost.shiftMs + lost.sendGraceMs)
    expect(table.lost.phase).toBe('results')
    expect(table.lost.shiftTotals).toEqual([2, 1])
    const view = viewOf(table, 'p0')
    const total = view.ranking.reduce((sum, row) => sum + row.score, 0)
    expect(total).toBe(6)
    expect(view.ranking[0].rank).toBe(1)
  })

  it('starts a paused shift again from its first deal, with its count back to nothing', () => {
    const table = start(3)
    const deal = table.lost.deal
    serve(table, 'p0')
    table.send(0, { t: 'host.pause' })
    table.wait(60_000)
    table.send(0, { t: 'host.resume' })
    expect(table.lost.counters).toEqual(deal.counters)
    expect(table.lost.shiftTotals[0]).toBe(0)
    expect(table.lost.served.p0).toBe(0)
    table.wait(lost.checkMs)
    expect(table.lost.players.every(id => table.lost.customers[id])).toBe(true)
  })
})
