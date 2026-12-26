import type { Slip, WhyNotOrder } from '../src/rules/deliveries'
import { describe, expect, it } from 'vitest'
import { sleep } from '../src/rules/day'
import { billFor, comesOn, finishesByVan, onTheStep, onTheWay, openParcel, PATS_VAN, placeOrder, plasticsByVan, whyNotOrder } from '../src/rules/deliveries'
import { village } from '../src/rules/village'
import { everywhere, fitted, saveWith } from './save-with'

/** Ten in the morning on day 2, on the high street, with a stall, and Pat has told you about the van. */
const told = saveWith({ day: 2, minute: 600, cash: 200, open: ['home', 'street'], seen: [PATS_VAN], fitted: fitted('stall-pegs') })
const slip = (spools: Slip['spools'], finishes: Slip['finishes'] = {}): Slip => ({ spools, finishes })
const MIXED = slip({ PLA: 2, TPU: 1 })

/** Goes to bed on so many nights running. */
const afterNights = (save: typeof told, nights: number) => Array.from({ length: nights }).reduce<typeof told>(night => sleep(village, { ...night, minute: 1300 }), save)

describe('ordering filament by van', () => {
  it('takes the money when you order, and puts nothing on the rack until it comes', () => {
    // 1. Set up: £200, and a slip for two PLA and one TPU, with an ASA and a silk that you thought better of
    const save = told

    // 2. Do one thing: order it
    const after = placeOrder(village, save, slip({ PLA: 2, TPU: 1, ASA: 0 }, { silk: 0 }))

    // 3. Check: £12, £12 and £19, and £4 for the van, on one line at bedtime. The rack is as it was
    expect(save.cash - after.cash).toBe(47)
    expect(after.today).toEqual([{ what: 'bought', name: 'Spool by van', count: 3, money: -47 }])
    expect(after.spools).toBe(save.spools)
    expect(after.deliveries).toEqual([{ id: 'van-1', day: 3, spools: { PLA: 2, TPU: 1 } }])
  })

  it('comes tomorrow when you order at 4:59, and the day after when you order at five', () => {
    // 1. Set up: the last minute before the van goes, and the minute it does
    const minutes = [16 * 60 + 59, 17 * 60]

    // 2. Do one thing: order at each
    const days = minutes.map(minute => placeOrder(village, { ...told, minute }, MIXED).deliveries[0]!.day)

    // 3. Check: day 3 and day 4, which is what the page said before you pressed
    expect(days).toEqual([3, 4])
    expect(minutes.map(minute => comesOn(village, { day: 2, minute }))).toEqual(days)
  })

  it('goes in threes, any mix, up to a dozen', () => {
    // 1. Set up: slips for none, two, three, four, twelve and fifteen spools
    const slips = [slip({}), slip({ PLA: 2 }), slip({ PLA: 1, ASA: 1 }, { silk: 1 }), slip({ PLA: 4 }), slip({ PLA: 12 }), slip({ PLA: 15 })]

    // 2. Do one thing: ask about each
    const answers = slips.map(each => whyNotOrder(village, { ...told, cash: 999 }, each))

    // 3. Check: only the threes and the dozen
    expect(answers).toEqual(['blank', 'not-in-threes', null, 'not-in-threes', null, 'too-many'])
  })

  it('leaves the very same save when it cannot happen', () => {
    // 1. Set up: one of each reason
    const tries: Record<WhyNotOrder, [typeof told, Slip]> = {
      'not-yet': [{ ...told, seen: [] }, MIXED],
      'not-sold': [told, slip({}, { beach: 3 })],
      'blank': [told, slip({ PLA: 0 })],
      'not-in-threes': [told, slip({ PLA: 1 })],
      'too-many': [told, slip({ PLA: 15 })],
      'money': [{ ...told, cash: 46 }, MIXED],
    }

    // 2. Do one thing: try to order each
    const answers = Object.values(tries).map(([save, each]) => [whyNotOrder(village, save, each), placeOrder(village, save, each) === save])

    // 3. Check: each reason really happens, and nothing has changed. A pound more than the last one is enough
    expect(answers).toEqual(Object.keys(tries).map(reason => [reason, true]))
    expect(placeOrder(village, { ...told, cash: 47 }, MIXED).cash).toBe(0)
  })

  it('never sells you beach, and has nylon once you can get to the harbour', () => {
    // 1. Set up: the high street only, and then everywhere
    const saves = [told, { ...told, open: everywhere, hasTicket: true }]

    // 2. Do one thing: see what the van brings
    const plastics = saves.map(save => plasticsByVan(village, save).map(({ id }) => id))

    // 3. Check: the four Pat has, then all five. Three finishes, and beach is not one of them
    expect(plastics).toEqual([['PLA', 'PETG', 'TPU', 'ASA'], ['PLA', 'PETG', 'TPU', 'ASA', 'Nylon']])
    expect(finishesByVan(village, told).map(({ id }) => id)).toEqual(['silk', 'wood', 'glow'])
    expect(whyNotOrder(village, told, slip({ Nylon: 3 }))).toBe('not-sold')
  })

  it('has no finishes until you have a stall, because there is nothing to use one on', () => {
    // 1. Set up: the same day with no stall yet
    const save = { ...told, fitted: {} }

    // 2. Do one thing: try to order three silk with it, and without it
    const answers = [told, save].map(each => whyNotOrder(village, each, slip({}, { silk: 3 })))

    // 3. Check: only with a stall, and none of them are on the slip without one. The plastics are there all the same
    expect(answers).toEqual([null, 'not-sold'])
    expect(finishesByVan(village, save)).toEqual([])
    expect(whyNotOrder(village, save, MIXED)).toBeNull()
  })

  it('is cheaper than the counter for three of anything, with the van paid for', () => {
    // 1. Set up: three of each plastic
    const slips = village.plastics.map(({ id }) => slip({ [id]: 3 }))

    // 2. Do one thing: see what each saves
    const saves = slips.map(each => billFor(village, each).saves)

    // 3. Check: something on every one of the five
    expect(saves).toHaveLength(5)
    expect(Math.min(...saves)).toBeGreaterThan(0)
  })

  it('says what you save against the counter with the van paid for, and is honest when you do not', () => {
    // 1. Set up: three PLA, and one PLA with two silk that no counter sells
    const slips = [slip({ PLA: 3 }), slip({ PLA: 1 }, { silk: 2 })]

    // 2. Do one thing: add them up
    const bills = slips.map(each => billFor(village, each))

    // 3. Check: £40 against £42 at Pat’s. The other is £2 dearer than one spool of PLA over the counter would be
    expect(bills).toEqual([{ spools: 36, van: 4, altogether: 40, saves: 2 }, { spools: 60, van: 4, altogether: 64, saves: -2 }])
  })
})

