import type { Save } from '@ld/little-fixing-core'
import { cleanup, fireEvent, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { onBed, planPlate } from '@/world/art/plate/plan'
import { boxOf } from '../box'
import { standInCanvas } from '../canvas'
import { FingerEvent } from '../finger'
import { openPage } from '../page'

const done = (...parts: string[]): Save['fitted'] => Object.fromEntries(parts.map(part => [part, { day: 1, plastic: 'ASA', pieces: 1 }]))
/** A cube, which is two high whichever way up it is, and two flat things. */
const THINGS = ['fender-plugs', 'crane-switch', 'cable-clips']
const FULL = { PLA: 9, PETG: 9, TPU: 9, ASA: 9, Nylon: 9 }
const box = boxOf('box-1', THINGS, { plastic: 'PETG', note: 5 })
const GAME: Partial<Save> = { day: 3, minute: 9 * 60, spools: FULL, fitted: done('gate-handle'), boxes: [box], nextBox: 9 }

const open = (save: Partial<Save> = GAME) => openPage({ kind: 'plate', printer: 'printer-1', box: 'box-1' }, { save })
const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))
const block = (name: string) => screen.getByRole('button', { name: new RegExp(`^${name}\\.`) })
const labelOf = (name: string) => block(name).getAttribute('aria-label')
const takes = () => screen.getByTestId('takes').textContent

/** Where things are on the page, which with nothing drawn is as big as an ordinary phone, two points to a pixel. */
const plan = planPlate(187, 250, 5, box.pieces.map(({ item }, id) => ({ id, block: item === 'fender-plugs' ? [2, 2, 2] : item === 'crane-switch' ? [3, 2, 1] : [3, 1, 1] })))
const inPoints = ({ x, y }: { x: number, y: number }) => ({ clientX: x * 2, clientY: y * 2 })
function besideAt(id: number) {
  const { x, y, width, height } = plan.places.get(id)!
  return { x: x + width / 2, y: y + height / 2 }
}
/** The middle of a square, counted from the back left corner. */
const squareAt = (x: number, y: number) => onBed(plan, { x: x + 0.5, y: y + 0.5 })
function finger(type: 'pointerdown' | 'pointermove' | 'pointerup', at: { x: number, y: number }) {
  return fireEvent(screen.getByRole('group', { name: /^The plate/ }), new FingerEvent(type, { bubbles: true, cancelable: true, ...inPoints(at) }))
}
function drag(from: { x: number, y: number }, to: { x: number, y: number }, letsGo = true) {
  finger('pointerdown', from)
  finger('pointermove', { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 })
  finger('pointermove', to)
  if (letsGo)
    finger('pointerup', to)
}

