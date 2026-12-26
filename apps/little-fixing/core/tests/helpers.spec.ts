import type { Order, Print, Printer, Save } from '../src/rules/types'
import { describe, expect, it } from 'vitest'
import { passTime, sleep } from '../src/rules/day'
import { helpers, KEPT_BACK, letThemHelp } from '../src/rules/helpers'
import { find } from '../src/rules/items'
import { hasCracked } from '../src/rules/jobs'
import { STALL_SELLS } from '../src/rules/rewards'
import { village } from '../src/rules/village'
import { everywhere, fitted, plenty, printers, saveWith } from './save-with'

const orders = (...items: string[]): Order[] => items.map((item, index) => ({ id: `order-${index + 1}`, item, price: 10, note: 0 }))
const large: Printer = { id: 'large', kind: 'large', job: null }
const working = (save: Save) => save.printers.filter(({ job }) => job).map(({ job }) => job!.for ?? job!.part)
/** Ten in the morning in your shop, with Bex on the till, three idle printers and two orders. */
const shop = saveWith({
  day: 9,
  minute: 10 * 60,
  place: 'shop',
  open: everywhere,
  hasTicket: true,
  fitted: fitted('cup-hooks', 'printer-feet'),
  printers: printers(3),
  spools: plenty,
  orders: orders('cup-hooks', 'dragon-eggs'),
})
/** The same shop with Dev on nights. */
const eight = { ...shop, printers: printers(8) }

describe('who joins you', () => {
  it('goes by what you have built, and nobody is hired', () => {
    // 1. Set up: a village where nobody has a reason to come, and then one reason at a time
    const parts = village.parts.map(({ id }) => id).filter(id => id !== 'star-map-pins' && id !== 'belt-roller')
    const garage = saveWith({ place: 'garage' })
    const saves = [
      { ...garage, fitted: fitted(...parts.slice(0, 29)), printers: printers(4) },
      { ...garage, place: 'shop' as const, printers: [...printers(7), { ...large, kind: 'travelling' as const }] },
      { ...garage, place: 'works-1' as const, printers: [...printers(7), large] },
      { ...garage, fitted: fitted(...parts.slice(0, 30)) },
      { ...garage, fitted: fitted('belt-roller') },
      { ...garage, fitted: fitted('star-map-pins') },
    ]

    // 2. Do one thing: see who has come
    const joined = saves.map(save => helpers(village, save))

    // 3. Check: Bex with the shop, Dev with eight printers that stay put, Marta at thirty parts, Tomasz and Wren for theirs
    expect(joined).toEqual([[], ['Bex'], ['Bex', 'Dev'], ['Marta'], ['Tomasz'], ['Wren']])
  })
})

