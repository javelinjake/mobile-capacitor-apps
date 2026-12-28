import type { Save } from '@ld/little-fixing-core'
import { cleanup, fireEvent, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { boxOf } from '../box'
import { standInCanvas } from '../canvas'
import { FingerEvent } from '../finger'
import { openPage } from '../page'

const FULL = { PLA: 30, PETG: 30, TPU: 30, ASA: 30, Nylon: 30 }
const mended = (...parts: string[]): Save['fitted'] => Object.fromEntries(parts.map(part => [part, { day: 1, plastic: 'ASA', pieces: 1 }]))
const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))
const QUICKER = 'It’s quicker on its own. The plus adds something.'
const says = () => within(screen.getByRole('dialog')).getByRole('status').textContent
const takes = () => screen.getByTestId('takes').textContent
const printing = (save: Save) => save.printers[0]!.job!.plate!.map(({ print }) => print)

beforeEach(() => {
  vi.stubGlobal('PointerEvent', FingerEvent)
  standInCanvas()
})
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('a plate with room left on it', () => {
  it('can begin with a repair, once you have said what it is made in, and take another with it', () => {
    // 1. Set up: two repairs to print, for somebody who has laid out a plate before, and the plastic chosen for the first
    const { shown } = openPage({ kind: 'printer', printer: 'printer-1', item: 'radio-knob' }, { save: { spools: FULL, asked: ['radio-knob', 'crane-switch'], measured: ['radio-knob', 'crane-switch'], skills: { layer: 9, fit: 9, plate: 1 }, settled: { 'radio-knob': { fit: 'neat' }, 'crane-switch': { fit: 'neat', layer: 'neat' } } } })
    const beforeChoosing = screen.queryByRole('button', { name: /^Share a plate/ })
    fireEvent.click(screen.getByRole('radio', { name: /^PETG/ }))

    // 2. Do one thing: share a plate, add the other to it, and print them
    press(/^Share a plate/)
    press('Add something else')
    fireEvent.click(within(screen.getByRole('dialog', { name: 'Room for one more' })).getByRole('button', { name: /^Crane switch/ }))
    press(/^Print it/)

    // 3. Check: there was nothing to share before the plastic was chosen, and now both are printing in it, together
    expect(beforeChoosing).toBeNull()
    expect(printing(shown().save).map(({ part, plastic }) => `${part} ${plastic}`).toSorted()).toEqual(['crane-switch PETG', 'radio-knob PETG'])
  })

  it('says that one thing is quicker on its own, until there is something with it', () => {
    // 1. Set up: a repair on a plate of its own, with another waiting that could go with it
    openPage({ kind: 'plate', printer: 'printer-1', start: { plastic: 'PETG', thing: { item: 'radio-knob', block: [2, 2, 1] } } }, { save: { spools: FULL, asked: ['radio-knob', 'crane-switch'], measured: ['radio-knob', 'crane-switch'], skills: { layer: 9, fit: 9, plate: 1 }, settled: { 'radio-knob': { fit: 'neat' }, 'crane-switch': { fit: 'neat', layer: 'neat' } } } })
    const alone = says()

    // 2. Do one thing: add the other one
    press('Add something else')
    press(/^Crane switch/)

    // 3. Check: it said so while there was one, and does not now that there are two
    expect(alone).toBe(QUICKER)
    expect(says()).not.toBe(QUICKER)
  })

  it('is not offered to a repair whose only company is a box, which has a plate of its own to join', () => {
    // 1. Set up: one repair to print, no stall, and a box in the same plastic
    openPage({ kind: 'printer', printer: 'printer-1', item: 'radio-knob' }, { save: { spools: FULL, boxes: [boxOf('box-1', ['cable-clips'], { plastic: 'PETG' })], nextBox: 9, asked: ['radio-knob'], measured: ['radio-knob'], skills: { layer: 9, fit: 9, plate: 1 }, settled: { 'radio-knob': { fit: 'neat' } } } })

    // 2. Do one thing: say what it is made in
    fireEvent.click(screen.getByRole('radio', { name: /^PETG/ }))

    // 3. Check: nothing offers a plate that nothing else could go on, and it can be printed
    expect(screen.queryByRole('button', { name: /^Share a plate/ })).toBeNull()
    screen.getByRole('button', { name: /^Print it/ })
  })

  it('goes by way of the bench for a first layer, and starts when that is down', () => {
    // 1. Set up: a letterbox flap on the plate of a box. It is flat and wide, and wants a good first layer
    const box = boxOf('box-1', ['cable-clips'], { plastic: 'PETG' })
    const { shown } = openPage({ kind: 'plate', printer: 'printer-1', box: 'box-1' }, { save: { day: 2, spools: FULL, boxes: [box], nextBox: 9, asked: ['letterbox-flap'], measured: ['letterbox-flap'], settled: { 'letterbox-flap': { fit: 'neat' } }, skills: { layer: 1, fit: 9 } } })
    press('Fill it for me')
    press('Add something else')
    fireEvent.click(within(screen.getByRole('dialog', { name: 'Room for one more' })).getByRole('button', { name: /^Letterbox flap/ }))

    // 2. Do one thing: go to the bench, and have it laid the quick way
    press(/^To the bench/)
    within(screen.getByRole('dialog', { name: 'The first layer' })).getByRole('button', { name: 'Hold to lower' })
    press('Just print it')
    screen.getByRole('dialog', { name: 'One thing' })
    press(/^Print it/)

    // 3. Check: it went back to the plate as it was, with both on it, and both of them are printing
    expect(printing(shown().save).map(({ part }) => part).toSorted()).toEqual(['cable-clips', 'letterbox-flap'])
  })

  it('is filled up for the stall with one press, and takes no longer for it', () => {
    // 1. Set up: a stall, four things that sell there, and a box of one flat thing
    const box = boxOf('box-1', ['cable-clips'], { plastic: 'PETG' })
    const { shown } = openPage({ kind: 'plate', printer: 'printer-1', box: 'box-1' }, { save: { day: 9, spools: FULL, boxes: [box], nextBox: 9, fitted: mended('gate-handle', 'printer-feet', 'shelf-pegs', 'shower-bracket', 'radio-knob', 'letterbox-flap', 'stall-pegs') } })
    press('Fill it for me')
    const before = takes()

    // 2. Do one thing: fill the gaps, and print it
    press('Fill the gaps')
    const after = takes()
    press(/^Print it/)

    // 3. Check: the same time, with the box's one thing and a good few for the stall
    const prints = printing(shown().save)
    expect([before, after]).toEqual(['3 hours', '3 hours'])
    expect(prints.filter(({ for: whoFor }) => whoFor === 'box-1')).toHaveLength(1)
    expect(prints.filter(({ for: whoFor }) => whoFor === 'stall').length).toBeGreaterThanOrEqual(2)
  })
})

