import type { Save } from '../src'
import { describe, expect, it } from 'vitest'
import { copyKey, copyName, countInTheBox, decodeSave, passTime, readCopy } from '../src'
import { stallDay } from '../src/rules/haggling'
import { FOR_THE_STALL, startSale } from '../src/rules/printing'
import { closeStall } from '../src/rules/stall'
import { village } from '../src/rules/village'
import { fitted, printers, saveWith } from './save-with'

/** Saturday, with the stall up, two printers, and five prints of Beach: the first two came out lumpy. */
const lumpy: Save = saveWith({
  day: 6,
  cash: 100,
  fitted: fitted('stall-pegs'),
  open: ['home', 'street', 'pier'],
  hasTicket: true,
  printers: printers(3),
  finishes: { silk: 1, wood: 0, glow: 0, beach: 5 },
  beach: { day: 5, taken: [], bits: 0, lumpy: 2 },
})
const eggs = (save: Save, printer: string, finish: 'silk' | 'beach') => startSale(village, save, printer, 'dragon-eggs', FOR_THE_STALL, finish)

describe('beach that came out lumpy', () => {
  it('is used up first, and what is made of it is lumpy as well', () => {
    // 1. Set up: five prints of Beach, two of them lumpy
    const save = lumpy

    // 2. Do one thing: print three things in it, one after another
    const after = ['printer-1', 'printer-2', 'printer-3'].reduce((now, printer) => eggs(now, printer, 'beach'), save)

    // 3. Check: the first two are lumpy and the third is not, and there are no lumps left to keep count of
    expect(after.printers.map(({ job }) => job?.isLumpy ?? false)).toEqual([true, true, false])
    expect([after.finishes.beach, after.beach.lumpy]).toEqual([2, undefined])
  })

  it('has nothing to do with the other finishes', () => {
    // 1. Set up: silk and lumpy Beach on the same rack
    const save = lumpy

    // 2. Do one thing: print in silk
    const after = eggs(save, 'printer-1', 'silk')

    // 3. Check: no lumps in the silk, and as much lumpy Beach as before
    expect(after.printers[0]!.job!.isLumpy).toBeUndefined()
    expect(after.beach).toBe(save.beach)
  })

  it('goes in the box apart from the even ones, and is still lumpy when the game is opened again', () => {
    // 1. Set up: one of each printing
    const save = eggs(eggs({ ...lumpy, beach: { ...lumpy.beach, lumpy: 1 } }, 'printer-1', 'beach'), 'printer-2', 'beach')

    // 2. Do one thing: let them finish, and read the save back
    const after = passTime(village, save, 600)
    const read = decodeSave(village, JSON.stringify(after))

    // 3. Check: two in the box, by two names, and both still there
    expect(after.stock).toEqual({ 'dragon-eggs in beach': 1, 'dragon-eggs in beach, lumpy': 1 })
    expect(countInTheBox(after, 'dragon-eggs')).toBe(2)
    expect(read).toEqual({ ok: true, value: after })
  })

  it('has a name that can be written down and read back, and says it is lumpy', () => {
    // 1. Set up: dragon eggs in lumpy Beach
    const copy = { item: 'dragon-eggs', finish: 'beach', isLumpy: true } as const

    // 2. Do one thing: write down what it is, and read it back
    const back = readCopy(copyKey(copy))

    // 3. Check: the same, and it says so on the page
    expect(back).toEqual(copy)
    expect(copyName(village, copy)).toBe('Dragon eggs, lumpy beach')
  })

  it('sells for exactly what an even one does, to anybody who buys at the stall', () => {
    // 1. Set up: one in the box, even in one village and lumpy in the other
    const boxes = ['dragon-eggs in beach', 'dragon-eggs in beach, lumpy'].map((key): Save => ({ ...lumpy, minute: 1100, stock: { [key]: 1 } }))

    // 2. Do one thing: have the same Saturday with each, and sell each to nobody in particular
    const tickets = boxes.map(save => stallDay(village, save).talkers[0]!)
    const quietly = boxes.map(save => closeStall(village, save, { talkers: [], quietly: Object.keys(save.stock) }, []))

    // 3. Check: the same price on both tickets, which is the £32 that silk is, and nothing left in either box
    expect(tickets.map(({ price, isLumpy }) => [price, isLumpy ?? false])).toEqual([[32, false], [32, true]])
    expect(quietly.map(({ cash, stock }) => [cash - 100, stock])).toEqual([[32, {}], [32, {}]])
  })
})
