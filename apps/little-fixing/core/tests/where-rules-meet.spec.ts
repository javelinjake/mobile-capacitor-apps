import type { Save } from '../src/rules/types'
import { describe, expect, it } from 'vitest'
import { hasOneSpare, spareSpool } from '../src/rules/buying'
import { sleep } from '../src/rules/day'
import { layOut, startPlate } from '../src/rules/plates'
import { repairsOf, rewarded } from '../src/rules/sets'
import { hasStallToCome } from '../src/rules/stall'
import { village } from '../src/rules/village'
import { fitted, plenty, printers, questsOver, saveWith } from './save-with'

/** Small things that two rules settle between them, where either one could change and leave the other wrong. */

const NONE = { PLA: 0, PETG: 0, TPU: 0, ASA: 0, Nylon: 0 }
const everyRepair = fitted(...village.parts.map(({ id }) => id), ...village.extras.map(({ id }) => id))

describe('the spool Pat has going spare', () => {
  it('is there for somebody with next to no money, whose only work is a plate they have not enough plastic for', () => {
    // 1. Set up: the day before anybody has a stall, with five pounds, three prints of PLA, and nothing to do but a plate of six phone stands. Then with enough for all six
    const things = Array.from({ length: 6 }, (_, index) => ({ item: 'phone-stands', for: 'stall', x: index % 2 * 2, y: Math.floor(index / 2), block: [2, 1, 3] as [number, number, number] }))
    const short = saveWith({ day: 7, cash: 5, open: ['home', 'street'], spools: { ...NONE, PLA: 3 }, plates: [{ id: 'plate-1', kind: 'small', plastic: 'PLA', things }] })
    const enough = { ...short, spools: { ...NONE, PLA: 6 } }

    // 2. Do one thing: ask Pat each time
    const has = [short, enough].map(save => hasOneSpare(village, save))

    // 3. Check: one for whoever is stuck, in the plastic the plate wants, and none for whoever is not
    expect(has).toEqual([true, false])
    expect(spareSpool(short)).toBe('PLA')
  })
})

describe('a seat by the window', () => {
  it('leaves time to get to the table in the lane half an hour before it shuts, which nobody else has', () => {
    // 1. Set up: half past four on a Wednesday at home, with three boxes of eggs to sell, without the seat and with it
    const save = saveWith({ day: 59, minute: 16 * 60 + 30, rewards: ['lane-stall'], stock: { 'dragon-eggs': 3 } })
    const seated = { ...save, rewards: [...save.rewards, 'window-seat'] }

    // 2. Do one thing: ask whether there is a stall to come
    const isWorthIt = [save, seated].map(each => hasStallToCome(village, each))

    // 3. Check: an hour is too long, and twenty minutes is not
    expect(isWorthIt).toEqual([false, true])
  })
})

describe('a new printer', () => {
  it('is not new any more once a first layer has gone down on it, on a plate as well', () => {
    // 1. Set up: a printer nobody has used, a flap for Pat whose first layer is settled, and the flap on a plate
    const save: Save = saveWith({ day: 9, minute: 600, open: ['home', 'street'], spools: plenty, printers: [{ ...printers(1)[0]!, isNew: true }], asked: ['letterbox-flap'], measured: ['letterbox-flap'], settled: { 'letterbox-flap': { layer: 'neat' } } })
    const laid = layOut(village, save, [{ kind: 'small', plastic: 'ASA', things: [{ item: 'letterbox-flap', x: 0, y: 0, block: [3, 2, 1] }] }])

    // 2. Do one thing: start the plate
    const after = startPlate(village, laid, 'printer-1', 'plate-1')

    // 3. Check: it is printing, and nobody will be asked for that first layer again
    expect(after.printers[0]!.job!.part).toBe('letterbox-flap')
    expect(after.printers[0]!.isNew).toBeUndefined()
  })
})

describe('a present from a village', () => {
  it('is not put in your book a second time when you have that drawing already', () => {
    // 1. Set up: everything in Much Rattling put right, with the rocking horse in the book already, and without
    const done = fitted(...repairsOf(village, 'much-rattling').map(({ id }) => id))
    const saves = [['rocking-horse'], []].map(designs => saveWith({ day: 40, fitted: done, designs }))

    // 2. Do one thing: give what is due
    const books = saves.map(save => rewarded(village, save).designs)

    // 3. Check: once in each
    expect(books).toEqual([['rocking-horse'], ['rocking-horse']])
  })
})

describe('a thank you that is owed as you wake', () => {
  it.each([[60, 'night-boats-61'], [63, 'maize-64']])('comes in time for the parcel that goes with it, when you go to bed on day %i', (day, parcel) => {
    // 1. Set up: everything mended and every side quest over, in a save from before there were any rewards
    const save = saveWith({ day, minute: 21 * 60, open: village.areas.map(({ id }) => id), hasTicket: true, fitted: everyRepair, quests: questsOver })

    // 2. Do one thing: sleep
    const after = sleep(village, save)

    // 3. Check: the first one is on the step that same morning, and not a week later
    expect(after.deliveries.map(({ id }) => id)).toEqual([parcel])
  })
})
