import type { Order, Print, Save } from '../src/rules/types'
import { describe, expect, it } from 'vitest'
import { sleep } from '../src/rules/day'
import { morningOrders, ordersItHolds, ordersToday } from '../src/rules/order-book'
import { boxUp, postParcels } from '../src/rules/orders'
import { village } from '../src/rules/village'
import { everywhere, fitted, saveWith } from './save-with'

const everyday = village.everyday.map(({ id }) => id)
/** The first of the 60, in order, that are not one of these. */
const parts = (count: number, ...not: string[]) => village.parts.map(({ id }) => id).filter(id => !not.includes(id)).slice(0, count)
const SPECIAL = ['ticket-machine-gear', 'lantern-clips', 'lens-gear']
/** A Tuesday, with the street open and room for plenty of orders. */
const tuesday = saveWith({ day: 2, open: ['home', 'street'], place: 'garage' })
const waiting = (count: number, item = 'dragon-eggs'): Order[] => Array.from({ length: count }, (_, index) => ({ id: `order-${index + 1}`, item, price: 24, note: 0 }))
const items = (save: Save) => save.orders.map(({ item }) => item)

describe('orders', () => {
  it('come two a day, and one more for every five parts you have fitted', () => {
    // 1. Set up: mornings with 0, 4, 5 and 14 parts fitted
    const mornings = [0, 4, 5, 14].map(count => ({ ...tuesday, fitted: fitted(...parts(count, ...SPECIAL)) }))

    // 2. Do one thing: count what comes
    const counts = mornings.map(save => morningOrders(village, save).orders.length)

    // 3. Check: 2, still 2, then 3 and 4
    expect(counts).toEqual([2, 2, 3, 4])
  })

  it('come faster with visitors, with a shop, and on a Friday once the market is lit', () => {
    // 1. Set up: 12 parts fitted, which is four a day, and then one thing more each time
    const twelve = { ...tuesday, fitted: fitted(...parts(12, ...SPECIAL)) }
    const visitors = { ...twelve, fitted: fitted(...parts(11, ...SPECIAL), 'ticket-machine-gear') }
    const market = { ...twelve, fitted: fitted(...parts(11, ...SPECIAL), 'lantern-clips') }

    // 2. Do one thing: count what comes on a Tuesday and on a Friday
    const counts = [twelve, visitors, { ...twelve, place: 'shop' as const }, { ...twelve, place: 'works-1' as const }, market].map(save => [ordersToday(village, save), ordersToday(village, { ...save, day: 5 })])

    // 3. Check: four more for visitors, two more for a shop or anywhere bigger, and eight more only on market day
    expect(counts).toEqual([[4, 4], [8, 8], [6, 6], [6, 6], [4, 12]])
  })

  it('stop when four are waiting for every printer you have room for', () => {
    // 1. Set up: a box room, which holds two printers, with seven orders waiting and then eight
    const seven = { ...tuesday, place: 'box-room' as const, orders: waiting(7) }
    const eight = { ...seven, orders: waiting(8) }

    // 2. Do one thing: wake up to each
    const after = [seven, eight].map(save => morningOrders(village, save))

    // 3. Check: one more fits, and then none do
    expect(ordersItHolds(village, seven)).toBe(8)
    expect(after.map(({ orders }) => orders.length)).toEqual([8, 8])
    expect(after[1]).toBe(eight)
  })

  it('wait until you can get out of the garden', () => {
    // 1. Set up: the second morning, with the gate still shut
    const save = saveWith({ minute: 21 * 60 })

    // 2. Do one thing: go to bed, and again with the gate open
    const mornings = [sleep(village, save), sleep(village, { ...save, open: ['home', 'street'] })]

    // 3. Check: nothing you could not post, and then two
    expect(mornings.map(({ orders }) => orders.length)).toEqual([0, 2])
  })

  it('are the same however often you open the app, and different every day and in every village', () => {
    // 1. Set up: one morning, the next, and the same morning in another village
    const save = { ...tuesday, fitted: fitted(...parts(20, ...SPECIAL)) }
    const mornings = [save, save, { ...save, day: 3 }, { ...save, seed: 2 }]

    // 2. Do one thing: see what each one brings
    const [first, again, next, other] = mornings.map(each => JSON.stringify(morningOrders(village, each).orders))

    // 3. Check: the first two are the same, and the others are not
    expect(again).toBe(first)
    expect(new Set([first, next, other]).size).toBe(3)
  })

  it('are for what is on your pegboard and the everyday things, at their own price', () => {
    // 1. Set up: a year of mornings with three parts on the pegboard
    const save = { ...tuesday, fitted: fitted('gate-handle', 'radio-knob', 'cup-hooks') }

    // 2. Do one thing: collect every order there is
    const orders = Array.from({ length: 365 }, (_, day) => morningOrders(village, { ...save, day: day + 2 }).orders).flat()

    // 3. Check: those six things and nothing else, each at the price on its own ticket
    const prices = Object.fromEntries(orders.map(({ item, price }) => [item, price]))
    expect(prices).toEqual({ 'gate-handle': 7, 'radio-knob': 11, 'cup-hooks': 6, 'cable-clips': 9, 'plant-pots': 14, 'dragon-eggs': 24 })
  })

  it('go round everything you sell before they repeat, so everyday things fill the gaps early on', () => {
    // 1. Set up: market day with one part on the pegboard, and with thirty
    const friday = { ...tuesday, day: 5, place: 'works-3' as const }
    const early = { ...friday, fitted: fitted('lantern-clips'), printers: [{ id: 'large', kind: 'large' as const, job: null }] }
    const late = { ...early, fitted: fitted(...parts(30, 'lens-gear')) }

    // 2. Do one thing: see what each morning brings
    const [first, second] = [early, late].map(save => items(morningOrders(village, save)))

    // 3. Check: early on it is mostly everyday things, in turn. Later nothing comes twice
    expect(first!.filter(item => everyday.includes(item)).length).toBeGreaterThanOrEqual(7)
    expect(new Set(first!.slice(0, 4)).size).toBe(4)
    expect(new Set(second).size).toBe(second!.length)
  })

  it('are never for a big thing until you can make one, and never for the lens gear', () => {
    // 1. Set up: all 60 parts fitted, without a large printer and with one, and room for every order
    const all = { ...tuesday, day: 5, open: everywhere, place: 'works-3' as const, fitted: fitted(...parts(60)) }
    const withLarge = { ...all, printers: [{ id: 'large', kind: 'large' as const, job: null }] }

    // 2. Do one thing: collect two months of Fridays
    const [without, large] = [all, withLarge].map(save => new Set(Array.from({ length: 9 }, (_, week) => items(morningOrders(village, { ...save, day: 5 + week * 7 }))).flat()))

    // 3. Check: big things only with the printer for them, and nobody orders a lighthouse
    const isBig = (id: string) => village.parts.some(part => part.id === id && part.big)
    expect([...without!].filter(isBig)).toEqual([])
    expect([...large!].filter(isBig).length).toBeGreaterThan(3)
    expect(large!.has('lens-gear')).toBe(false)
  })

  it('come from the friends of people at the stall, on a Monday', () => {
    // 1. Set up: two friends who heard about the radio knob, on a Sunday night and on a Monday night
    const save = { ...tuesday, friends: ['radio-knob', 'radio-knob'], fitted: fitted('radio-knob'), minute: 21 * 60 }

    // 2. Do one thing: go to bed each time
    const [monday, nextDay] = [7, 8].map(day => sleep(village, { ...save, day }))

    // 3. Check: both friends come first on Monday, on top of the usual two, and nobody comes on Tuesday
    expect([items(monday!).slice(0, 2), monday!.orders.length, monday!.friends]).toEqual([['radio-knob', 'radio-knob'], 4, []])
    expect([nextDay!.orders.length, nextDay!.friends.length]).toEqual([2, 2])
  })

  it('leave a friend for the Monday after when the box is full', () => {
    // 1. Set up: room for one more order, and two friends
    const save = { ...tuesday, day: 8, place: 'box-room' as const, orders: waiting(7), friends: ['radio-knob', 'cup-hooks'] }

    // 2. Do one thing: wake up on Monday
    const after = morningOrders(village, save)

    // 3. Check: the first friend got in, and the second is still to come
    expect([items(after).at(-1), after.orders.length, after.friends]).toEqual(['radio-knob', 8, ['cup-hooks']])
  })

  it('each have their own number, even after others have gone', () => {
    // 1. Set up: a morning's orders, all posted, and then another morning
    const first = morningOrders(village, tuesday)

    // 2. Do one thing: wake up again
    const second = morningOrders(village, { ...first, day: 3, orders: [] })

    // 3. Check: four different numbers
    expect([...first.orders, ...second.orders].map(({ id }) => id)).toEqual(['order-1', 'order-2', 'order-3', 'order-4'])
  })
})