describe('a box that could be laid out better', () => {
  /** One cube with four flat things, more than there is room for lying down. “Fill it for me” puts the last on a plate of its own. */
  const box = boxOf('box-1', ['fender-plugs', 'crane-switch', 'crane-switch', 'crane-switch', 'crane-switch'], { plastic: 'PETG' })
  const openWithStall = () => openPage({ kind: 'plate', printer: 'printer-1', box: 'box-1' }, { save: { day: 9, spools: FULL, boxes: [box], nextBox: 9, skills: { plate: 2 }, fitted: mended('gate-handle', 'printer-feet', 'shelf-pegs', 'shower-bracket', 'radio-knob', 'letterbox-flap', 'stall-pegs') } })

  it('has a way to start again when the page says it can be done quicker, for somebody with a stall as well', () => {
    // 1. Set up: a stall, and a box filled for you that takes longer than it need
    openWithStall()
    press('Fill it for me')
    const said = says()

    // 2. Do one thing: start again
    press('Start again')

    // 3. Check: it had said so, and now all five are beside the plate and the page is as it opened
    expect(said).toBe('All on, in 9h. It can be done in 6h.')
    expect(screen.getAllByRole('button', { name: /Beside the plate/ })).toHaveLength(5)
    screen.getByRole('button', { name: 'Fill it for me' })
  })

  it('never says it can be done quicker when a repair you put on with it is what takes the time', () => {
    // 1. Set up: a flat box all on one plate, and a coin scoop to print, which is two squares thick however it lies
    const flat = boxOf('box-1', ['cable-clips', 'cable-clips'], { plastic: 'PETG' })
    openPage({ kind: 'plate', printer: 'printer-1', box: 'box-1' }, { save: { spools: FULL, boxes: [flat], nextBox: 9, asked: ['coin-scoop'], measured: ['coin-scoop'], skills: { plate: 2 } } })
    press('Fill it for me')
    const before = takes()

    // 2. Do one thing: add the scoop
    press('Add something else')
    fireEvent.click(within(screen.getByRole('dialog', { name: 'Room for one more' })).getByRole('button', { name: /^Coin scoop/ }))

    // 3. Check: it takes three hours more, the clock says so, and nobody could do anything about it
    expect([before, takes()]).toEqual(['3 hours', '6 hours'])
    expect(says()).toBe('Nobody could lay them any quicker.')
  })

  it('can still have its gaps filled in one press, from the plus', () => {
    // 1. Set up: the same, filled for you
    openWithStall()
    press('Fill it for me')
    const before = screen.getAllByRole('button', { name: /On the plate/ }).length

    // 2. Do one thing: press the plus, and have the gaps filled
    press('Add something else')
    fireEvent.click(within(screen.getByRole('dialog', { name: 'Room for one more' })).getByRole('button', { name: 'Fill the gaps' }))

    // 3. Check: back at the plate, with more on it than there was
    expect(screen.getAllByRole('button', { name: /On the plate/ }).length).toBeGreaterThan(before)
  })
})

