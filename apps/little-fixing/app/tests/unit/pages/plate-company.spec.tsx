import type { Plate, Save } from '@ld/little-fixing-core'
import { cleanup, fireEvent, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { boxOf } from '../box'
import { standInCanvas } from '../canvas'
import { FingerEvent } from '../finger'
import { openPage } from '../page'

/** A plate and what came to the game after it: the finishes, your own filament from the beach, side quests and the rest of the bench. */

const FULL = { PLA: 30, PETG: 30, TPU: 30, ASA: 30, Nylon: 30 }
const SELLS: Save['fitted'] = Object.fromEntries(['gate-handle', 'printer-feet', 'shelf-pegs', 'shower-bracket', 'radio-knob', 'letterbox-flap', 'stall-pegs'].map(part => [part, { day: 1, plastic: 'ASA', pieces: 1 }]))
const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))
const printing = (save: Save) => save.printers[0]!.job?.plate?.map(({ print }) => print) ?? []

beforeEach(() => {
  vi.stubGlobal('PointerEvent', FingerEvent)
  standInCanvas()
})
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('a plate of things to sell, in a finish', () => {
  /** The page for one set of dragon eggs to sell, with five prints of Beach on the rack, the first two of them lumpy, and three of silk. */
  const openAt = (finish: RegExp) => {
    const page = openPage({ kind: 'printer', printer: 'printer-1' }, { save: { day: 9, spools: FULL, fitted: SELLS, skills: { plate: 3 }, finishes: { silk: 3, wood: 0, glow: 0, beach: 5 }, beach: { day: 8, taken: [], bits: 0, lumpy: 2 } } })
    press('Something else')
    press(/^Dragon eggs/)
    fireEvent.click(screen.getByRole('radio', { name: finish }))
    return page
  }

  it('is all of it in that finish, with the lumps used up first', () => {
    // 1. Set up: the eggs, in Beach, on a plate
    const { shown } = openAt(/beach/i)
    press(/^Fill a plate/)
    const says = screen.getByText(/prints left$/).textContent

    // 2. Do one thing: fill the gaps, and print it
    press('Fill the gaps')
    press(/^Print it/)

    // 3. Check: it said what was on the spool, all of it is Beach and to sell, two of them are lumpy, and no plain PLA has gone
    const { save } = shown()
    const prints = printing(save)
    expect(says).toBe('Lumpy beach: 5 prints left')
    expect(prints.length).toBeGreaterThan(2)
    expect(prints.every(({ finish, for: whoFor }) => finish === 'beach' && whoFor === 'stall')).toBe(true)
    expect(prints.filter(({ isLumpy }) => isLumpy)).toHaveLength(2)
    expect([save.spools.PLA, save.finishes.beach]).toEqual([30, 5 - prints.length])
  })

  it('never has more on it than there is of the finish, however much room is left', () => {
    // 1. Set up: the eggs in silk, with three prints of it, and somebody with room on the plate for more
    const { shown } = openAt(/silk/i)
    press(/^Fill a plate/)

    // 2. Do one thing: fill the gaps, and print it
    press('Fill the gaps')
    press(/^Print it/)

    // 3. Check: three things and no silk left
    expect(printing(shown().save)).toHaveLength(3)
    expect(shown().save.finishes.silk).toBe(0)
  })

  it('says which finish it is in while it waits, and what there is not enough of', () => {
    // 1. Set up: two sets of eggs on a plate in silk, with silk for both, and with silk for one
    const eggs = [0, 2].map(y => ({ item: 'dragon-eggs', for: 'stall', x: 0, y, block: [3, 2, 2] as [number, number, number] }))
    const plate: Plate = { id: 'plate-1', kind: 'small', plastic: 'PLA', finish: 'silk', things: eggs }
    const openWith = (silk: number) => openPage({ kind: 'printer', printer: 'printer-1', item: 'plate-1' }, { save: { day: 9, spools: FULL, fitted: SELLS, plates: [plate], finishes: { silk, wood: 0, glow: 0, beach: 0 } } })
    openWith(2)
    screen.getByText(/^All in silk\./)
    screen.getByRole('button', { name: /^Print this plate/ })
    cleanup()

    // 2. Do one thing: open it with only the one print left
    openWith(1)

    // 3. Check: it cannot start, it says why, and it says nothing of PLA, which there is plenty of
    expect(screen.queryByRole('button', { name: /^Print this plate/ })).toBeNull()
    expect(screen.getByRole('dialog').textContent).toMatch(/silk/)
    expect(screen.getByRole('dialog').textContent).not.toMatch(/PLA/)
  })
})

