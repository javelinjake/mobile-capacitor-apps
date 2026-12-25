import type { Order, Printer, Save } from '../src/rules/types'
import { describe, expect, it } from 'vitest'
import { passTime } from '../src/rules/day'
import { orderStage, printMinutes, saleMinutes, startSale, whyNotSale } from '../src/rules/printing'
import { village } from '../src/rules/village'
import { fitted, plenty, printers, saveWith } from './save-with'

const order = (id: string, item: string): Order => ({ id, item, price: 10, note: 0 })
const large: Printer = { id: 'large', kind: 'large', job: null }
const bag: Printer = { id: 'bag', kind: 'travelling', job: null }
/** One small printer and one large, a few things on the pegboard, and an order for each kind of thing. */
const shop = saveWith({
  fitted: { ...fitted('gate-handle', 'dodgem-corner'), 'cup-hooks': { day: 2, plastic: 'ASA', pieces: 1 } },
  printers: [...printers(1), large, bag],
  spools: plenty,
  orders: [order('order-1', 'cup-hooks'), order('order-2', 'dragon-eggs'), order('order-3', 'dodgem-corner')],
})

describe('a copy to sell', () => {
  it('comes in the plastic the first one was made in, right or wrong', () => {
    // 1. Set up: cup hooks that were fitted in ASA, though PLA would have done
    const save = shop

    // 2. Do one thing: print some for an order, and a dragon egg for another
    const after = startSale(village, startSale(village, save, 'printer-1', 'cup-hooks', 'order-1'), 'large', 'dragon-eggs', 'order-2')

    // 3. Check: ASA again for the hooks, and the egg’s own plastic for the egg
    expect(after.printers.map(({ job }) => job?.plastic)).toEqual(['ASA', 'PLA', undefined])
    expect([after.spools.ASA, after.spools.PLA]).toEqual([98, 98])
  })

  it('needs the large printer and three prints of plastic when it is a big one', () => {
    // 1. Set up: an order for a dodgem corner
    const save = shop

    // 2. Do one thing: try the small printer, then the large
    const [small, big] = ['printer-1', 'large'].map(printer => startSale(village, save, printer, 'dodgem-corner', 'order-3'))

    // 3. Check: refused, then started
    expect(small).toBe(save)
    expect([big!.printers[1]!.job?.part, big!.spools.TPU]).toEqual(['dodgem-corner', 96])
  })

  it('is refused for the same reasons as a job, except being measured', () => {
    // 1. Set up: a printer that is busy, a small one for a big thing, no plastic, ten at night, and the travelling printer
    const busy = startSale(village, shop, 'printer-1', 'cup-hooks', 'order-1')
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

  it('is never made twice for the same order', () => {
    // 1. Set up: an order that is already on the small printer
    const save = startSale(village, shop, 'printer-1', 'cup-hooks', 'order-1')

    // 2. Do one thing: start it on the other printer too, and start one for an order that does not exist
    const after = [startSale(village, save, 'large', 'cup-hooks', 'order-1'), startSale(village, save, 'large', 'cup-hooks', 'order-9')]

    // 3. Check: the very same save, twice
    expect(after.every(result => result === save)).toBe(true)
  })

  it('waits on the shelf, where it is boxed up, with its order on it', () => {
    // 1. Set up: hooks on the printer for the first order
    const save = startSale(village, shop, 'printer-1', 'cup-hooks', 'order-1')

    // 2. Do one thing: wait the 50 minutes
    const after = passTime(village, save, 50)

    // 3. Check: the order book follows it until it is done
    expect([shop, save, after].map(each => orderStage(each, 'order-1'))).toEqual(['not-started', 'printing', 'ready'])
    expect(after.shelf).toEqual([{ part: 'cup-hooks', plastic: 'ASA', for: 'order-1' }])
  })
})

describe('a copy for the stall', () => {
  const withStall = { ...shop, fitted: { ...shop.fitted, ...fitted('stall-pegs') } }

  it('goes straight in the box when it is done', () => {
    // 1. Set up: hooks on the printer for Saturday
    const save = startSale(village, withStall, 'printer-1', 'cup-hooks', 'stall')

    // 2. Do one thing: wait the 50 minutes
    const after = passTime(village, save, 50)

    // 3. Check: in the box, and nothing on the shelf to pick up
    expect([after.stock, after.shelf]).toEqual([{ 'cup-hooks': 1 }, []])
  })

  it('cannot be made before there is a stall, or of something you have never made', () => {
    // 1. Set up: a village with no stall yet, and one with a stall and no radio knob on the pegboard
    const tries: [Save, string][] = [[shop, 'cup-hooks'], [withStall, 'radio-knob']]

    // 2. Do one thing: try to print for the stall
    const after = tries.map(([save, item]) => startSale(village, save, 'printer-1', item, 'stall') === save)

    // 3. Check: the very same save, both times
    expect(after).toEqual([true, true])
  })
})