describe('the day shift', () => {
  it('starts the oldest orders on the idle printers, in the right plastic', () => {
    // 1. Set up: three idle printers and two orders
    const save = shop

    // 2. Do one thing: let a minute go by
    const after = passTime(village, save, 1)

    // 3. Check: both orders are printing, and one spool of each plastic is a print lighter
    expect(working(after)).toEqual(['order-1', 'order-2'])
    expect([after.spools.PLA, after.spools.ASA]).toEqual([97, 99])
  })

  it('always leaves one printer for you', () => {
    // 1. Set up: three idle printers and more orders than that
    const save = { ...shop, orders: orders(...Array.from({ length: 9 }, () => 'cup-hooks')) }

    // 2. Do one thing: let a whole hour go by
    const after = passTime(village, save, 60)

    // 3. Check: two are always busy, and one is yours
    expect(working(after)).toHaveLength(2)
  })

  it('leaves the large printer as well while a big job is waiting for it', () => {
    // 1. Set up: a large and two small, plenty of orders, and Olwen waiting for the dodgem corner
    const save = { ...shop, printers: [large, ...printers(2)], orders: orders('cup-hooks', 'cup-hooks', 'cup-hooks'), asked: ['dodgem-corner'] }
    const printing: Save = { ...save, shelf: [{ part: 'dodgem-corner', plastic: 'TPU' }] }

    // 2. Do one thing: let a minute go by, before it is printed and after
    const after = [save, printing].map(each => passTime(village, each, 1))

    // 3. Check: the large one is left alone until the corner is made
    expect(after.map(({ printers: [first] }) => first!.job?.part)).toEqual([undefined, 'cup-hooks'])
  })

  it('never uses the last spool of anything, so there is always enough for a job', () => {
    // 1. Set up: exactly a spool of PLA, and then one print more
    const [spool, more] = [KEPT_BACK, KEPT_BACK + 1].map(PLA => ({ ...shop, spools: { ...plenty, PLA } }))

    // 2. Do one thing: let a minute go by
    const after = [spool!, more!].map(save => passTime(village, save, 1))

    // 3. Check: nothing starts, and then only one order does
    expect(after.map(working)).toEqual([[], ['order-1']])
    expect(after.map(({ spools }) => spools.PLA)).toEqual([9, 9])
  })

  it('moves on to the next order when there is no plastic for the oldest', () => {
    // 1. Set up: no PLA to spare for the hooks, and plenty of ASA for the pots
    const save = { ...shop, spools: { ...plenty, PLA: 0 }, orders: orders('cup-hooks', 'plant-pots') }

    // 2. Do one thing: let a minute go by
    const after = passTime(village, save, 1)

    // 3. Check: the pots are printing
    expect(working(after)).toEqual(['order-2'])
  })

  it('gives the big orders to the large printer, whatever the small ones cannot do', () => {
    // 1. Set up: two small printers and a large one, and only a dodgem corner on order
    const save = { ...shop, printers: [...printers(2), large], fitted: fitted('cup-hooks', 'dodgem-corner'), orders: orders('dodgem-corner') }

    // 2. Do one thing: let a minute go by
    const after = passTime(village, save, 1)

    // 3. Check: the large one has it, and the small ones are still idle
    expect(after.printers.map(({ job }) => job?.for)).toEqual([undefined, undefined, 'order-1'])
  })

  it('ends at ten, when Bex goes home and Dev carries on', () => {
    // 1. Set up: a minute to ten, with nothing started, in a shop with three printers and in one with eight
    const late = { orders: orders('cup-hooks'), minute: 22 * 60 }

    // 2. Do one thing: let a minute go by
    const after = [{ ...shop, ...late }, { ...eight, ...late }].map(save => passTime(village, save, 1))

    // 3. Check: nobody is there to start it, and then Dev is
    expect(after.map(working)).toEqual([[], ['order-1']])
  })
})

describe('the night shift', () => {
  it('starts more all night as the printers finish', () => {
    // 1. Set up: bedtime, twenty orders for 50 minute hooks, and eight printers
    const save = { ...eight, minute: 23 * 60, orders: orders(...Array.from({ length: 20 }, () => 'cup-hooks')) }
    const nobody = { ...save, printers: printers(7) }

    // 2. Do one thing: sleep
    const [morning, without] = [save, nobody].map(each => sleep(village, each))

    // 3. Check: seven printers did all twenty in three goes, and without Dev nothing was even started
    expect(morning!.shelf).toHaveLength(20)
    expect(without!.shelf).toHaveLength(0)
  })

  it('has to be quiet too, until the printers have soft feet', () => {
    // 1. Set up: bedtime with orders waiting, and no feet on the printers
    const save = { ...eight, minute: 22 * 60, fitted: fitted('cup-hooks') }

    // 2. Do one thing: sleep
    const morning = sleep(village, save)

    // 3. Check: nothing came off them in the night
    expect(morning.shelf).toEqual([])
  })
})

