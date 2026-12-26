import type { Save } from '@ld/little-fixing-core'
import type { Kept } from '@/game/kept'
import { find, lookOf, village } from '@ld/little-fixing-core'
import { cleanup, fireEvent, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { standInCanvas } from '../canvas'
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
    expect(names.filter(name => !name.startsWith('Hook '))).toEqual(['Gate handle, on a brass hook', 'Tram lever, not made yet'])
    screen.getByText('1 of 60')
  })

  it('opens on the last thing you made, with who it was for, which day and what it opened', () => {
    // 1. Set up: the gate handle on day 1 and the tram lever on day 3
    // 2. Do one thing: open the pegboard
    openPegboard({ day: 4, fitted: GATE_AND_TRAM })

    // 3. Check: it is the lever, what it is made in, and what it did for you
    screen.getByRole('dialog', { name: 'Tram lever' })
    screen.getByText('For Len, on a Wednesday in May. It let you into the harbour.')
    expect(screen.getByText('Made in').nextSibling!.textContent).toBe('PETG')
    expect(screen.getByText('Price').nextSibling!.textContent).toBe(`£${village.parts.find(({ id }) => id === 'tram-lever')!.sells}`)
  })

  it('counts the ones in a finish with the plain ones in the box', () => {
    // 1. Set up: two plain radio knobs in the box for the stall, one in silk, and four handles in glow
    const stock = { 'radio-knob': 2, 'radio-knob in silk': 1, 'gate-handle in glow': 4 }

    // 2. Do one thing: look at the knob
    openPegboard({ day: 4, fitted: { 'radio-knob': made(2) }, stock })

    // 3. Check: three of them
    expect(screen.getByText('In stock').nextSibling!.textContent).toBe('3')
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

describe('a brass hook', () => {
  const CATCH = 'hatch-catch'
  const catchThat = (came: Partial<Save['fitted'][string]>, patch: Partial<Save> = {}): Partial<Save> => ({ fitted: { [CATCH]: { day: 1, plastic: find(village, CATCH).plastic, pieces: 1, ...came } }, ...patch })
  const again = () => screen.queryByRole('button', { name: /^Make it again/ })
  const hook = () => hooks()[find(village, CATCH).number - 1]!

  it('is on anything that could not have come out better, drawn and said', () => {
    // 1. Set up: a neat catch
    openPegboard(catchThat({ isNeat: true }))

    // 2. Do one thing: look at its hook
    const { name, isBrass } = { name: hook().getAttribute('aria-label'), isBrass: hook().querySelector('[data-brass]') !== null }

    // 3. Check: brass to look at, brass to listen to, and nothing to do again
    expect(name).toBe('Hatch catch, on a brass hook')
    expect(isBrass).toBe(true)
    expect(again()).toBeNull()
  })

  it('is not on one that is only fine, which can be made again when you like', () => {
    // 1. Set up: a catch that works, and could have been better
    const { shown } = openPegboard(catchThat({}))
    const name = hook().getAttribute('aria-label')

    // 2. Do one thing: ask to make it again
    press('Make it again, for a brass hook')

    // 3. Check: a plain hook, the job is back in the notebook, measured, and what is in stays in
    expect(name).toBe('Hatch catch')
    expect(shown().save.asked).toEqual([CATCH])
    expect(shown().save.measured).toEqual([CATCH])
    expect(shown().save.fitted[CATCH]).toBeDefined()
  })

  it('says to put it right, and not for a brass hook, when the hook is brass and what is in it is not right', () => {
    // 1. Set up: somebody’s second catch, which squeaks, on the hook the first one turned brass
    const { shown } = openPegboard(catchThat({ isNeat: true, mistake: 'too-tight' }))
    const asks = again()!.textContent

    // 2. Do one thing: ask to make it again, and look at the board again after
    press('Make it again, to put it right')
    const { save } = shown()
    cleanup()
    openPegboard(save)

    // 3. Check: no promise of a hook it has already, before or after, and it is back in the notebook
    expect(asks).not.toMatch(/brass/)
    screen.getByText(/making it again, to put it right\. What’s in still works/)
    expect(save.asked).toEqual([CATCH])
  })

  it('has what is wrong beside it, when something is', () => {
    // 1. Set up: a catch with too much room round it
    const save = catchThat({ mistake: 'too-loose' })

    // 2. Do one thing: open the board on it
    const { shown } = openPegboard(save)

    // 3. Check: the same words as when you go and look at it, and it can be made again
    screen.getByText(new RegExp(lookOf(village, shown().save, CATCH)!.slice(0, 20)))
    expect(again()).not.toBeNull()
  })
})
