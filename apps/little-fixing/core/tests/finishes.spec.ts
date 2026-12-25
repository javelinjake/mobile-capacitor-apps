import type { Save } from '../src/rules/types'
import { describe, expect, it } from 'vitest'
import { printCopy } from '../src/play/doing'
import { passTime } from '../src/rules/day'
import { addFinish, copyKey, copySells, countInTheBox, finishesLeft, readCopy } from '../src/rules/finishes'
import { canHaveAFinish, FOR_THE_STALL, startSale, whyNotSale } from '../src/rules/printing'
import { decodeSave } from '../src/rules/save'
import { closeStall, stallDay } from '../src/rules/stall'
import { village } from '../src/rules/village'
import { fitted, saveWith } from './save-with'

/** Saturday, with the stall up, and a spool of silk nobody has started. */
const withSilk = addFinish(village, saveWith({ day: 6, cash: 100, fitted: fitted('stall-pegs'), open: ['home', 'street', 'pier'], hasTicket: true }), 'silk')
const printing = (save: Save) => save.printers[0]!.job
const eggs = (save: Save, finish?: 'silk' | 'beach') => startSale(village, save, 'printer-1', 'dragon-eggs', FOR_THE_STALL, finish)

describe('a finish', () => {
  it('is six prints, and comes off its own spool and not the plain PLA', () => {
    // 1. Set up: a spool of silk, and four prints of PLA
    const save = withSilk

    // 2. Do one thing: print dragon eggs in it, for the stall
    const after = eggs(save, 'silk')

    // 3. Check: five prints of silk left, and the PLA as it was
    expect([save.finishes.silk, after.finishes.silk]).toEqual([6, 5])
    expect(after.spools).toBe(save.spools)
    expect(printing(after)).toMatchObject({ part: 'dragon-eggs', plastic: 'PLA', finish: 'silk' })
  })

  it('is only for a copy for the stall, of something made in PLA', () => {
    // 1. Set up: silk, an order for dragon eggs, and plant pots, which are ASA
    const save = { ...withSilk, orders: [{ id: 'order-1', item: 'dragon-eggs', price: 24, note: 0 }] }

    // 2. Do one thing: ask where silk can go
    const answers = [['dragon-eggs', FOR_THE_STALL], ['dragon-eggs', 'order-1'], ['plant-pots', FOR_THE_STALL]].map(([item, whoFor]) => canHaveAFinish(village, save, item!, whoFor!))

    // 3. Check: only the first, and trying the others leaves the very same save
    expect(answers).toEqual([true, false, false])
    expect(startSale(village, save, 'printer-1', 'dragon-eggs', 'order-1', 'silk')).toBe(save)
    expect(startSale(village, save, 'printer-1', 'plant-pots', FOR_THE_STALL, 'silk')).toBe(save)
  })

  it('cannot be used when there is none of it, however much PLA there is', () => {
    // 1. Set up: silk, and no beach
    const save = withSilk

    // 2. Do one thing: try to print in beach
    const after = eggs(save, 'beach')

    // 3. Check: not enough plastic, and nothing has started
    expect(whyNotSale(village, save, 'printer-1', 'dragon-eggs', 'beach')).toBe('no-plastic')
    expect(after).toBe(save)
    expect(finishesLeft(village, save).map(({ id }) => id)).toEqual(['silk'])
  })
})

describe('starting a print in a finish', () => {
  it('says the finish, and not the plastic it is made of', () => {
    // 1. Set up: silk on the rack
    const save = withSilk

    // 2. Do one thing: start dragon eggs in it, from the page
    const { says } = printCopy(village, save, 'printer-1', 'dragon-eggs', FOR_THE_STALL, 'silk')

    // 3. Check: silk
    expect(says[0]!.words).toMatch(/^Dragon eggs, in silk\. /)
  })
})

describe('a copy in a finish', () => {
  it('goes in the box apart from the plain ones, and is still there when the game is opened again', () => {
    // 1. Set up: one plain in the box, and one in silk on the printer
    const save = eggs({ ...withSilk, stock: { 'dragon-eggs': 1 } }, 'silk')

    // 2. Do one thing: let it finish, and read the save back
    const after = passTime(village, save, 400)
    const read = decodeSave(village, JSON.stringify(after))

    // 3. Check: one of each, two in all, and none lost
    expect(after.stock).toEqual({ 'dragon-eggs': 1, 'dragon-eggs in silk': 1 })
    expect(countInTheBox(after, 'dragon-eggs')).toBe(2)
    expect(read).toEqual({ ok: true, value: after })
    expect(readCopy(copyKey({ item: 'dragon-eggs', finish: 'silk' }))).toEqual({ item: 'dragon-eggs', finish: 'silk' })
  })

  it('sells for a third more', () => {
    // 1. Set up: one box of dragon eggs in silk on the stall, and one plain
    const evenings = ['dragon-eggs', 'dragon-eggs in silk'].map(key => ({ ...withSilk, stock: { [key]: 1 }, minute: 1100 }))

    // 2. Do one thing: sell each to somebody who hears nothing but the ticket, and to nobody in particular
    const prices = evenings.map(save => stallDay(village, save).talkers[0]!.price)
    const quietly = evenings.map(save => closeStall(village, save, { talkers: [], quietly: Object.keys(save.stock) }, []))

    // 3. Check: £24 and £32, both ways, and the box is empty after
    expect(prices).toEqual([24, 32])
    expect(quietly.map(({ cash }) => cash - 100)).toEqual([24, 32])
    expect(quietly.map(({ stock }) => stock)).toEqual([{}, {}])
    expect(copySells(village, { item: 'dragon-eggs' })).toBe(24)
  })
})