describe('boxing up', () => {
  const egg = (number: number): Print => ({ part: 'dragon-eggs', plastic: 'PLA', for: `order-${number}` })
  /** Three eggs finished, a part for Bex beside them, and room in your hands for two. */
  const shelf = saveWith({ day: 2, open: ['home', 'street'], orders: waiting(3), shelf: [egg(1), { part: 'gate-handle', plastic: 'ASA' }, egg(2), egg(3)], canCarry: 2, minute: 600 })

  it('packs as many as you can carry, five minutes each', () => {
    // 1. Set up: three orders finished, and room for two
    const save = shelf

    // 2. Do one thing: box them up
    const after = boxUp(village, save)

    // 3. Check: the oldest two are in your hands, it is ten minutes later, and the rest are where they were
    expect(after.carrying).toEqual([egg(1), egg(2)])
    expect(after.minute).toBe(610)
    expect(after.shelf.map(print => print.part)).toEqual(['gate-handle', 'dragon-eggs'])
  })

  it('takes no time once Marta or the belt is packing them', () => {
    // 1. Set up: thirty parts fitted, or the belt mended, and late enough that Tomasz has gone home
    const marta = { ...shelf, fitted: fitted(...parts(30)) }
    const belt = { ...shelf, fitted: fitted('belt-roller'), minute: 23 * 60 }

    // 2. Do one thing: box them up
    const after = [marta, belt].map(save => boxUp(village, save))

    // 3. Check: two parcels each, and not a minute gone
    expect(after.map(({ carrying, minute }) => [carrying.length, minute])).toEqual([[2, 600], [2, 23 * 60]])
  })

  it('never keeps you up until you nod off', () => {
    // 1. Set up: three minutes to one in the morning
    const save = { ...shelf, minute: 24 * 60 + 57 }

    // 2. Do one thing: box up two orders
    const after = boxUp(village, save)

    // 3. Check: still the same day, with both of them
    expect([after.day, after.minute, after.carrying.length]).toEqual([2, 24 * 60 + 59, 2])
  })

  it('does nothing with your hands full, or with nothing to pack', () => {
    // 1. Set up: a part in the only hand you have, and an empty shelf
    const full = { ...shelf, canCarry: 1, carrying: [{ part: 'radio-knob', plastic: 'ASA' as const }] }
    const empty = { ...shelf, shelf: [] }

    // 2. Do one thing: try to box something up
    const after = [boxUp(village, full) === full, boxUp(village, empty) === empty]

    // 3. Check: the very same save, both times
    expect(after).toEqual([true, true])
  })
})

describe('posting parcels', () => {
  const parcel: Print = { part: 'dragon-eggs', plastic: 'PLA', for: 'order-1' }

  it('pays for every parcel you are carrying, and crosses its order out', () => {
    // 1. Set up: two parcels and a part for Bex, with three orders in the book
    const handle: Print = { part: 'gate-handle', plastic: 'ASA' }
    const save = saveWith({ orders: waiting(3), carrying: [parcel, handle, { ...parcel, for: 'order-3' }], canCarry: 4 })

    // 2. Do one thing: put them on Pat's counter
    const after = postParcels(save)

    // 3. Check: £48 for two eggs, one order left, one line on the bedtime page, and Bex's handle still in your hands
    expect([after.cash, after.orders.map(({ id }) => id), after.carrying]).toEqual([70, ['order-2'], [handle]])
    expect(after.today).toEqual([{ what: 'posted', count: 2, money: 48 }])
  })

  it('does nothing when you have none', () => {
    // 1. Set up: empty hands
    const save = saveWith({ orders: waiting(1) })

    // 2. Do one thing: try to post something
    const after = postParcels(save)

    // 3. Check: the very same save
    expect(after).toBe(save)
  })
})