describe('the parcel on your step', () => {
  it('comes with the morning, and goes on the rack when you open it', () => {
    // 1. Set up: two PLA and one silk ordered on day 2
    const ordered = placeOrder(village, told, slip({ PLA: 2 }, { silk: 1 }))
    expect([onTheStep(ordered).length, onTheWay(ordered).length, openParcel(village, ordered) === ordered]).toEqual([0, 1, true])

    // 2. Do one thing: sleep, and open it
    const morning = afterNights(ordered, 1)
    const after = openParcel(village, morning)

    // 3. Check: eighteen more prints of PLA and six of silk, and nothing left on the step
    expect([onTheStep(morning).length, onTheWay(morning).length]).toEqual([1, 0])
    expect([after.spools.PLA - morning.spools.PLA, after.finishes.silk]).toEqual([18, 6])
    expect(after.deliveries).toEqual([])
  })

  it('still has everything in it after a week', () => {
    // 1. Set up: a parcel that came on day 3
    const ordered = placeOrder(village, told, MIXED)

    // 2. Do one thing: leave it there for seven more mornings, and then open it
    const later = afterNights(ordered, 8)
    const after = openParcel(village, later)

    // 3. Check: it is day 10, and every spool is there
    expect(later.day).toBe(10)
    expect([after.spools.PLA - later.spools.PLA, after.spools.TPU - later.spools.TPU]).toEqual([18, 9])
  })

  it('opens one at a time, the one that has waited longest first', () => {
    // 1. Set up: one ordered on day 2 and one on day 3, and it is day 4
    const first = afterNights(placeOrder(village, told, slip({ PLA: 3 })), 1)
    const both = afterNights(placeOrder(village, first, slip({ ASA: 3 })), 1)

    // 2. Do one thing: open one
    const after = openParcel(village, both)

    // 3. Check: the PLA has come out, and the ASA is still in its box. No two have the same name
    expect(new Set(both.deliveries.map(({ id }) => id)).size).toBe(2)
    expect([after.spools.PLA - both.spools.PLA, after.spools.ASA - both.spools.ASA]).toEqual([27, 0])
    expect(onTheStep(after)).toHaveLength(1)
  })

  it('can come in the middle of a day, and is not on the step until then', () => {
    // 1. Set up: one for noon today and one for nine, written down in that order
    const save: typeof told = { ...told, deliveries: [{ id: 'noon', day: 2, minute: 720, spools: { PLA: 1 } }, { id: 'nine', day: 2, minute: 540, spools: { ASA: 1 } }] }

    // 2. Do one thing: look at half past eight, ten and noon
    const step = [510, 600, 720].map(minute => onTheStep({ ...save, minute }).map(({ id }) => id))

    // 3. Check: neither, the first to come, and then both with that one still first
    expect(step).toEqual([[], ['nine'], ['nine', 'noon']])
    expect(onTheWay({ ...save, minute: 510 }).map(({ id }) => id)).toEqual(['nine', 'noon'])
  })
})
