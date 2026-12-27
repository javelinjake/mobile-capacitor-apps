import type { WhyNotBuy } from '../src/rules/buying'
import type { GearId, PlaceId, Save } from '../src/rules/types'
import { describe, expect, it } from 'vitest'
import { buyGear, buyPlace, buySpool, gearCosts, hasOneSpare, spareSpool, takeSpare, WHY_NOT_BUY_WORDS, whyNotGear, whyNotPlace, whyNotSpool } from '../src/rules/buying'
import { village } from '../src/rules/village'
import { boxOf, everywhere, fitted, printers, saveWith } from './save-with'

/** Everywhere open, Dov's reel mended, and more money than sense. */
const rich = saveWith({ cash: 5000, open: everywhere, hasTicket: true, fitted: fitted('reel-handle'), place: 'garage' })
const street = saveWith({ open: ['home', 'street'] })
const none = { PLA: 0, PETG: 0, TPU: 0, ASA: 0, Nylon: 0 }

describe('buying a spool', () => {
  it('gives you nine more prints, and writes it down', () => {
    // 1. Set up: £22 and four prints of ASA
    const save = street

    // 2. Do one thing: buy a spool of it
    const after = buySpool(village, save, 'ASA')

    // 3. Check: thirteen prints, £2, and a line for bedtime
    expect([after.spools.ASA, after.cash]).toEqual([13, 2])
    expect(after.today).toEqual([{ what: 'bought', name: 'Spool of ASA', count: 1, money: -20 }])
  })

  it('has no nylon until Dov’s reel has its handle back', () => {
    // 1. Set up: at the harbour with plenty of money, before the reel is mended and after
    const before = { ...rich, fitted: {} }

    // 2. Do one thing: ask why not
    const reasons = [before, rich].map(save => whyNotSpool(village, save, 'Nylon'))

    // 3. Check: not yet, and then nothing in the way
    expect(reasons).toEqual(['not-yet', null])
    expect(buySpool(village, rich, 'Nylon').spools.Nylon).toBe(9)
  })
})

describe('money', () => {
  it('never goes below nothing', () => {
    // 1. Set up: a pound short of each thing there is, and then exactly enough
    const short = (costs: number) => ({ ...rich, cash: costs - 1 })
    const tries: [number, (save: Save) => Save][] = [
      [34, save => buySpool(village, save, 'Nylon')],
      ...village.gear.map(({ id }): [number, (save: Save) => Save] => [gearCosts(village, rich, id), save => buyGear(village, save, id)]),
      [village.places.find(({ id }) => id === 'shop')!.costs, save => buyPlace(village, save, 'shop')],
    ]

    // 2. Do one thing: try to buy it, both ways
    const refused = tries.map(([costs, buy]) => buy(short(costs)).cash - (costs - 1))
    const bought = tries.map(([costs, buy]) => buy({ ...rich, cash: costs }).cash)

    // 3. Check: not a penny spent when you are short, and nothing left when you are not
    expect(new Set(refused)).toEqual(new Set([0]))
    expect(new Set(bought)).toEqual(new Set([0]))
  })
})