describe('a plate of nothing but things to sell', () => {
  const SELLS = mended('gate-handle', 'printer-feet', 'shelf-pegs', 'shower-bracket', 'radio-knob', 'letterbox-flap', 'stall-pegs')
  const openAt = (more: Partial<Save>) => {
    const page = openPage({ kind: 'printer', printer: 'printer-1' }, { save: { day: 9, spools: FULL, fitted: SELLS, skills: { plate: 3 }, ...more } })
    press('Something else')
    press(/^Letterbox flap/)
    return page
  }

  it('begins with whatever you chose, and the rest of it is one press', () => {
    // 1. Set up: a stall, no box to do, and the page for one letterbox flap to sell
    const { shown } = openAt({})

    // 2. Do one thing: fill a plate, and print it
    press(/^Fill a plate/)
    const alone = screen.getAllByRole('button', { name: /On the plate/ }).length
    press('Fill the gaps')
    press(/^Print it/)

    // 3. Check: it was there already, and there are several things printing now, every one of them to sell
    const prints = printing(shown().save)
    expect(alone).toBe(1)
    expect(prints.length).toBeGreaterThanOrEqual(3)
    expect(prints.map(({ part }) => part)).toContain('letterbox-flap')
    expect(prints.every(({ for: whoFor }) => whoFor === 'stall')).toBe(true)
  })
})

describe('something for the stall that will not go the other way round', () => {
  it('comes off the plate, says so, and leaves the page as it was', () => {
    // 1. Set up: a box of cable clips on a plate, and every gap filled for the stall
    const SELLS = mended('gate-handle', 'printer-feet', 'shelf-pegs', 'shower-bracket', 'radio-knob', 'letterbox-flap', 'stall-pegs')
    openPage({ kind: 'plate', printer: 'printer-1', box: 'box-1' }, { save: { day: 9, spools: FULL, fitted: SELLS, boxes: [boxOf('box-1', ['cable-clips'], { plastic: 'PETG' })], nextBox: 9, skills: { plate: 3 } } })
    press('Fill it for me')
    press('Fill the gaps')
    const onIt = () => screen.getAllByRole('button', { name: /On the plate/ })
    const names = onIt().map(button => button.getAttribute('aria-label')!.split('.')[0]!)

    // 2. Do one thing: turn each thing there is for the stall, one after another, until one has no room
    for (const name of names.filter(each => !each.startsWith('Cable clips 1'))) {
      if (onIt().length === names.length)
        fireEvent.click(screen.getByRole('button', { name: new RegExp(`^${name}\\.`) }))
    }

    // 3. Check: it has gone, the page says why, and the rest is still there to print
    expect(onIt()).toHaveLength(names.length - 1)
    expect(says()).toBe('No room that way round. It’s off the plate.')
    screen.getByRole('button', { name: /^Print it/ })
  })
})

describe('a box that wants more than one plate', () => {
  /** Five cubes. Four of them fit on a plate five across, lying however you like. */
  const box = boxOf('box-1', Array.from({ length: 5 }, () => 'printer-feet'))

  it('has a button for each, with how long it takes, and one more for as long as there is something for it', () => {
    // 1. Set up: the box, with all of it laid out for you
    openPage({ kind: 'plate', printer: 'printer-1', box: 'box-1' }, { save: { spools: FULL, boxes: [box], nextBox: 9 } })
    press('Fill it for me')

    // 2. Do one thing: look at the second plate
    const names = within(screen.getByRole('group', { name: 'Which plate' })).getAllByRole('button').map(button => button.getAttribute('aria-label'))
    const first = screen.getAllByRole('button', { name: /On the plate/ }).length
    press(/^Plate 2/)
    const second = screen.getAllByRole('button', { name: /On the plate/ }).length

    // 3. Check: two plates of the same height, four things on one and the last on the other, and nothing left to want a third
    expect(names).toEqual(['Plate 1, 6h', 'Plate 2, 6h'])
    expect([first, second]).toEqual([4, 1])
  })

  it('prints the first of them now, and the other waits its turn', () => {
    // 1. Set up: the box, all laid out
    const { shown } = openPage({ kind: 'plate', printer: 'printer-1', box: 'box-1' }, { save: { spools: FULL, boxes: [box], nextBox: 9 } })
    press('Fill it for me')

    // 2. Do one thing: print
    press(/^Print the first/)

    // 3. Check: four going, and one plate in the queue with the last on it
    expect(printing(shown().save)).toHaveLength(4)
    expect(shown().save.plates.map(({ things }) => things.length)).toEqual([1])
  })
})
