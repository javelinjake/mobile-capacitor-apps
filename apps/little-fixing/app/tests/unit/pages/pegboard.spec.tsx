import type { Save } from '@ld/little-fixing-core'
import type { Kept } from '@/game/kept'
import { village } from '@ld/little-fixing-core'
import { cleanup, fireEvent, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { standInCanvas } from '../canvas'
import { railcarSave } from '../down-the-line'
import { openPage } from '../page'

beforeEach(() => {
  standInCanvas()
  vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue('data:image/png;base64,')
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

const made = (day: number, plastic: 'PLA' | 'PETG' | 'ASA' = 'ASA') => ({ day, plastic, pieces: 1 })
const GATE_AND_TRAM = { 'gate-handle': made(1), 'tram-lever': made(3, 'PETG') } satisfies Save['fitted']
const BEDROOM = { room: 'bedroom', at: { x: 5, y: 5 }, facing: 'down' } as const
/** The first big thing there is that you can sell copies of. */
const BIG = village.parts.find(({ big, pieces }) => big && !pieces)!.id
const SHOP = { room: 'shop', at: { x: 5, y: 5 }, facing: 'down' } as const

const openPegboard = (save: Partial<Save>, here: Kept['here'] = BEDROOM) => openPage({ kind: 'pegboard' }, { save, here })
const hooks = () => within(screen.getByRole('list', { name: 'Hooks' })).getAllByRole('button')
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }))

describe('the pegboard', () => {
  it('has a hook for every part, and gives nothing away about the ones nobody has asked for', () => {
    // 1. Set up: one thing made, one asked for, and fifty-eight nobody has mentioned
    const save = { fitted: { 'gate-handle': made(1) }, asked: ['tram-lever'] }

    // 2. Do one thing: open the pegboard
    openPegboard(save)

    // 3. Check: sixty buttons, and only the two you know about have a name
    const names = hooks().map(hook => hook.getAttribute('aria-label')!)
    expect(names).toHaveLength(village.parts.length)
    expect(names.filter(name => !name.startsWith('Hook '))).toEqual(['Gate handle', 'Tram lever, not made yet'])
    screen.getByText('1 of 60')
  })

  it('opens on the last thing you made, with who it was for, which day and what it opened', () => {
    // 1. Set up: the gate handle on day 1 and the tram lever on day 3
    // 2. Do one thing: open the pegboard
    openPegboard({ day: 4, fitted: GATE_AND_TRAM })

    // 3. Check: it is the lever, what it is made in, and what it did for you
    screen.getByRole('dialog', { name: 'Tram lever' })
    screen.getByText('For Len, day 3. It let you into the harbour.')
    expect(screen.getByText('Made in').nextSibling!.textContent).toBe('PETG')
    expect(screen.getByText('Price').nextSibling!.textContent).toBe(`£${village.parts.find(({ id }) => id === 'tram-lever')!.sells}`)
  })

  it('says so when you choose a hook with nothing on it', () => {
    // 1. Set up: a board with two things on it
    openPegboard({ day: 4, fitted: GATE_AND_TRAM })

    // 2. Do one thing: choose an empty hook
    press('Hook 60, not made yet')

    // 3. Check: it is only a hook, with nothing to print
    screen.getByRole('dialog', { name: 'Hook 60' })
    screen.getByText('An empty hook. Somebody needs this one, and hasn’t said so yet.')
    expect(screen.queryByRole('button', { name: 'Print more to sell' })).toBeNull()
  })

  it('will show you the way to something that is wanted and not made', () => {
    // 1. Set up: two jobs, and the game is leading you to the first
    const { shown } = openPegboard({ asked: ['gate-handle', 'radio-knob'], measured: ['gate-handle', 'radio-knob'] })
    const before = shown().goal
    press('Radio knob, not made yet')
    screen.getByText('Len wants this. It’s measured, and ready to print.')

    // 2. Do one thing: ask to be shown
    press('Show me')

    // 3. Check: the page has gone, and the game leads to the knob now
    expect(shown().page).toBeNull()
    expect([before, shown().goal]).toEqual(['Print the handle', 'Print the knob'])
  })

  it('says when it will be ready, and leads nowhere, while it prints', () => {
    // 1. Set up: seven in the morning, and an hour of printing left on the knob Len asked for
    const job = { part: 'radio-knob', plastic: 'ASA', left: 60, takes: 60 } as const
    openPegboard({ minute: 7 * 60, asked: ['radio-knob'], measured: ['radio-knob'], printers: [{ id: 'printer-1', kind: 'small', job }] })

    // 2. Do one thing: choose its hook
    press('Radio knob, not made yet')

    // 3. Check: the time, and no button to follow footprints that are not there
    screen.getByText('Printing the knob, ready at 8:00am.')
    expect(screen.queryByRole('button', { name: 'Show me' })).toBeNull()
  })

  it('does not say who wrote the note until you have met her', () => {
    // 1. Set up: the note under the works door, before and after you have met Ida
    const words = ([[], ['meeting-ida']] as string[][]).map((seen) => {
      openPegboard({ asked: ['telescope-focus-knob'], seen })
      press('Telescope focus knob, not made yet')

      // 2. Do one thing: read what the hook says
      const [said] = screen.getAllByText(/ wants this\./).map(line => line.textContent)
      cleanup()
      return said
    })

    // 3. Check: only somebody, and then Ida
    expect(words).toEqual(['Somebody wants this. You haven’t measured it yet.', 'Ida wants this. You haven’t measured it yet.'])
  })

  it('takes you to the printer beside you, with the thing you chose on it', () => {
    // 1. Set up: up in your room with your printer free, an old order for a knob, and a newer one for the handle you are looking at
    const orders = [{ id: 'order-1', item: 'radio-knob', price: 10, note: 0 }, { id: 'order-2', item: 'gate-handle', price: 10, note: 0 }]
    const { shown } = openPegboard({ fitted: { 'radio-knob': made(1), 'gate-handle': made(2) }, orders })
    screen.getByRole('dialog', { name: 'Gate handle' })
    screen.getByText('1 on order.')

    // 2. Do one thing: print more to sell
    press('Print more to sell')

    // 3. Check: the printer’s own page is open on the handle, and nothing has been spent
    expect(shown().page).toMatchObject({ kind: 'printer', printer: 'printer-1' })
    screen.getByRole('dialog', { name: 'Gate handle' })
    screen.getByRole('button', { name: /^Print it/ })
    expect(shown().save.printers[0]!.job).toBeNull()
  })

  it('goes to the large printer for something big, and says so when that is busy', () => {
    // 1. Set up: a small printer and a large one, both free, and a big thing made and on order
    const orders = [{ id: 'order-1', item: BIG, price: 40, note: 0 }]
    const small = { id: 'printer-1', kind: 'small', job: null } as const
    const large = { id: 'printer-2', kind: 'large', job: null } as const
    const { shown } = openPegboard({ fitted: { [BIG]: made(1) }, orders, printers: [small, large] })
    press('Print more to sell')
    const wentTo = shown().page
    cleanup()

    // 2. Do one thing: the same with the large one busy
    openPegboard({ fitted: { [BIG]: made(1) }, orders, printers: [small, { ...large, job: { part: BIG, plastic: 'ASA', left: 60, takes: 60, for: 'stall' } }] })

    // 3. Check: the large one the first time, and a reason the second
    expect(wentTo).toMatchObject({ kind: 'printer', printer: 'printer-2' })
    screen.getByText('It needs a large printer, and that’s busy just now.')
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Print more to sell' }).disabled).toBe(true)
  })

  it('says where the printers are when there is not one beside you', () => {
    // 1. Set up: in the shop, with the printers still up in your room
    const orders = [{ id: 'order-1', item: 'gate-handle', price: 10, note: 0 }]
    const { shown } = openPegboard({ fitted: { 'gate-handle': made(1) }, orders }, SHOP)

    // 2. Do one thing: print more to sell
    press('Print more to sell')

    // 3. Check: the page has gone, and you are told where to go
    expect(shown().page).toBeNull()
    expect(shown().line?.words).toBe('The printers are up in your room. That’s the place to print another.')
  })

  it('says why not when nobody would buy another one', () => {
    // 1. Set up: a handle made, no stall yet, and no orders
    // 2. Do one thing: open the pegboard
    openPegboard({ fitted: { 'gate-handle': made(1) } })

    // 3. Check: the button cannot be pressed, and the reason is beside it
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Print more to sell' }).disabled).toBe(true)
    screen.getByText('Nobody’s after one today.')
  })
})