describe('the spool Pat has going spare', () => {
  it('is there when you have no plastic and cannot pay for any', () => {
    // 1. Set up: £13 and nothing to print with, or £14, or one print left, or the gate still shut
    const broke = { ...street, cash: 13, spools: none }
    const saves = [broke, { ...broke, cash: 14 }, { ...broke, spools: { ...none, TPU: 1 } }, { ...broke, open: ['home' as const] }]

    // 2. Do one thing: see whether she has one
    const answers = saves.map(save => hasOneSpare(village, save))

    // 3. Check: only the first. It is PLA, it is free, and there is not a second one straight after
    expect(answers).toEqual([true, false, false, false])
    const after = takeSpare(village, broke)
    expect([after.spools.PLA, after.cash, hasOneSpare(village, after)]).toEqual([9, 13, false])
  })

  it('is what the oldest box needs, so you can always earn your way out', () => {
    // 1. Set up: plenty of the wrong plastic, and nobody wanting anything but plant pots
    const save = { ...street, cash: 3, spools: { ...none, PLA: 6 }, boxes: [boxOf('box-1', ['plant-pots', 'plant-pots'])] }

    // 2. Do one thing: take the spare
    const after = takeSpare(village, save)

    // 3. Check: ASA, for the pots, and then no more
    expect([after.spools, hasOneSpare(village, after)]).toEqual([{ ...none, PLA: 6, ASA: 9 }, false])
  })

  it('is there when all that is left of a box is something big, which takes three prints of plastic', () => {
    // 1. Set up: no money, somebody waiting for a marrow cradle, and Bex waiting for a handle
    const box = boxOf('box-1', ['marrow-cradle'])
    const save = { ...rich, cash: 0, fitted: fitted('marrow-cradle'), printers: [...printers(1), { id: 'printer-2', kind: 'large' as const, job: null }], boxes: [box] }

    // 2. Do one thing: see whether she has one with nothing, with two prints of what it is made in, and with three
    const answers = [0, 2, 3].map(prints => hasOneSpare(village, { ...save, spools: { ...none, [box.plastic]: prints } }))
    const withAJob = hasOneSpare(village, { ...save, asked: ['gate-handle'], measured: ['gate-handle'], spools: none })

    // 3. Check: until there is enough for the whole of it, and it never stands in the way of the spare for a job either
    expect(answers).toEqual([true, true, false])
    expect(withAJob).toBe(true)
    expect(takeSpare(village, { ...save, spools: none }).spools).toEqual({ ...none, [box.plastic]: 9 })
  })

  it('never says which plastic suits a job', () => {
    // 1. Set up: no plastic, no money, and one job at a time from everybody on the high street
    const broke = { ...street, cash: 0, spools: none }
    const jobs = village.parts.filter(({ area }) => area === 'street').map(({ id }) => id)

    // 2. Do one thing: see which spool she has spare for each
    const spools = jobs.map(id => spareSpool({ ...broke, asked: [id], measured: [id] }))

    // 3. Check: the same one every time, whatever would be right
    expect(new Set(spools)).toEqual(new Set(['PLA']))
  })

  it('stays under the counter while any plastic at all would get a job done', () => {
    // 1. Set up: Bex wants a handle, and there is one print of the wrong plastic left
    const save = { ...street, cash: 0, spools: { ...none, TPU: 1 }, asked: ['gate-handle'], measured: ['gate-handle'] }

    // 2. Do one thing: ask for the spare
    const after = takeSpare(village, save)

    // 3. Check: the very same save, because a handle in TPU opens the gate and pays
    expect(after).toBe(save)
  })
})

describe('buying a printer', () => {
  it('costs 16% more each time, in whole pounds', () => {
    // 1. Set up: the last bay of the works, with only the printer you started with
    let save: Save = { ...rich, place: 'works-3' }

    // 2. Do one thing: buy five more
    const prices: number[] = []
    for (let count = 0; count < 5; count++) {
      const after = buyGear(village, save, 'small-printer')
      prices.push(save.cash - after.cash)
      save = after
    }

    // 3. Check: £60 and up, six printers with six names, and one line for all of them at bedtime
    expect(prices).toEqual([60, 70, 81, 94, 109])
    expect(new Set(save.printers.map(({ id }) => id)).size).toBe(6)
    expect(save.today).toEqual([{ what: 'bought', name: 'Small printer', count: 5, money: -414 }])
  })

  it('stops when there is no room for another, though the travelling one never counts', () => {
    // 1. Set up: a box room with two small printers in it, and one with a small and a travelling one
    const full = { ...rich, place: 'box-room' as const, printers: printers(2) }
    const oneSpace = { ...full, printers: [...printers(1), { id: 'bag', kind: 'travelling' as const, job: null }] }

    // 2. Do one thing: ask why not
    const reasons = [full, oneSpace].map(save => whyNotGear(village, save, 'small-printer'))

    // 3. Check: full, and then room for one. The travelling printer goes in your bag even when the room is full
    expect(reasons).toEqual(['no-room', null])
    expect(buyGear(village, full, 'travelling-printer').printers).toHaveLength(3)
  })

  it('has a large one once Dov’s reel is mended and you have the garage, and another at the same price', () => {
    // 1. Set up: before the reel is mended, and in the box room, and with both
    const saves = [{ ...rich, fitted: {} }, { ...rich, place: 'box-room' as const }, rich]

    // 2. Do one thing: ask why not, then buy two
    const reasons = saves.map(save => whyNotGear(village, save, 'large-printer'))
    const after = buyGear(village, buyGear(village, rich, 'large-printer'), 'large-printer')

    // 3. Check: not yet, no room, then nothing in the way, and £800 for the two
    expect(reasons).toEqual(['not-yet', 'no-room', null])
    expect([after.printers.map(({ kind }) => kind), rich.cash - after.cash]).toEqual([['small', 'large', 'large'], 800])
  })
})

