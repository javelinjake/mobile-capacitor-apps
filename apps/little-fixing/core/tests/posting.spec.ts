import type { Print } from '../src/rules/types'
import { describe, expect, it } from 'vitest'
import { payFor } from '../src/rules/boxes'
import { boxUp, postParcels } from '../src/rules/parcels'
import { village } from '../src/rules/village'
import { patTakes } from '../src/story/told'
import { boxOf, fitted, saveWith } from './save-with'

const parts = (count: number) => village.parts.map(({ id }) => id).filter(id => id !== 'lens-gear' && id !== 'belt-roller').slice(0, count)
const parcel = (number: number): Print => ({ part: 'dragon-eggs', plastic: 'PLA', for: `box-${number}` })
const boxes = [1, 2, 3].map(number => boxOf(`box-${number}`, ['dragon-eggs', 'cable-clips']))

describe('boxing up', () => {
  /** Three boxes finished, a part for Bex beside them, and room in your hands for two. */
  const shelf = saveWith({ day: 2, open: ['home', 'street'], boxes, shelf: [parcel(1), { part: 'gate-handle', plastic: 'ASA' }, parcel(2), parcel(3)], canCarry: 2, minute: 600 })

  it('packs as many as you can carry, five minutes each, however much is in them', () => {
    // 1. Set up: three boxes finished, and room for two
    const save = shelf

    // 2. Do one thing: box them up
    const after = boxUp(village, save)

    // 3. Check: the oldest two are in your hands, it is ten minutes later, and the rest are where they were
    expect(after.carrying).toEqual([parcel(1), parcel(2)])
    expect(after.minute).toBe(610)
    expect(after.shelf.map(print => print.part)).toEqual(['gate-handle', 'dragon-eggs'])
  })

  it('takes no time once Marta or the belt is packing them', () => {
    // 1. Set up: thirty parts fitted, or the belt mended, and late enough that Tomasz has gone home
    const marta = { ...shelf, fitted: fitted(...parts(30)) }
    const belt = { ...shelf, fitted: fitted('belt-roller'), minute: 23 * 60 }

    // 2. Do one thing: box them up
    const after = [marta, belt].map(save => boxUp(village, save))

    // 3. Check: two parcels each, and not a minute gone
    expect(after.map(({ carrying, minute }) => [carrying.length, minute])).toEqual([[2, 600], [2, 23 * 60]])
  })

  it('never keeps you up until you nod off', () => {
    // 1. Set up: three minutes to one in the morning
    const save = { ...shelf, minute: 24 * 60 + 57 }

    // 2. Do one thing: box up two
    const after = boxUp(village, save)

    // 3. Check: still the same day, with both of them
    expect([after.day, after.minute, after.carrying.length]).toEqual([2, 24 * 60 + 59, 2])
  })

  it('does nothing with your hands full, or with nothing to pack', () => {
    // 1. Set up: a part in the only hand you have, and an empty shelf
    const full = { ...shelf, canCarry: 1, carrying: [{ part: 'radio-knob', plastic: 'ASA' as const }] }
    const empty = { ...shelf, shelf: [] }

    // 2. Do one thing: try to box something up
    const after = [boxUp(village, full) === full, boxUp(village, empty) === empty]

    // 3. Check: the very same save, both times
    expect(after).toEqual([true, true])
  })
})

describe('posting parcels', () => {
  it('pays for everything in every box you are carrying, and crosses the box out', () => {
    // 1. Set up: two parcels and a part for Bex, with three boxes in the book
    const handle: Print = { part: 'gate-handle', plastic: 'ASA' }
    const save = saveWith({ boxes, carrying: [parcel(1), handle, parcel(3)], canCarry: 4 })

    // 2. Do one thing: put them on Pat's counter
    const after = postParcels(save)

    // 3. Check: £33 for each box, one left, one line on the bedtime page, and Bex's handle still in your hands
    expect([after.cash, after.boxes.map(({ id }) => id), after.carrying]).toEqual([22 + 66, ['box-2'], [handle]])
    expect(after.today).toEqual([{ what: 'posted', count: 2, money: 66 }])
  })

  it('does nothing when you have none', () => {
    // 1. Set up: empty hands
    const save = saveWith({ boxes })

    // 2. Do one thing: try to post something, and a box that went last week
    const after = [postParcels(save), payFor(save, ['box-99'])]

    // 3. Check: the very same save, both times
    expect(after.every(each => each === save)).toBe(true)
  })
})

describe('what Pat says about a parcel', () => {
  it('is something else every day for a week and more, for one or for several', () => {
    // 1. Set up: eight days running
    const days = Array.from({ length: 8 }, (_, day) => 20 + day)

    // 2. Do one thing: hand over one parcel on each, and then three
    const said = [1, 3].map(count => days.map(day => patTakes(count, day)[0]!.words))

    // 3. Check: never the same twice
    expect(said.map(words => new Set(words).size)).toEqual([8, 8])
  })
})
