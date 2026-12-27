import type { Printer, Save } from '../src/rules/types'
import { describe, expect, it } from 'vitest'
import { boxStage } from '../src/rules/boxes'
import { passTime } from '../src/rules/day'
import { printMinutes, saleMinutes, startSale, whyNotSale } from '../src/rules/printing'
import { village } from '../src/rules/village'
import { boxOf, fitted, plenty, printers, saveWith } from './save-with'

const large: Printer = { id: 'large', kind: 'large', job: null }
const bag: Printer = { id: 'bag', kind: 'travelling', job: null }
/** One small printer and one large, a few things on the pegboard, a stall, and a box with something big in it. */
const shop = saveWith({
  fitted: { ...fitted('gate-handle', 'dodgem-corner', 'stall-pegs'), 'cup-hooks': { day: 2, plastic: 'ASA', pieces: 1 } },
  printers: [...printers(1), large, bag],
  spools: plenty,
  boxes: [boxOf('box-1', ['dodgem-corner', 'printer-feet'])],
})

describe('a copy to sell', () => {
  it('comes in the plastic the first one was made in, right or wrong', () => {
    // 1. Set up: cup hooks that were fitted in ASA, though PLA would have done
    const save = shop

    // 2. Do one thing: print some for the stall, and a dragon egg as well
    const after = startSale(village, startSale(village, save, 'printer-1', 'cup-hooks', 'stall'), 'large', 'dragon-eggs', 'stall')

    // 3. Check: ASA again for the hooks, and the egg’s own plastic for the egg
    expect(after.printers.map(({ job }) => job?.plastic)).toEqual(['ASA', 'PLA', undefined])
    expect([after.spools.ASA, after.spools.PLA]).toEqual([98, 98])
  })

  it('needs the large printer and three prints of plastic when it is a big one', () => {
    // 1. Set up: a box with a dodgem corner in it
    const save = shop

    // 2. Do one thing: try the small printer, then the large
    const [small, big] = ['printer-1', 'large'].map(printer => startSale(village, save, printer, 'dodgem-corner', 'box-1'))

    // 3. Check: refused, then started
    expect(small).toBe(save)
    expect([big!.printers[1]!.job?.part, big!.spools.TPU]).toEqual(['dodgem-corner', 96])
  })

  it('is refused for the same reasons as a job, except being measured', () => {
    // 1. Set up: a printer that is busy, a small one for a big thing, no plastic, ten at night, and the travelling printer
    const busy = startSale(village, shop, 'printer-1', 'cup-hooks', 'stall')
    const tries: [Save, string, string][] = [
      [busy, 'printer-1', 'dragon-eggs'],
      [shop, 'printer-1', 'dodgem-corner'],
      [{ ...shop, spools: { ...plenty, ASA: 0 } }, 'printer-1', 'cup-hooks'],
      [{ ...shop, minute: 22 * 60 }, 'printer-1', 'cup-hooks'],
      [shop, 'bag', 'cup-hooks'],
      [shop, 'printer-1', 'cup-hooks'],
    ]

    // 2. Do one thing: ask each one why not
    const reasons = tries.map(([save, printer, item]) => whyNotSale(village, save, printer, item))

    // 3. Check: each its own reason, and nothing wrong with the last, though nobody ever measured it
    expect(reasons).toEqual(['busy', 'too-big', 'no-plastic', 'quiet', 'too-big', null])
    expect(shop.measured).toEqual([])
  })

  it('finishes a fifth sooner with the old patterns from the works, and jobs do not', () => {
    // 1. Set up: with the pattern drawers open, and without
    const withPatterns = { ...shop, fitted: { ...shop.fitted, ...fitted('pattern-drawer-pulls') } }

    // 2. Do one thing: see how long the hooks and an 85 minute set of clips take
    const [before, after] = [shop, withPatterns].map(save => ['cup-hooks', 'cable-clips'].map(item => saleMinutes(village, save, item)))

    // 3. Check: 50 and 85 minutes become 40 and 68, and the hooks for a job still take 50
    expect([before, after]).toEqual([[50, 85], [40, 68]])
    expect(printMinutes(village, withPatterns.printers[0]!, 'cup-hooks')).toBe(50)
  })

  it('is never made twice for the same box', () => {
    // 1. Set up: a big thing out of a box that is already on a large printer, and another large printer
    const save = startSale(village, { ...shop, printers: [...shop.printers, { ...large, id: 'second' }] }, 'large', 'dodgem-corner', 'box-1')

    // 2. Do one thing: start it on the other printer too, and start one for a box that does not exist
    const after = [startSale(village, save, 'second', 'dodgem-corner', 'box-1'), startSale(village, save, 'second', 'dodgem-corner', 'box-9')]

    // 3. Check: the very same save, twice
    expect(after.every(result => result === save)).toBe(true)
  })

  it('goes in its box when it is done, and waits there for the rest', () => {
    // 1. Set up: the dodgem corner on the printer, with a set of feet in the same box that nobody has laid out
    const save = startSale(village, shop, 'large', 'dodgem-corner', 'box-1')

    // 2. Do one thing: wait until it is done
    const after = passTime(village, save, saleMinutes(village, save, 'dodgem-corner'))

    // 3. Check: in the box, with nothing on the shelf to post yet, and the feet are still to do
    expect(after.boxes[0]!.pieces.map(({ isDone }) => isDone)).toEqual([true, false])
    expect([after.shelf, boxStage(after, after.boxes[0]!)]).toEqual([[], 'to-lay'])
  })
})

describe('a copy for the stall', () => {
  it('goes straight in the box when it is done', () => {
    // 1. Set up: hooks on the printer for Saturday
    const save = startSale(village, shop, 'printer-1', 'cup-hooks', 'stall')

    // 2. Do one thing: wait the 50 minutes
    const after = passTime(village, save, 50)

    // 3. Check: in the box, and nothing on the shelf to pick up
    expect([after.stock, after.shelf]).toEqual([{ 'cup-hooks': 1 }, []])
  })

  it('cannot be made before there is a stall, or of something you have never made', () => {
    // 1. Set up: a village with no stall yet, and one with a stall and no radio knob on the pegboard
    const { 'stall-pegs': _, ...noStall } = shop.fitted
    const tries: [Save, string][] = [[{ ...shop, fitted: noStall }, 'cup-hooks'], [shop, 'radio-knob']]

    // 2. Do one thing: try to print for the stall
    const after = tries.map(([save, item]) => startSale(village, save, 'printer-1', item, 'stall') === save)

    // 3. Check: the very same save, both times
    expect(after).toEqual([true, true])
  })
})