describe('making things for the stall', () => {
  const running = { ...eight, fitted: fitted('cup-hooks', 'radio-knob', 'printer-feet', 'stall-pegs'), orders: [] }

  it('starts when there are no orders left, and not before there is a stall', () => {
    // 1. Set up: no orders, with a stall and without one, and one order as well as a stall
    const saves = [running, { ...running, fitted: fitted('cup-hooks', 'printer-feet') }, { ...running, orders: orders('cup-hooks') }]

    // 2. Do one thing: let a minute go by
    const after = saves.map(save => working(passTime(village, save, 1)))

    // 3. Check: seven for the stall, then nothing, then the order first
    expect(after.map(list => list.filter(each => each === 'stall').length)).toEqual([7, 0, 6])
    expect(after[2]![0]).toBe('order-1')
  })

  it('stops at as many as one evening sells', () => {
    // 1. Set up: a stall, no orders and a whole day
    const save = { ...running, minute: 7 * 60 }

    // 2. Do one thing: leave them to it until ten
    const after = passTime(village, save, 15 * 60)

    // 3. Check: fourteen in the box, and every printer idle
    expect(Object.values(after.stock).reduce((sum, count) => sum + count, 0)).toBe(STALL_SELLS)
    expect(working(after)).toEqual([])
  })

  it('makes whatever there are fewest of', () => {
    // 1. Set up: plenty of eggs, pots, clips and hooks already, and no radio knobs. And an empty box with seven to fill it
    const save = { ...running, printers: printers(2), stock: { 'dragon-eggs': 2, 'plant-pots': 2, 'cable-clips': 2, 'cup-hooks': 2, 'printer-feet': 2, 'stall-pegs': 2 } }

    // 2. Do one thing: let a minute go by
    const [knob, seven] = [save, running].map(each => passTime(village, each, 1).printers.flatMap(({ job }) => job?.part ?? []))

    // 3. Check: a radio knob is on its way, and then one each of all seven things there are
    expect(knob).toEqual(['radio-knob'])
    expect(new Set(seven).size).toBe(7)
  })

  it('counts the ones you made in a finish, and makes a plain one of something else', () => {
    // 1. Set up: two of everything, except that the eggs are both in silk, and one fewer radio knob
    const save = { ...running, printers: printers(2), stock: { 'dragon-eggs in silk': 2, 'plant-pots': 2, 'cable-clips': 2, 'cup-hooks': 2, 'printer-feet': 2, 'stall-pegs': 2, 'radio-knob': 1 }, finishes: { silk: 6, wood: 0, glow: 0, beach: 0 } }

    // 2. Do one thing: let a minute go by
    const [job] = passTime(village, save, 1).printers.flatMap(({ job }) => job ?? [])

    // 3. Check: a radio knob and not more eggs, and your silk is left alone
    expect(job).toMatchObject({ part: 'radio-knob' })
    expect(job!.finish).toBeUndefined()
  })
})

describe('your delivery rider', () => {
  const egg: Print = { part: 'dragon-eggs', plastic: 'PLA', for: 'order-2' }
  const withBelt = saveWith({ day: 9, open: everywhere, fitted: fitted('belt-roller'), orders: orders('cup-hooks', 'dragon-eggs'), nextOrder: 3, shelf: [egg, { part: 'gate-handle', plastic: 'ASA' }] })

  it('takes finished orders to Pat, and you are paid without going', () => {
    // 1. Set up: an order finished in the middle of the day, with the belt running
    const save = { ...withBelt, minute: 12 * 60 }

    // 2. Do one thing: let a minute go by
    const after = passTime(village, save, 1)

    // 3. Check: paid, crossed out, and only the part for a job is still on the shelf
    expect([after.cash, after.orders.map(({ id }) => id), after.shelf.map(({ part }) => part)]).toEqual([32, ['order-1'], ['gate-handle']])
  })

  it('takes the night’s orders in the morning, so they are on the new day’s page', () => {
    // 1. Set up: an order that finished after he went home
    const save = { ...withBelt, minute: 23 * 60 }

    // 2. Do one thing: let the evening go on, and then sleep
    const later = passTime(village, save, 30)
    const morning = sleep(village, later)

    // 3. Check: nothing at half past eleven, and one parcel posted by the time you are up
    expect(later.today).toEqual([])
    expect(morning.today).toEqual([{ what: 'posted', count: 1, money: 10 }])
  })
})

