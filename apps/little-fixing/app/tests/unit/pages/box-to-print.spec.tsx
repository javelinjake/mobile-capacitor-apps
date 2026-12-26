import type { OnPlate, Plate, Printer, Save } from '@ld/little-fixing-core'
import type { AppPage } from '@/game/pages'
import { boxPays } from '@ld/little-fixing-core'
import { cleanup, fireEvent, screen, within } from '@testing-library/react'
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
    page.getByText(`£${boxPays(four)} once it’s posted. All in ASA.`)
    page.getByText('The printer makes a plateful at once. One plate, 3 hours.')
  })

  it('says how much of it is still to do once some of it is done', () => {
    // 1. Set up: the same box, with both handles printed already
    const half = { ...four, pieces: four.pieces.map(piece => ({ ...piece, isDone: piece.item === 'gate-handle' })) }
    openPage(PRINTER, { save: { ...game, boxes: [half] } })

    // 2. Do one thing: read the page
    const page = within(screen.getByRole('dialog', { name: 'A box of 4' }))

    // 3. Check: it is still the same box, with only the wheels left in the list
    page.getByText('2 of the 4 still to print.')
    expect(within(page.getByRole('list', { name: 'What is in it' })).getAllByRole('listitem').map(({ textContent }) => textContent)).toEqual(['Digger wheel ×2'])
  })

  it('goes on the printer in one press, with nothing to choose', () => {
    // 1. Set up: the same box, and nothing on the printer
    const { shown } = openPage(PRINTER, { save: game })
    const choices = screen.queryAllByRole('radio')

    // 2. Do one thing: have it filled for you
    press(/^Fill it for me/)

    // 3. Check: a plateful of it is printing, all of the box is laid out, and the plastic for what has started is gone
    const { printers, plates, spools } = shown().save
    const started = printers[0]!.job!.plate!
    expect(choices).toEqual([])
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

    // 2. Do one thing: look for a way to print it
    const fill = screen.queryByRole('button', { name: /^Fill/ })

    // 3. Check: the reason names the plastic and the shop
    expect(fill).toBeNull()
    screen.getByText('There isn’t enough ASA left. Pat sells it.')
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
})