describe('the last space for a printer', () => {
  it('is kept for a large one from the garage up, or the works could never be opened', () => {
    // 1. Set up: two small printers in the garage, three in the shop, one in the box room, and a large one in the garage
    const saves = [
      { ...rich, printers: printers(2) },
      { ...rich, place: 'shop' as const, printers: printers(3) },
      { ...rich, place: 'box-room' as const },
      { ...rich, printers: [...printers(1), { id: 'large', kind: 'large' as const, job: null }] },
    ]

    // 2. Do one thing: try to buy one more small one
    const reasons = saves.map(save => whyNotGear(village, save, 'small-printer'))

    // 3. Check: kept, kept, and yours to fill up where a large one could not go or already has
    expect(reasons).toEqual(['last-space', 'last-space', null, null])
    expect(whyNotGear(village, saves[1]!, 'large-printer')).toBeNull()
  })

  it('is no bar to the first large one, for somebody who filled every space when there was room for more', () => {
    // 1. Set up: a shop from an older game, with seven small printers where there is room for four now
    const full = { ...rich, place: 'shop' as const, printers: printers(7) }

    // 2. Do one thing: buy a large one, and try for another of each
    const after = buyGear(village, full, 'large-printer')

    // 3. Check: that one goes in, and nothing after it does
    expect(after.printers.map(({ kind }) => kind)).toEqual([...printers(7).map(() => 'small'), 'large'])
    expect([whyNotGear(village, after, 'large-printer'), whyNotGear(village, after, 'small-printer')]).toEqual(['no-room', 'no-room'])
  })
})

describe('buying a backpack or a bike', () => {
  it('lets you carry four, then eight', () => {
    // 1. Set up: one pair of hands
    const save = rich

    // 2. Do one thing: buy the backpack, then the bike
    const backpack = buyGear(village, save, 'backpack')
    const bike = buyGear(village, backpack, 'bike')

    // 3. Check: one, four, eight, for £345
    expect([save, backpack, bike].map(({ canCarry }) => canCarry)).toEqual([1, 4, 8])
    expect([bike.gear, save.cash - bike.cash]).toEqual([['backpack', 'bike'], 345])
  })

  it('happens once each, and not at all when you can already carry that much', () => {
    // 1. Set up: somebody with everything, and somebody with only the bike
    const once: GearId[] = ['travelling-printer', 'backpack', 'bike']
    const all = once.reduce((save, id) => buyGear(village, save, id), rich)
    const onlyBike = buyGear(village, rich, 'bike')

    // 2. Do one thing: try to buy each again, and a backpack to go with the bike
    const reasons = [...once.map(id => whyNotGear(village, all, id)), whyNotGear(village, onlyBike, 'backpack')]

    // 3. Check: you have got it already, every time
    expect(reasons).toEqual(['got-it', 'got-it', 'got-it', 'got-it'])
  })
})

describe('buying a place', () => {
  it('moves your printers in with you', () => {
    // 1. Set up: the box room, with a part on the printer
    const save = { ...rich, place: 'box-room' as const, printers: [{ ...printers(1)[0]!, job: { part: 'gate-handle', plastic: 'ASA' as const, left: 5, takes: 40 } }] }

    // 2. Do one thing: buy the garage
    const after = buyPlace(village, save, 'garage')

    // 3. Check: you work there now, for £120, and the print never stopped
    expect([after.place, save.cash - after.cash]).toEqual(['garage', 120])
    expect(after.printers).toBe(save.printers)
  })

  it('only sells you the next one up, and only when you can walk to it', () => {
    // 1. Set up: the garage, with everywhere open, and with the works still shut
    const worksShut = { ...rich, place: 'shop' as const, open: everywhere.filter(area => area !== 'works') }

    // 2. Do one thing: ask about every place
    const reasons = (['box-room', 'garage', 'shop', 'works-1', 'works-2'] as PlaceId[]).map(id => whyNotPlace(village, rich, id))

    // 3. Check: the two you have been in, the next one, and nothing past it. The works waits for its door
    expect(reasons).toEqual(['got-it', 'got-it', null, 'not-next', 'not-next'])
    expect(whyNotPlace(village, worksShut, 'works-1')).toBe('shut')
  })
})

describe('why you cannot buy something', () => {
  it('has its own words for every reason, short enough to say', () => {
    // 1. Set up: one of each
    const saves: Record<WhyNotBuy, WhyNotBuy | null> = {
      'got-it': whyNotGear(village, { ...rich, gear: ['bike'], canCarry: 8 }, 'bike'),
      'shut': whyNotGear(village, { ...rich, hasTicket: false }, 'bike'),
      'not-yet': whyNotSpool(village, { ...rich, fitted: {} }, 'Nylon'),
      'not-next': whyNotPlace(village, rich, 'works-3'),
      'no-room': whyNotGear(village, { ...rich, printers: printers(3) }, 'small-printer'),
      'last-space': whyNotGear(village, { ...rich, printers: printers(2) }, 'small-printer'),
      'money': whyNotSpool(village, { ...rich, cash: 0 }, 'PLA'),
    }

    // 2. Do one thing: read out what each one says
    const words = Object.values(saves).map(reason => WHY_NOT_BUY_WORDS[reason!])

    // 3. Check: each reason really happens, and there are seven different lines that fit a speech box
    expect(Object.values(saves)).toEqual(Object.keys(saves))
    expect(new Set(words).size).toBe(7)
    expect(words.every(line => line.length <= 110)).toBe(true)
  })
})
