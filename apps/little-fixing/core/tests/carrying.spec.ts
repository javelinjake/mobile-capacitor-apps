import type { Print, Save } from '../src/rules/types'
import { describe, expect, it } from 'vitest'
import { rooms } from '../src/places/rooms'
import { press } from '../src/play/press'
import { fit, pickUp } from '../src/rules/jobs'
import { runPrinters } from '../src/rules/printing'
import { village } from '../src/rules/village'
import * as told from '../src/story/told'
import { fitted, saveWith } from './save-with'

const handle: Print = { part: 'gate-handle', plastic: 'ASA' }
const knob: Print = { part: 'radio-knob', plastic: 'ASA' }
const piece: Print = { part: 'lens-gear', plastic: 'Nylon' }

describe('carrying', () => {
  it('stops at what you can carry', () => {
    // 1. Set up: two finished parts on the shelf, and room for one
    const save = saveWith({ asked: ['gate-handle', 'radio-knob'], shelf: [handle, knob], canCarry: 1 })

    // 2. Do one thing: try to pick up both
    const one = pickUp(save, 'gate-handle')
    const two = pickUp(one, 'radio-knob')

    // 3. Check: the second stays where it is until you have a backpack
    expect(two).toBe(one)
    expect(pickUp({ ...one, canCarry: 4 }, 'radio-knob').carrying).toHaveLength(2)
  })

  it('takes the lens gear up one piece at a time, and two at a time once you have a bag', () => {
    // 1. Set up: eight pieces finished, with your bare hands, with the backpack and with the bike
    const saves = [1, 4, 8].map(canCarry => saveWith({ asked: ['lens-gear'], shelf: Array.from({ length: 8 }, () => piece), canCarry }))

    // 2. Do one thing: pick up as many as you can, fit one of them, and try again
    const upAndUp = (save: Save) => [1, 2, 3].reduce(after => pickUp(after, 'lens-gear'), save)
    const first = saves.map(upAndUp)
    const next = first.map(save => upAndUp(fit(village, save, 'lens-gear', 0)))

    // 3. Check: one, or two however big the bag is, and one more for each that goes in
    expect(first.map(({ carrying }) => carrying.length)).toEqual([1, 2, 2])
    expect(next.map(({ carrying, shelf }) => [carrying.length, shelf.length])).toEqual([[1, 6], [2, 5], [2, 5]])
  })

  it('leaves behind anything nobody is waiting for, so your hands are never stuck full', () => {
    // 1. Set up: a finished handle, and nobody asking for one
    const save = saveWith({ shelf: [handle] })

    // 2. Do one thing: try to pick it up
    const after = pickUp(save, 'gate-handle')

    // 3. Check: the very same save
    expect(after).toBe(save)
  })

  it('gives you the newest when you changed your mind and printed it twice', () => {
    // 1. Set up: a handle in PLA, and then one in ASA
    const save = saveWith({ asked: ['gate-handle'], shelf: [{ ...handle, plastic: 'PLA' }, handle] })

    // 2. Do one thing: pick it up
    const after = pickUp(save, 'gate-handle')

    // 3. Check: the second one is in your hands
    expect(after.carrying).toEqual([handle])
  })

  it('leaves the parcels to the counter when you fit something', () => {
    // 1. Set up: Len wants a new knob, and the only one you have is boxed up for somebody else
    const save = saveWith({ asked: ['radio-knob'], fitted: { 'radio-knob': { day: 1, plastic: 'PLA', pieces: 1 } }, carrying: [{ ...knob, for: 'box-3' }] })

    // 2. Do one thing: try to fit it
    const after = fit(village, save, 'radio-knob', 0)

    // 3. Check: the very same save
    expect(after).toBe(save)
  })
})

