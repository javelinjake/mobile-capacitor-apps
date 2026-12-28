import type { OnPlate, Plate, Printer, Save } from '@ld/little-fixing-core'
import type { AppPage } from '@/game/pages'
import { boxPays } from '@ld/little-fixing-core'
import { act, cleanup, fireEvent, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { boxOf } from '../box'
import { openPage } from '../page'

afterEach(cleanup)

const PRINTER: AppPage = { kind: 'printer', printer: 'printer-1' }
const HOME: Printer = { id: 'printer-1', kind: 'small', job: null }
const FULL = { PLA: 4, PETG: 4, TPU: 4, ASA: 4, Nylon: 4 }

const done = (...parts: string[]): Save['fitted'] => Object.fromEntries(parts.map(part => [part, { day: 1, plastic: 'ASA', pieces: 1 }]))
const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))

describe('a box on the printer page', () => {
  /** Four things that go on two plates the lazy way, and £42 in all. */
  const four = boxOf('box-1', ['gate-handle', 'digger-wheel', 'gate-handle', 'digger-wheel'], { note: 5 })
  const game: Partial<Save> = { minute: 9 * 60, spools: FULL, fitted: done('gate-handle', 'digger-wheel'), boxes: [four] }

  it('says who wants it, what is in it, and what it pays', () => {
    // 1. Set up: a box of two handles and two wheels, for a school
    openPage(PRINTER, { save: game })

    // 2. Do one thing: read the page
    const page = within(screen.getByRole('dialog', { name: 'A box of 4' }))

    // 3. Check: the two of each as one line, the note, and the money
    expect(within(page.getByRole('list', { name: 'What is in it' })).getAllByRole('listitem').map(({ textContent }) => textContent)).toEqual(['Gate handle ×2', 'Digger wheel ×2'])
    page.getByText(/^“Thirty children would like to know how you did it\.”/)
    page.getByText(`£${boxPays(four)} once it’s posted. All in ASA, and you’ve 4 prints left.`)
  })

  it('says how much of it is still to do once some of it is done', () => {
    // 1. Set up: the same box, with both handles printed already
    const half = { ...four, pieces: four.pieces.map(piece => ({ ...piece, isDone: piece.item === 'gate-handle' })) }
    openPage(PRINTER, { save: { ...game, boxes: [half] } })

    // 2. Do one thing: read the page
    const page = within(screen.getByRole('dialog', { name: 'A box of 4' }))

    // 3. Check: it is still the same box, with only the wheels left in the list
    page.getByText('2 of the 4 still to lay out.')
    expect(within(page.getByRole('list', { name: 'What is in it' })).getAllByRole('listitem').map(({ textContent }) => textContent)).toEqual(['Digger wheel ×2'])
  })

  it('goes from there to the plate, and from the plate to the printer, with no plastic to choose', () => {
    // 1. Set up: the same box, and nothing on the printer
    const { shown, session } = openPage(PRINTER, { save: game })
    const choices = screen.queryAllByRole('radio')

    // 2. Do one thing: lay it out, have it filled for you, print it, and hear what there is to say about it
    press('Lay it out')
    press('Fill it for me')
    press(/^Print/)
    while (shown().line)
      act(() => void session.pressA())

    // 3. Check: a plateful of it is printing, all of the box is laid out, the plastic for what has started is gone, and both pages are
    const { printers, plates, spools } = shown().save
    const started = printers[0]!.job!.plate!
    expect(choices).toEqual([])
    expect(shown().page).toBeNull()
    expect(started.every(({ print }) => print.for === 'box-1' && print.plastic === 'ASA')).toBe(true)
    expect(started.length + plates.flatMap(({ things }) => things).length).toBe(4)
    expect(spools.ASA).toBe(4 - started.length)
  })

  it('has the next plate on it once that has been laid out, and starts it', () => {
    // 1. Set up: a printer with nothing on it, and a plate of two waiting
    const things: OnPlate[] = [{ item: 'gate-handle', for: 'box-1', x: 0, y: 0, block: [3, 1, 1] }, { item: 'digger-wheel', for: 'box-1', x: 0, y: 1, block: [2, 2, 1] }]
    const { shown } = openPage(PRINTER, { save: { ...game, boxes: [{ ...four, pieces: four.pieces.slice(0, 2) }], plates: [{ id: 'plate-1', kind: 'small', plastic: 'ASA', things }] } })
    screen.getByRole('heading', { name: 'A plate of 2' })

    // 2. Do one thing: print it
    press(/^Print this plate.*Ready at 12:00pm$/)

    // 3. Check: off the queue and on the printer, for three hours
    expect(shown().save.plates).toEqual([])
    expect(shown().save.printers[0]!.job).toMatchObject({ left: 180, takes: 180 })
  })

  it('says what is short, and who has it, when that spool is empty', () => {
    // 1. Set up: the same box, and no ASA
    openPage(PRINTER, { save: { ...game, spools: { ...FULL, ASA: 0 } } })

    // 2. Do one thing: lay it out anyway, for when there is some
    screen.getByText('There isn’t enough ASA left. Pat sells it.')
    press('Lay it out anyway')
    press('Fill it for me')

    // 3. Check: the reason named the plastic and the shop, and the plate can only be left ready
    screen.getByText('There’s no ASA left.')
    screen.getByRole('button', { name: /^Leave it ready/ })
    expect(screen.queryByRole('button', { name: /^Print/ })).toBeNull()
  })

  it('can only have a plate for a large printer once you are at one', () => {
    // 1. Set up: something six long, laid out for the large one
    const plate: Plate = { id: 'plate-1', kind: 'large', plastic: 'ASA', things: [{ item: 'gate-handle', for: 'box-1', x: 5, y: 7, block: [3, 1, 1] }] }
    const save: Partial<Save> = { ...game, boxes: [{ ...four, isLarge: true, pieces: four.pieces.slice(0, 1) }], plates: [plate], printers: [HOME, { id: 'printer-9', kind: 'large', job: null }] }
    openPage(PRINTER, { save })
    screen.getByText('That was laid out for a large printer. It won’t go on this one.')
    cleanup()

    // 2. Do one thing: go to the large one
    openPage({ kind: 'printer', printer: 'printer-9' }, { save })

    // 3. Check: it can start there
    screen.getByRole('button', { name: /^Print this plate/ })
  })

  it('can take apart a plate that is waiting, and it is all there to lay out again', () => {
    // 1. Set up: all of the box on a plate that has not started
    const things: OnPlate[] = [{ item: 'gate-handle', for: 'box-1', x: 0, y: 0, block: [4, 1, 1] }, { item: 'digger-wheel', for: 'box-1', x: 0, y: 1, block: [2, 2, 1] }]
    const { shown } = openPage(PRINTER, { save: { ...game, boxes: [{ ...four, pieces: four.pieces.slice(0, 2) }], plates: [{ id: 'plate-1', kind: 'small', plastic: 'ASA', things }] } })

    // 2. Do one thing: take it apart
    press('Take it apart')

    // 3. Check: nothing is waiting, no plastic is gone, and the page is about the box again
    expect(shown().save.plates).toEqual([])
    expect(shown().save.spools.ASA).toBe(4)
    screen.getByRole('dialog', { name: 'A box of 2' })
    screen.getByRole('button', { name: 'Lay it out' })
  })

  it('can be laid out the usual way in one press by somebody who has packed eight of them neatly', () => {
    // 1. Set up: a whole box, and eight neat plates behind you
    const things = boxOf('box-1', ['crane-switch', 'cable-clips', 'fender-plugs', 'crane-switch', 'cable-clips'], { plastic: 'PETG' })
    const { shown } = openPage(PRINTER, { save: { ...game, boxes: [things], skills: { plate: 8 }, spools: { ...FULL, PETG: 9 } } })
    screen.getByRole('button', { name: 'Lay it out myself' })

    // 2. Do one thing: press the main button
    press(/^The usual way/)

    // 3. Check: it is on the printer, and down as packed neatly
    expect(shown().save.printers[0]!.job!.plate).toBeDefined()
    expect(shown().save.boxes[0]!.isNeat).toBe(true)
  })

  it('goes on a large plate the usual way when you are at a large printer', () => {
    // 1. Set up: five cubes, which are one more than a small plate holds, and a large printer
    const cubes = boxOf('box-1', Array.from({ length: 5 }, () => 'printer-feet'), { plastic: 'TPU' })
    const { shown } = openPage({ kind: 'printer', printer: 'printer-9' }, { save: { ...game, boxes: [cubes], skills: { plate: 8 }, spools: { ...FULL, TPU: 9 }, printers: [HOME, { id: 'printer-9', kind: 'large', job: null }] } })

    // 2. Do one thing: press the main button
    press(/^The usual way/)

    // 3. Check: all five are on the large one together, and nothing is left for later
    expect(shown().save.printers[1]!.job!.plate).toHaveLength(5)
    expect(shown().save.plates).toEqual([])
  })

  it('goes to the bench first with a plate that has a first layer to lay, and nothing starts until then', () => {
    // 1. Set up: Pat’s letterbox flap on a plate that is waiting
    const flap: Plate = { id: 'plate-1', kind: 'small', plastic: 'PETG', things: [{ item: 'letterbox-flap', x: 0, y: 0, block: [3, 2, 1] }] }
    const { shown } = openPage({ ...PRINTER, item: 'plate-1' }, { save: { ...game, day: 2, asked: ['letterbox-flap'], measured: ['letterbox-flap'], seen: ['taught-layer'], plates: [flap] } })

    // 2. Do one thing: press the main button
    press(/^To the bench/)

    // 3. Check: the page for that first layer, and the plate still waiting
    expect(shown().page).toMatchObject({ kind: 'bench', part: 'letterbox-flap', skill: 'layer' })
    expect(shown().save.plates).toHaveLength(1)
    expect(shown().save.printers[0]!.job).toBeNull()
  })

  it('can lay out the next one while the printer is busy', () => {
    // 1. Set up: a handle half printed, and a box that nobody has started
    const { shown } = openPage(PRINTER, { save: { ...game, printers: [{ ...HOME, job: { part: 'gate-handle', plastic: 'ASA', left: 60, takes: 120 } }] } })

    // 2. Do one thing: lay the box out and leave it ready
    press(/^A box of 4, in ASA/)
    press('Fill it for me')
    press(/^Leave it ready/)

    // 3. Check: the printer carried on with what it had, and the box is waiting its turn
    expect(shown().save.printers[0]!.job).toMatchObject({ part: 'gate-handle' })
    expect(shown().save.plates.flatMap(({ things }) => things)).toHaveLength(4)
  })

  it('says how many things are on the plate, and which, while it is busy', () => {
    // 1. Set up: twenty to ten, and a plate of two eggs and an egg cup with an hour to go
    const on = ['dragon-eggs', 'dragon-eggs', 'egg-cups'].map((part, index) => ({ print: { part, plastic: 'PLA' as const, for: 'box-1' }, x: index, y: 0, block: [1, 1, 2] as [number, number, number] }))
    openPage(PRINTER, { save: { minute: 9 * 60 + 40, printers: [{ ...HOME, job: { ...on[0]!.print, left: 60, takes: 360, plate: on } }] } })

    // 2. Do one thing: read the page
    const page = within(screen.getByRole('dialog', { name: 'The printer' }))

    // 3. Check: three things, by name, and when
    page.getByText(/^3 things on one plate\. 1 hour to go\./)
    page.getByText('Dragon eggs ×2, Egg cups.')
    page.getByText('In PLA. Ready at 10:40am.')
  })

  it('says what it is when there is only one thing on the plate, and does not count it', () => {
    // 1. Set up: a plate with one egg cup on it, and an hour to go
    const print = { part: 'egg-cups', plastic: 'PLA' as const, for: 'box-1' }
    openPage(PRINTER, { save: { printers: [{ ...HOME, job: { ...print, left: 60, takes: 360, plate: [{ print, x: 0, y: 0, block: [1, 1, 2] }] } }] } })

    // 2. Do one thing: read the page
    const page = within(screen.getByRole('dialog', { name: 'The printer' }))

    // 3. Check: the egg cup by name, once
    expect(page.getAllByText(/egg cup/i)).toHaveLength(1)
    expect(page.queryByText(/things on one plate/)).toBeNull()
  })
})
