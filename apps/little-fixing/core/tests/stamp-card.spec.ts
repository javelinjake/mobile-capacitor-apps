import type { PlasticId, Save } from '../src/rules/types'
import { describe, expect, it } from 'vitest'
import { spoolBought } from '../src/play/doing'
import { buySpool, hasOneSpare, spoolCosts, takeSpare, whyNotSpool } from '../src/rules/buying'
import { PATS_VAN, placeOrder } from '../src/rules/deliveries'
import { findQuest, finishStep } from '../src/rules/quests'
import { stamped } from '../src/rules/stamp-card'
import { village } from '../src/rules/village'
import { everywhere, fitted, saveWith } from './save-with'

const street = saveWith({ cash: 500, open: ['home', 'street'] })
const none = { PLA: 0, PETG: 0, TPU: 0, ASA: 0, Nylon: 0 }
/** Buys these one after another, and says what each one cost. */
function prices(start: Save, plastics: PlasticId[]): number[] {
  let save = start
  return plastics.map((plastic) => {
    const after = buySpool(village, save, plastic)
    const paid = save.cash - after.cash
    save = after
    return paid
  })
}

describe('the stamp card', () => {
  it('makes the fifth spool free and the sixth the full price', () => {
    // 1. Set up: a new card
    const save = street

    // 2. Do one thing: buy six spools of PLA
    const paid = prices(save, ['PLA', 'PLA', 'PLA', 'PLA', 'PLA', 'PLA'])

    // 3. Check: four at £14, one for nothing, and £14 again
    expect(paid).toEqual([14, 14, 14, 14, 0, 14])
  })

  it('has words of its own for the free one', () => {
    // 1. Set up: a card with a space left on it, and a full one
    const saves = [{ ...street, stamps: 3 }, { ...street, stamps: 4 }]

    // 2. Do one thing: buy a spool on each, at the counter
    const words = saves.map(save => spoolBought(village, save, 'PLA').says[0]!.words)

    // 3. Check: only the full one is handed over
    expect(words.map(line => line.includes('one full card'))).toEqual([false, true])
  })

  it('is stamped at Dov’s counter as well, and the free one can be nylon', () => {
    // 1. Set up: the harbour open and Dov’s reel mended
    const save = { ...street, open: everywhere, hasTicket: true, fitted: fitted('reel-handle') }

    // 2. Do one thing: buy a mixture from both of them
    const paid = prices(save, ['PLA', 'Nylon', 'ASA', 'TPU', 'Nylon'])

    // 3. Check: the nylon at the end is the free one
    expect(paid).toEqual([14, 34, 20, 22, 0])
  })

  it('gives you the free one with no money at all, and then there is no spare as well', () => {
    // 1. Set up: a full card, no money and no plastic
    const save = { ...street, cash: 0, spools: none, stamps: 4 }

    // 2. Do one thing: take it
    const after = buySpool(village, save, 'TPU')

    // 3. Check: it is yours, written down as costing nothing, and Pat was not giving away another
    expect([whyNotSpool(village, save, 'TPU'), hasOneSpare(village, save)]).toEqual([null, false])
    expect([after.spools.TPU, after.cash, after.stamps]).toEqual([9, 0, 0])
    expect(after.today).toEqual([{ what: 'bought', name: 'Spool of TPU', count: 1, money: 0 }])
  })

  it('is not stamped for the spool Pat has going spare, or for what comes by van', () => {
    // 1. Set up: nothing to print with, and then plenty of money and Pat’s slips
    const broke = { ...street, cash: 0, spools: none }
    const told = { ...street, seen: [PATS_VAN] }

    // 2. Do one thing: take the spare, and order three
    const after = [takeSpare(village, broke), placeOrder(village, told, { spools: { PLA: 3 }, finishes: {} })]

    // 3. Check: no stamps for either
    expect(after.map(({ stamps }) => stamps)).toEqual([0, 0])
    expect([after[0]!.spools.PLA, after[1]!.deliveries.length]).toEqual([9, 1])
  })

  it('keeps a stamp you are given on top of a full one', () => {
    // 1. Set up: a full card, and somebody gives you a stamp
    const save = stamped({ ...street, stamps: 4 })

    // 2. Do one thing: use the free one
    const after = buySpool(village, save, 'PLA')

    // 3. Check: the next card has one on it already, and the next spool is full price
    expect([after.stamps, spoolCosts(village, after, 'PLA')]).toEqual([1, 14])
  })

  it('is stamped by a side quest just as it is at the counter, so three from Arthur can fill it', () => {
    // 1. Set up: two stamps on the card, and Arthur’s letters are up, with only the last step to go
    const { id, steps, answers } = findQuest(village, 'hello')!
    const save = { ...street, day: 30, stamps: 2, quests: { [id]: { step: steps.length - 1, day: 29, answer: answers![0] } } }

    // 2. Do one thing: finish, and buy two spools
    const after = finishStep(village, save, id)
    const paid = prices(after, ['PLA', 'PLA'])

    // 3. Check: the next is free, and the odd stamp is not lost
    expect(after.stamps).toBe(5)
    expect(paid).toEqual([0, 14])
    expect(buySpool(village, after, 'PLA').stamps).toBe(1)
  })
})