describe('your apprentice', () => {
  const knob: Print = { part: 'radio-knob', plastic: 'ASA' }
  /** Len's knob was PLA and has cracked, and there is a new one on the shelf. */
  const cracked = saveWith({
    day: 30,
    open: everywhere,
    fitted: { ...fitted('star-map-pins'), 'radio-knob': { day: 20, plastic: 'PLA', pieces: 1 } },
    asked: ['radio-knob'],
    measured: ['radio-knob'],
    shelf: [knob],
  })

  it('fits a new one of anything that has cracked', () => {
    // 1. Set up: a new knob finished, and Len waiting
    const save = cracked

    // 2. Do one thing: let a minute go by
    const after = passTime(village, save, 1)

    // 3. Check: it is in, under the day it was first mended, and it pays nothing, the same as if you had done it
    expect([after.fitted['radio-knob'], after.asked, after.shelf]).toEqual([{ ...cracked.fitted['radio-knob'], plastic: 'ASA', isNeat: true }, [], []])
    expect(after.cash).toBe(22)
  })

  it('leaves you the first of everything, and anything somebody wants another of', () => {
    // 1. Set up: a knob nobody has had before, and one for somebody whose first is as good as new
    const first = { ...cracked, fitted: fitted('star-map-pins') }
    const another = { ...cracked, fitted: fitted('star-map-pins', 'radio-knob') }

    // 2. Do one thing: let a minute go by
    const after = [first, another].map(save => passTime(village, save, 1))

    // 3. Check: both are still on the shelf, for you to take
    expect(after.map(({ shelf }) => shelf)).toEqual([[knob], [knob]])
  })

  it('leaves alone a copy somebody has ordered, and one out on a workbench', () => {
    // 1. Set up: Len is waiting, and the only knobs are for an order and at the harbour
    const saves = [{ ...knob, for: 'order-1' }, { ...knob, bench: 'harbour' as const }].map(print => ({ ...cracked, shelf: [print] }))

    // 2. Do one thing: let a minute go by
    const after = saves.map(save => passTime(village, save, 1))

    // 3. Check: Len is still waiting, both times
    expect(after.map(({ asked, shelf }) => [asked.length, shelf.length])).toEqual([[1, 1], [1, 1]])
  })

  it('leaves alone anything down the line, which is an hour on the railcar she never took', () => {
    // 1. Set up: Bea’s drum foot has cracked in Much Rattling, and there is a new one on your shelf at home
    const drum = { part: 'drum-foot', plastic: find(village, 'drum-foot').plastic }
    const save = { ...cracked, asked: ['drum-foot'], fitted: { ...fitted('star-map-pins', 'drum-foot'), 'drum-foot': { day: 1, plastic: 'PLA' as const, pieces: 1 } }, shelf: [drum] }

    // 2. Do one thing: let a minute go by
    const after = passTime(village, save, 1)

    // 3. Check: it is still on the shelf, and still yours to take
    expect(hasCracked(village, save, 'drum-foot')).toBe(true)
    expect([after.asked, after.shelf]).toEqual([['drum-foot'], [drum]])
  })

  it('does not race you to it when you have one in your hands', () => {
    // 1. Set up: you are carrying one knob to Len, and there is a second on the shelf
    const save = { ...cracked, carrying: [knob] }

    // 2. Do one thing: let a minute go by
    const after = passTime(village, save, 1)

    // 3. Check: Len is still waiting for yours
    expect([after.asked, after.carrying]).toEqual([['radio-knob'], [knob]])
  })
})

describe('everybody together', () => {
  it('leaves the save alone when there is nothing to do', () => {
    // 1. Set up: everybody there, and nothing to print, pack or fit
    const save = { ...eight, orders: [], fitted: fitted('printer-feet', 'belt-roller', 'star-map-pins') }

    // 2. Do one thing: ask them to help
    const after = letThemHelp(village, save)

    // 3. Check: the very same save, so nothing redraws
    expect(after).toBe(save)
  })
})