describe('a repair on a plate, with something to see to at the bench', () => {
  /** A box, with Tomasz’s whistle on the plate beside it. The whistle has a shape to draw first. */
  const openWithWhistle = (seen: string[] = []) => {
    const page = openPage({ kind: 'plate', printer: 'printer-1', box: 'box-1' }, { save: { day: 40, spools: FULL, boxes: [boxOf('box-1', ['cable-clips'], { plastic: 'PETG' })], nextBox: 9, asked: ['guards-whistle'], measured: ['guards-whistle'], skills: { plate: 2 }, seen } })
    press('Fill it for me')
    press('Add something else')
    fireEvent.click(within(screen.getByRole('dialog', { name: 'Room for one more' })).getByRole('button', { name: /^Guard’s whistle/ }))
    return page
  }

  it('can go on just as it is, and everything prints', () => {
    // 1. Set up: the whistle and the box on one plate, and what the page says about it
    const { shown } = openWithWhistle()
    screen.getByText('There’s a shape to draw before it starts.')
    screen.getByRole('button', { name: /^To the bench/ })

    // 2. Do one thing: say to print it as it is, and do that
    press('Print it as it is')
    press(/^Print it/)

    // 3. Check: both are printing, and nothing was settled about the whistle
    expect(printing(shown().save).map(({ part, isNeat, mistake }) => [part, isNeat, mistake])).toEqual([['guards-whistle', undefined, undefined], ['cable-clips', undefined, undefined]])
  })

  it('goes to the bench for the shape, and back to the plate as you left it', () => {
    // 1. Set up: the same, for somebody who has been shown the squared paper before
    const { shown } = openWithWhistle(['taught-shape'])

    // 2. Do one thing: go to the bench, and leave it for now
    press(/^To the bench/)
    const page = shown().page
    fireEvent.click(screen.getByRole('button', { name: 'Not now' }))

    // 3. Check: it was the page for that shape, and the plate still has both of them on it
    expect(page).toMatchObject({ kind: 'bench', part: 'guards-whistle', skill: 'shape', at: { isShared: true } })
    expect(screen.getAllByRole('button', { name: /On the plate/ })).toHaveLength(2)
    expect(shown().save.printers[0]!.job).toBeNull()
  })

  it('says so for a plate that was laid out before, and can be left there as well', () => {
    // 1. Set up: the whistle on a plate that is waiting its turn
    const plate: Plate = { id: 'plate-1', kind: 'small', plastic: 'PETG', things: [{ item: 'guards-whistle', x: 0, y: 0, block: [3, 1, 1] }] }
    const { shown } = openPage({ kind: 'printer', printer: 'printer-1', item: 'plate-1' }, { save: { day: 40, spools: FULL, asked: ['guards-whistle'], measured: ['guards-whistle'], plates: [plate] } })
    screen.getByText('There’s a shape to draw before it starts.')

    // 2. Do one thing: say to print it as it is, and do that
    press('Just print it as it is')
    press(/^Print this plate/)

    // 3. Check: it is printing
    expect(printing(shown().save).map(({ part }) => part)).toEqual(['guards-whistle'])
  })
})

describe('a thing for a side quest', () => {
  it('can go on the plate of a box, and says whose it is', () => {
    // 1. Set up: Dev’s knight, measured, with its first layer seen to, and a box in the same plastic
    const quests: Save['quests'] = { 'missing-knight': { step: 3, day: 5, answer: 'copy' } }
    const { shown } = openPage({ kind: 'plate', printer: 'printer-1', box: 'box-1' }, { save: { day: 6, spools: FULL, boxes: [boxOf('box-1', ['shelf-pegs'], { plastic: 'PLA' })], nextBox: 9, quests, asked: ['chess-knight'], measured: ['chess-knight'], settled: { 'chess-knight': { layer: 'neat' } }, skills: { plate: 2 } } })
    press('Fill it for me')
    press('Add something else')
    const knight = within(screen.getByRole('dialog', { name: 'Room for one more' })).getByRole('button', { name: /^Knight/ })
    const words = knight.textContent

    // 2. Do one thing: add it, and print them
    fireEvent.click(knight)
    press(/^Print it/)

    // 3. Check: it was Dev’s, and both are printing, the knight with its neat first layer
    expect(words).toMatch(/For Dev\. It’ll be PLA, like the rest\./)
    expect(printing(shown().save)).toEqual([{ part: 'chess-knight', plastic: 'PLA', skills: ['layer'], isNeat: true }, { part: 'shelf-pegs', plastic: 'PLA', for: 'box-1' }])
  })
})