describe('a village’s own row', () => {
  const ITS = 'Hooks for Much Rattling'

  it('is not there until you have been', () => {
    // 1. Set up: the railcar is running, and nobody has been anywhere on it
    // 2. Do one thing: open the pegboard
    openPegboard(railcarSave())

    // 3. Check: sixty hooks, and nothing about a village
    expect(hooks()).toHaveLength(60)
    expect(screen.queryByRole('list', { name: ITS })).toBeNull()
  })

  it('has eleven hooks under the sixty, counted by themselves', () => {
    // 1. Set up: four of the eleven are in, and one more has been asked for
    openPegboard(railcarSave(4, { asked: ['shop-sign-hook'] }))

    // 2. Do one thing: read its hooks
    const names = within(screen.getByRole('list', { name: ITS })).getAllByRole('button').map(hook => hook.getAttribute('aria-label')!)

    // 3. Check: the sixty are still sixty, and these are what is made, what is asked for, and what nobody has said
    expect(hooks()).toHaveLength(60)
    expect(names).toHaveLength(11)
    expect(names[0]).toBe('Cup rail caps')
    expect(names.filter(name => name.endsWith('not made yet'))[0]).toBe('Much Rattling, hook 5, not made yet')
    expect(names).toContain('Shop sign hook, not made yet')
    screen.getAllByText('4 of 11')
  })

  it('tells you about one like any other, and never says what it would sell for', () => {
    // 1. Set up: four of the eleven are in
    openPegboard(railcarSave(4))

    // 2. Do one thing: choose the first
    press('Cup rail caps')

    // 3. Check: who it was for, and no price, and no printing more of it to sell
    screen.getByRole('dialog', { name: 'Cup rail caps' })
    screen.getByText(/^For Hilda, day 23\./)
    expect(screen.queryByText('Price')).toBeNull()
    expect(screen.queryByRole('button', { name: /^Print more/ })).toBeNull()
  })
})
