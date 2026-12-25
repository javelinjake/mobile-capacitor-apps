import { describe, expect, it } from 'vitest'
import { buyGear, buySpool } from '../src/rules/buying'
import { fit } from '../src/rules/jobs'
import { postParcels } from '../src/rules/orders'
import { village } from '../src/rules/village'
import { saveWith } from './save-with'

describe('the day’s takings', () => {
  it('have one line for each kind of thing, and add up to what is in your pocket', () => {
    // 1. Set up: two parts to fit, two parcels to post, and £100
    const save = saveWith({
      cash: 100,
      open: ['home', 'street'],
      asked: ['gate-handle', 'radio-knob'],
      carrying: [
        { part: 'gate-handle', plastic: 'ASA' },
        { part: 'radio-knob', plastic: 'ASA' },
        { part: 'dragon-eggs', plastic: 'PLA', for: 'order-1' },
      ],
      orders: [{ id: 'order-1', item: 'dragon-eggs', price: 24, note: 0 }],
    })

    // 2. Do one thing: have a busy day
    let after = fit(village, save, 'gate-handle', 0)
    after = buySpool(village, after, 'ASA')
    after = postParcels(after)
    after = fit(village, after, 'radio-knob', 0)
    after = buySpool(village, after, 'ASA')
    after = buyGear(village, after, 'backpack')

    // 3. Check: four lines, the two spools on one of them, and the sum is right
    expect(after.today).toEqual([
      { what: 'mended', count: 2, money: 13 },
      { what: 'bought', name: 'Spool of ASA', count: 2, money: -40 },
      { what: 'posted', count: 1, money: 24 },
      { what: 'bought', name: 'Backpack', count: 1, money: -45 },
    ])
    expect(after.today.reduce((sum, { money }) => sum + money, 100)).toBe(after.cash)
  })

  it('count something mended for nothing', () => {
    // 1. Set up: a cracked handle, and a new one in your hands
    const save = saveWith({ fitted: { 'gate-handle': { day: 1, plastic: 'PLA', pieces: 1 } }, asked: ['gate-handle'], carrying: [{ part: 'gate-handle', plastic: 'ASA' }] })

    // 2. Do one thing: fit it
    const after = fit(village, save, 'gate-handle', 0)

    // 3. Check: one thing mended, for £0
    expect(after.today).toEqual([{ what: 'mended', count: 1, money: 0 }])
  })
})