beforeEach(() => {
  vi.stubGlobal('PointerEvent', FingerEvent)
  standInCanvas()
})
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('laying out a plate', () => {
  it('puts a thing where you drag it, and says where that is and how long it takes', () => {
    // 1. Set up: a box of three, with all of it beside the plate
    open()
    const before = [labelOf('Crane switch'), takes()]

    // 2. Do one thing: drag the crane switch into the middle of the plate
    drag(besideAt(1), squareAt(2, 3))

    // 3. Check: it was beside it and is on it now, flat, and a flat plate is three hours
    expect(before).toEqual(['Crane switch. Lying down, 3 across, 2 deep and 1 high. Beside the plate.', 'Empty'])
    expect(labelOf('Crane switch')).toMatch(/^Crane switch\. Lying down, 3 across, 2 deep and 1 high\. On the plate, /)
    expect(takes()).toBe('3 hours')
  })

  it('takes a thing off again when you drag it away from the plate', () => {
    // 1. Set up: the crane switch is on the plate
    open()
    drag(besideAt(1), squareAt(2, 3))
    const was = labelOf('Crane switch')

    // 2. Do one thing: drag it back down beside the plate
    drag(squareAt(2, 2), besideAt(1))

    // 3. Check: it was on, and is beside the plate again
    expect(was).toMatch(/On the plate/)
    expect(labelOf('Crane switch')).toMatch(/Beside the plate\.$/)
  })

  it('leaves everything as it was when the finger is taken away by the phone', () => {
    // 1. Set up: the crane switch is in the air, over the plate
    open()
    drag(besideAt(1), squareAt(2, 3), false)

    // 2. Do one thing: a call comes in
    fireEvent(screen.getByRole('group', { name: /^The plate/ }), new FingerEvent('pointercancel', { bubbles: true }))

    // 3. Check: it is still beside the plate
    expect(labelOf('Crane switch')).toMatch(/Beside the plate\.$/)
  })

  it('turns a thing over with a tap, and the time goes up with it', () => {
    // 1. Set up: the cable clips are lying down on the plate
    open()
    drag(besideAt(2), squareAt(2, 2))
    const before = takes()

    // 2. Do one thing: tap them until they stand up. The first tap only turns them round, still lying down
    for (let tap = 0; tap < 2; tap++) {
      finger('pointerdown', squareAt(2, 2))
      finger('pointerup', squareAt(2, 2))
    }

    // 3. Check: three hours lying down, and nine standing three squares high
    expect(before).toBe('3 hours')
    expect(labelOf('Cable clips')).toMatch(/^Cable clips\. Standing up, 1 across, 1 deep and 3 high\. On the plate, /)
    expect(takes()).toBe('9 hours')
  })

  it('says so when you tap a cube, which looks no different for being turned, and forgets it at the next thing you do', () => {
    // 1. Set up: a box with a cube in it
    open()
    const says = () => within(screen.getByRole('dialog')).getByRole('status').textContent

    // 2. Do one thing: tap the cube, and then something else
    fireEvent.click(block('Fender plugs'))
    const atTheCube = says()
    fireEvent.click(block('Cable clips'))

    // 3. Check: nobody is left tapping at something that seems not to work
    expect(atTheCube).toBe('That one’s the same every way up.')
    expect(says()).not.toBe(atTheCube)
  })

  it('can be done with the keys: the arrows move a thing, A turns it and B puts it back', () => {
    // 1. Set up: a box of three, and the focus on the crane switch
    const { shown } = open()
    const on = block('Crane switch')
    on.focus()

    // 2. Do one thing: put it on with an arrow, move it, turn it, and put it back
    const said = ['ArrowUp', 'ArrowRight', 'z', 'x'].map((key) => {
      fireEvent.keyDown(on, { key })
      return labelOf('Crane switch')!.replace('Crane switch. ', '')
    })

    // 3. Check: each of them did that, and B on a block did not close the page
    expect(said[0]).toMatch(/^Lying down, 3 across.*On the plate/)
    expect(said[1]).toMatch(/^Lying down, 3 across.*On the plate/)
    expect(said[1]).not.toBe(said[0])
    expect(said[2]).not.toMatch(/^Lying down, 3 across/)
    expect(said[3]).toMatch(/Beside the plate\.$/)
    expect(shown().page?.kind).toBe('plate')
  })
})

describe('what happens to a plate that is laid out', () => {
  it('is filled for you with one press, and goes on the printer with another', () => {
    // 1. Set up: a box of three
    const { shown } = open()

    // 2. Do one thing: have it filled, and print it
    press('Fill it for me')
    press(/^Print/)

    // 3. Check: something is printing, all of the box is on a plate, and the page has gone
    const { printers, plates } = shown().save
    expect(printers[0]!.job!.plate!.length + plates.flatMap(({ things }) => things).length).toBe(3)
    expect(shown().page).toBeNull()
  })

  it('costs nothing to leave: what you had moved is not kept, and nothing is printed', () => {
    // 1. Set up: a box of three, and one of them on the plate
    const { shown } = open()
    const before = shown().save
    drag(besideAt(1), squareAt(2, 3))

    // 2. Do one thing: go away
    press('Not now')

    // 3. Check: the very same game as before
    expect(shown().save).toBe(before)
  })

  it('waits in the queue when it was laid out away from a free printer', () => {
    // 1. Set up: the same box, laid out while the printer is busy
    const { shown } = openPage({ kind: 'plate', box: 'box-1' }, { save: GAME })
    press('Fill it for me')

    // 2. Do one thing: leave it ready
    press(/^Leave it ready/)

    // 3. Check: nothing has started, and the plates are waiting
    expect(shown().save.printers[0]!.job).toBeNull()
    expect(shown().save.plates.flatMap(({ things }) => things)).toHaveLength(3)
  })

  it('has room for a repair in it as well, and says who that is for', () => {
    // 1. Set up: the same box, and Pat’s radio knob measured and not printed
    const { shown } = open({ ...GAME, asked: ['radio-knob'], measured: ['radio-knob'] })
    press('Add something else')
    const page = within(screen.getByRole('dialog', { name: 'Room for one more' }))

    // 2. Do one thing: choose it, and print the plate
    fireEvent.click(page.getByRole('button', { name: /^Radio knob/ }))
    press(/^Print it|^Print the first/)

    // 3. Check: the repair is printing in what the box is in, and it is for nobody’s box
    const print = shown().save.printers[0]!.job!.plate!.map(one => one.print).find(({ part }) => part === 'radio-knob')
    expect(print).toMatchObject({ plastic: 'PETG' })
    expect(print!.for).toBeUndefined()
  })
})
