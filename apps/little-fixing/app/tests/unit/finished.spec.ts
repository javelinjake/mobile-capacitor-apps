import type { Save } from '@ld/little-fixing-core'
import { fillForMe, passTime, pickUp, platesLaid, press, rooms, startPrint, village } from '@ld/little-fixing-core'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { pickedUp } from '@/game/noticing'
import { newGame } from '@/game/store'
import { places } from '@/world/places'
import { boxOf } from './box'
import { standInCanvas } from './canvas'

const PEGS = 'shelf-pegs'
const RINGS = 'hook-a-duck-rings'
const start: Save = {
  ...newGame(1).save,
  place: 'garage',
  canCarry: 4,
  asked: [PEGS, RINGS, 'gate-handle'],
  measured: [PEGS, RINGS, 'gate-handle'],
  spools: { PLA: 9, PETG: 9, TPU: 9, ASA: 9, Nylon: 9 },
  printers: [{ id: 'one', kind: 'small', job: null }, { id: 'two', kind: 'large', job: null }],
}
/** Pegs finished on the first printer in the garage, and rings on the second. */
const done = passTime(village, startPrint(village, startPrint(village, start, 'one', PEGS, 'PLA'), 'two', RINGS, 'PLA'), 300)

const lookOf = (name: string, save: Save, room: keyof typeof places = 'garage') => places[room]!.sprites.find(sprite => sprite.name === name)!.now!({ save, now: 0, isCalm: true, lamps: 0, you: { x: 0, y: 0 } })!
/** What is lying finished on each printer, and what is on the shelf. */
function seen(save: Save) {
  const beds = ['printer-0', 'printer-1'].map((name) => {
    const [, state, part] = lookOf(name, save).split('/')
    return state === 'ready' ? part : state
  })
  return [...beds, lookOf('shelf', save)]
}

beforeEach(() => standInCanvas())
afterEach(() => vi.restoreAllMocks())

describe('a finished print', () => {
  it('is lifted from the printer it is standing on, in the far bays of the works as well', () => {
    // 1. Set up: seven printers in the works, with a gate handle finished on the last one you bought
    const printers = Array.from({ length: 7 }, (_, index) => ({ id: `printer-${index + 1}`, kind: 'small' as const, job: null }))
    const save: Save = { ...start, place: 'works-3', printers, shelf: [{ part: 'gate-handle', plastic: 'ASA', printer: 'printer-7' }] }

    // 2. Do one thing: pick it up
    const from = pickedUp(save, pickUp(save, 'gate-handle'))!.from

    // 3. Check: it is the printer in bay 3 that has it on, and that is where it comes from
    const withIt = places.works!.sprites.filter(({ name }) => name.startsWith('printer-') && lookOf(name, save, 'works')?.includes('/ready/gate-handle')).map(({ name }) => name)
    expect(withIt).toEqual([from])
    expect(from).not.toBe('printer-6')
  })

  it('is the one you see yourself lift, however long something else has been on the shelf', () => {
    // 1. Set up: the pegs put by on the shelf yesterday, the rings just off the second printer, and a backpack
    const save: Save = { ...done, canCarry: 4, shelf: [{ ...done.shelf[0]!, printer: undefined }, done.shelf[1]!] }
    const printer = rooms.garage.things.find(({ id }) => id === 'printer-1')!

    // 2. Do one thing: press A at the second printer
    const after = press(village, save, { thing: printer }, 0).save

    // 3. Check: you have both, and it is the rings that come up off the printer
    expect(after.carrying).toHaveLength(2)
    expect(pickedUp(save, after)).toEqual({ part: RINGS, from: 'printer-1' })
  })

  it('is drawn once, on the printer that made it, and stays there when you take the other', () => {
    // 1. Set up: one waiting on each printer
    const before = seen(done)

    // 2. Do one thing: pick up either of them
    const after = [PEGS, RINGS].map(part => seen(pickUp(done, part)))

    // 3. Check: nothing on the shelf, and nothing hops from one printer to the other
    expect(before).toEqual([PEGS, RINGS, ''])
    expect(after).toEqual([['idle', RINGS, ''], [PEGS, 'idle', '']])
  })

  it('is drawn on the shelf once its printer is busy with something else', () => {
    // 1. Set up: the same two
    // 2. Do one thing: start the gate handle on the first
    const after = seen(startPrint(village, done, 'one', 'gate-handle', 'ASA'))

    // 3. Check: the pegs have moved over, and only the pegs
    expect(after).toEqual(['printing', RINGS, PEGS])
  })

  it('is drawn on the shelf as soon as it is done when somebody has bought it, because that is where you tape up its box', () => {
    // 1. Set up: a box with a gate handle and a digger wheel in it, on the first printer
    const box = boxOf('box-1', ['gate-handle', 'digger-wheel'])
    const ordered = { ...start, boxes: [box] }
    const { save } = platesLaid(village, ordered, fillForMe(village, ordered, box, 'small'), 'one')

    // 2. Do one thing: wait for it
    const after = seen(passTime(village, save, 300))

    // 3. Check: nothing on the printer, and the whole box is one thing on the shelf
    expect(after).toEqual(['idle', 'idle', 'gate-handle'])
  })
})