describe('picking up at a printer', () => {
  /** The knob has been put by on the shelf since yesterday, the hooks have just come off the first printer, and the flap off the second. */
  const printed = (canCarry: number) => saveWith({
    asked: ['radio-knob', 'cup-hooks', 'letterbox-flap'],
    shelf: [knob, { part: 'letterbox-flap', plastic: 'PETG', printer: 'printer-2' }, { part: 'cup-hooks', plastic: 'PLA', printer: 'printer-1' }],
    printers: ['printer-1', 'printer-2'].map(id => ({ id, kind: 'small', job: null })),
    canCarry,
  })
  /** Where they stand is counted from nothing: the first printer is on stand 0. */
  const at = (thing: string) => ({ thing: rooms.bedroom.things.find(({ id }) => id === thing)! })

  it('takes what is on that printer, and leaves what is on the shelf where it is', () => {
    // 1. Set up: something on the shelf and something on both printers, and one pair of hands
    const save = printed(1)

    // 2. Do one thing: press A at each printer, and at the shelf
    const got = ['printer-0', 'printer-1', 'shelf'].map(thing => press(village, save, at(thing), 0).save)

    // 3. Check: each gives you its own, and nobody has touched the others
    expect(got.map(({ carrying }) => carrying.map(({ part }) => part))).toEqual([['cup-hooks'], ['letterbox-flap'], ['radio-knob']])
    expect(got[0]!.shelf).toContain(knob)
  })

  it('with a backpack, takes that one first and the shelf’s last', () => {
    // 1. Set up: the same, with room for four, and with room for two
    const saves = [printed(4), printed(2)]

    // 2. Do one thing: press A at the first printer
    const got = saves.map(save => press(village, save, at('printer-0'), 0).save.carrying.map(({ part }) => part))

    // 3. Check: the fresh one is the first in your hands, and what waits longest is what is on the shelf
    expect(got).toEqual([['cup-hooks', 'letterbox-flap', 'radio-knob'], ['cup-hooks', 'letterbox-flap']])
  })
})

describe('a spare copy', () => {
  const twoHandles = saveWith({ asked: ['gate-handle'], shelf: [{ ...handle, plastic: 'PLA' }], carrying: [handle] })

  it('goes in the box for the stall once the job is done', () => {
    // 1. Set up: one handle in your hands and another on the shelf
    const save = twoHandles

    // 2. Do one thing: fit the one you are holding
    const after = fit(village, save, 'gate-handle', 0)

    // 3. Check: nothing is left on the shelf, and there is one to sell
    expect([after.shelf, after.stock]).toEqual([[], { 'gate-handle': 1 }])
  })

  it('goes in the box as well when it was still printing', () => {
    // 1. Set up: the job was finished while a second handle was on the printer
    const save: Save = saveWith({
      fitted: fitted('gate-handle'),
      printers: [{ id: 'printer-1', kind: 'small', job: { ...handle, left: 5, takes: 40 } }],
    })

    // 2. Do one thing: let it finish
    const after = runPrinters(village, save, 5)

    // 3. Check: straight in the box
    expect([after.shelf, after.stock]).toEqual([[], { 'gate-handle': 1 }])
  })

  it('brings up the backpack the first time you walk back for something you had to leave', () => {
    // 1. Set up: three jobs finished on the shelf, with bare hands and with a backpack
    const three: Print[] = [knob, { part: 'letterbox-flap', plastic: 'PETG' }, { part: 'cup-hooks', plastic: 'PLA' }]
    const [bare, bag] = [1, 4].map(canCarry => saveWith({ asked: three.map(({ part }) => part), shelf: three, canCarry, fitted: fitted('gate-handle') }))
    const shelf = { thing: rooms.bedroom.things.find(({ id }) => id === 'shelf')! }
    const [backpack] = told.first.backpack

    // 2. Do one thing: pick up, put in, and come back, until the shelf is empty
    const trips = [bare!, bag!].map((save) => {
      const said: boolean[] = []
      while (save.shelf.length > 0) {
        const { save: up, says } = press(village, save, shelf, 0)
        said.push(says.includes(backpack!))
        save = up.carrying.reduce((after, { part }) => fit(village, after, part, 0), up)
      }
      return said
    })

    // 3. Check: the second time, and only then, and never to somebody who has one
    expect(trips).toEqual([[false, true, false], [false]])
  })
})
