import type { Save } from '../src/rules/types'
import { describe, expect, it } from 'vitest'
import { THINGS } from '../src/games/apart'
import { printCopy } from '../src/play/doing'
import { finishesByVan } from '../src/rules/deliveries'
import { isDesign, yourDesigns } from '../src/rules/designs'
import { onTheTableTonight, stallDay } from '../src/rules/haggling'
import { forSale } from '../src/rules/items'
import { FOR_THE_STALL, runPrinters, saleMinutes, sparesToPrint, startSale } from '../src/rules/printing'
import { decodeSave } from '../src/rules/save'
import { village } from '../src/rules/village'
import { fitted, plenty, saveWith } from './save-with'

/** Tuesday of the first week: a printer, plenty of everything, and nowhere to sell a thing. */
const firstWeek = (changes: Partial<Save> = {}) => saveWith({ day: 2, minute: 9 * 60, spools: plenty, fitted: fitted('gate-handle'), ...changes })
const ids = (items: readonly { id: string }[]) => items.map(({ id }) => id)
function makeOne(save: Save, id: string) {
  const printing = printCopy(village, save, 'printer-1', id, FOR_THE_STALL).save
  return runPrinters(village, printing, saleMinutes(village, save, id) + 1)
}

function reopened(raw: unknown) {
  const read = decodeSave(village, JSON.stringify(raw))
  if (!read.ok)
    throw new Error(read.detail)
  return read.value
}

describe('your drawings', () => {
  it('can be printed from the day you have them, with no job, no stall and nobody asking', () => {
    // 1. Set up: a first week with no drawings, and one with the toast rack
    const [without, withOne] = [firstWeek(), firstWeek({ designs: ['toast-rack'] })]

    // 2. Do one thing: see what there is to print, and press print
    const found = [without, withOne].map(save => [ids(sparesToPrint(village, save)), startSale(village, save, 'printer-1', 'toast-rack', FOR_THE_STALL).printers[0]!.job?.part])

    // 3. Check: there is nothing to print without it, and nothing in the way with it
    expect(found).toEqual([[[], undefined], [['toast-rack'], 'toast-rack']])
  })

  it.each(ids(village.designs))('come off the printer and into the box: %s', (id) => {
    // 1. Set up: somebody who has the drawing
    const save = firstWeek({ designs: [id] })

    // 2. Do one thing: print one, and wait
    const after = makeOne(save, id)

    // 3. Check: there is one in the box, and less on the spool it is made from
    const { plastic } = village.designs.find(design => design.id === id)!
    expect(after.stock).toEqual({ [id]: 1 })
    expect(after.spools[plastic]).toBeLessThan(save.spools[plastic])
  })

  it('are never what somebody orders in a box', () => {
    // 1. Set up: a stall and a drawing of everything
    const save = saveWith({ day: 30, minute: 9 * 60, spools: plenty, fitted: fitted('gate-handle', 'stall-pegs'), designs: ids(village.designs) })

    // 2. Do one thing: see what there is to order
    const orders = forSale(village, save)

    // 3. Check: none of it is one of yours
    expect(orders.filter(({ id }) => isDesign(village, id))).toEqual([])
  })

  it('sell on the stall like anything else, and are what a collector comes for', () => {
    // 1. Set up: a Saturday evening with six bees in the box and nothing else, for forty weeks
    const saturdays = Array.from({ length: 40 }, (_, week) => saveWith({ day: 20 + week * 7, minute: 18 * 60, fitted: fitted('stall-pegs'), designs: ['bee'], stock: { bee: 6 } }))

    // 2. Do one thing: see who stops
    const kinds = new Set(saturdays.flatMap(save => stallDay(village, save).talkers.map(({ kind }) => kind)))

    // 3. Check: all six go out, a collector is among them, and nobody asks whose a bee was
    expect(onTheTableTonight(saturdays[0]!)).toHaveLength(6)
    expect(kinds.has('collector')).toBe(true)
    expect(kinds.has('neighbour')).toBe(false)
  })

  it('bring the finishes on to the van’s slip, stall or no stall', () => {
    // 1. Set up: the first week, with a drawing and without
    const saves = [firstWeek(), firstWeek({ designs: ['bee'] })]

    // 2. Do one thing: read the slip
    const slips = saves.map(save => finishesByVan(village, save).length)

    // 3. Check: nobody is sold silk with nothing to make in it
    expect(slips).toEqual([0, 3])
  })

  it('leave alone one that this version of the game has never heard of', () => {
    // 1. Set up: a save with a drawing from a village that has not been built yet
    const save = reopened({ ...firstWeek(), designs: ['toast-rack', 'other-lighthouse'] })

    // 2. Do one thing: turn to the page of drawings
    const page = ids(yourDesigns(village, save))

    // 3. Check: it is not on the page, and it is still in the save for when it is
    expect(page).toEqual(['toast-rack'])
    expect(save.designs).toEqual(['toast-rack', 'other-lighthouse'])
  })

  it('include something for every single thing you can take apart', () => {
    // 1. Set up: everything that is ever left out on kerb day
    const inside = THINGS.map(({ design }) => design)

    // 2. Do one thing: look each of them up
    const missing = inside.filter(id => !isDesign(village, id))

    // 3. Check: every one is something you can print
    expect(inside.length).toBeGreaterThan(5)
    expect(missing).toEqual([])
  })
})
