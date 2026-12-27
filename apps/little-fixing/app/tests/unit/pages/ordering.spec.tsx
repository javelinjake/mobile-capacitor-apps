import type { Save } from '@ld/little-fixing-core'
import type { AppPage } from '@/game/pages'
import { BLANK_SLIP, PATS_VAN, village } from '@ld/little-fixing-core'
import { cleanup, fireEvent, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { changed } from '@/features/ordering/words'
import { gameWith, openPage } from '../page'

const quiet = () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} })
beforeEach(() => void vi.stubGlobal('matchMedia', quiet))
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

const SLIP: AppPage = { kind: 'ordering' }
const NONE = { PLA: 0, PETG: 0, TPU: 0, ASA: 0, Nylon: 0 }
/** Tuesday morning, Pat has told you about the van, and there is a stall to print something pretty for. */
const TUESDAY: Partial<Save> = { day: 2, minute: 600, cash: 100, open: ['home', 'street'], spools: { ...NONE, PLA: 4 }, seen: [PATS_VAN], fitted: { 'stall-pegs': { day: 1, plastic: 'ASA', pieces: 1 } } }
const openSlip = (save: Partial<Save> = {}) => openPage(SLIP, { save: { ...TUESDAY, ...save } })

const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))
const more = (name: string, times = 1) => Array.from({ length: times }, () => press(`One more ${name}`))
const rowOf = (name: string) => within(screen.getByRole('heading', { name }).closest('li')!)
const order = () => screen.getByRole<HTMLButtonElement>('button', { name: /^(?:Order|Pick|One more|Two more|£\d+ short)[ ,](?!PLA|PETG|TPU|ASA|Nylon|Silk|Wood|Glow)/ })
const bill = () => screen.getByText(/ the van\.|The van’s £4/).textContent

describe('a slip for the van', () => {
  it('has what you have, what it costs by van and what it costs over the counter', () => {
    // 1. Set up: four prints of PLA at home
    openSlip()

    // 2. Do one thing: read two rows
    const [pla, asa] = [rowOf('PLA'), rowOf('ASA')]

    // 3. Check: what is left of each, and both prices
    pla.getByText('4 prints left')
    pla.getByText('£12, not £14')
    asa.getByText('None left')
    asa.getByText('£17, not £20')
  })

  it('says when it will come before you press anything', () => {
    // 1. Set up: a minute to five
    openSlip({ minute: 16 * 60 + 59 })
    screen.getByText('Order by five, and it’s on your step at seven tomorrow.')
    cleanup()

    // 2. Do one thing: the same page a minute later
    openSlip({ minute: 17 * 60 })

    // 3. Check: the morning after next is a Thursday, and it says so by name
    screen.getByText('The van’s gone for today. Order now, and it’s on your step at seven on Thursday.')
  })

  it('adds up the spools, the van and what you save', () => {
    // 1. Set up: a blank slip
    openSlip()
    const blank = bill()

    // 2. Do one thing: ask for two PLA and a PETG
    more('PLA', 2)
    more('PETG')

    // 3. Check: £12, £12 and £14, and £44 at Pat’s would be £2 more than all of it
    expect(blank).toBe('Spools go in threes, any mix. The van’s £4, however many.')
    expect(bill()).toBe('3 spools, £38, and £4 for the van. That’s £2 less than over a counter.')
  })

  it('never says a finish saves you anything, because no counter sells one', () => {
    // 1. Set up: a blank slip
    openSlip()

    // 2. Do one thing: ask for two silk and a PLA, and then for a third silk and no PLA
    more('Silk', 2)
    more('PLA')
    const mixed = bill()
    press('One fewer PLA')
    more('Silk')

    // 3. Check: only the PLA has a saving, and then nothing does
    expect(mixed).toBe('3 spools, £60, and £4 for the van. The plain one’s £2 less than over a counter.')
    expect(bill()).toBe('3 spools, £72, and £4 for the van. No counter sells these.')
  })

  it('comes in a basket, and not in a van, once there is post by cable car', () => {
    // 1. Set up: a slip, for somebody Great Wobbling sends things to
    openSlip({ rewards: ['cable-post'] })

    // 2. Do one thing: ask for three
    more('PLA', 3)

    // 3. Check: the name of it, when it comes and what is paid for bringing it
    expect(screen.getByRole('heading', { name: 'Post by cable car' })).toBeTruthy()
    expect(screen.getByText(/at seven this evening/)).toBeTruthy()
    expect(screen.getByText(/3 spools, £\d+, and £4 for the basket\./)).toBeTruthy()
    expect(screen.queryByText(/van/)).toBeNull()
  })

  it('only goes in threes, and says how many more it needs', () => {
    // 1. Set up: a blank slip
    openSlip()

    // 2. Do one thing: ask for one, then two, then three
    const words = [null, 'PLA', 'PLA', 'ASA'].map((name) => {
      if (name)
        more(name)
      return [order().textContent, order().disabled]
    })

    // 3. Check: nothing to press until there are three, and then the price and the morning
    expect(words).toEqual([
      ['Pick three Any mix', true],
      ['Two more make three', true],
      ['One more makes three', true],
      ['Order, £45 Comes tomorrow', false],
    ])
  })

  it('says nothing of a saving on a slip that cannot go in yet', () => {
    // 1. Set up: two of the dearest, which would be £2 less than over a counter, van and all
    openSlip()
    more('TPU', 2)
    const two = bill()

    // 2. Do one thing: make it three
    more('TPU')

    // 3. Check: only the bill for two, and what you save on three
    expect(two).toBe('2 spools, £38, and £4 for the van.')
    expect(bill()).toBe('3 spools, £57, and £4 for the van. That’s £5 less than over a counter.')
  })

  it('takes the money when you order, and tells you when it will be there', () => {
    // 1. Set up: three PLA on the slip
    const { shown } = openSlip()
    more('PLA', 3)

    // 2. Do one thing: order them
    fireEvent.click(order())

    // 3. Check: £40 gone, three spools on their way for Wednesday, and none of them on the rack yet
    const { save, line, page } = shown()
    expect([save.cash, save.spools.PLA, page]).toEqual([60, 4, null])
    expect(save.deliveries).toEqual([{ id: 'van-1', day: 3, spools: { PLA: 3 } }])
    expect(line?.words).toMatch(/on your step tomorrow, at seven/)
  })

  it('says how much you are short, and does not let you order it', () => {
    // 1. Set up: thirty pounds
    openSlip({ cash: 30 })

    // 2. Do one thing: ask for £40 of PLA
    more('PLA', 3)

    // 3. Check: ten pounds short, and the button is no use
    expect(order().textContent).toBe('£10 short It’s £40 altogether')
    expect(order().disabled).toBe(true)
  })

  it('stops at twelve, which is all there is room for on a slip, and lets you take one off again', () => {
    // 1. Set up: plenty of money, and twelve on the slip
    openSlip({ cash: 900 })
    more('PLA', 12)

    // 2. Do one thing: ask for another, and then for one fewer
    more('ASA')
    const full = [rowOf('ASA').getByRole('status', { name: '0 of ASA' }).textContent, bill()]
    press('One fewer PLA')

    // 3. Check: the thirteenth never went on, it said why, and there are eleven now
    expect(full).toEqual(['0', expect.stringContaining('That’s a full slip.')])
    expect(bill()).toMatch(/^11 spools/)
  })

  it('keeps the room its longest bill has needed, so that nothing moves under a thumb', () => {
    // 1. Set up: a bill that needs two lines, and one that needs three. A page grows but does not let go by itself
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function (this: HTMLElement) {
      return Math.max(this.textContent.length > 90 ? 60 : 40, Number.parseInt(this.style.minHeight) || 0)
    })
    openSlip({ cash: 900 })
    const room = () => screen.getByText(/ for the van\.|The van’s £4/).style.minHeight
    const rooms = [room()]

    // 2. Do one thing: fill it up, and then take one off
    more('PLA', 12)
    rooms.push(room())
    press('One fewer PLA')

    // 3. Check: it grew for the full slip, and stayed as it was for a shorter bill
    expect([...rooms, room()]).toEqual(['40px', '60px', '60px'])
  })

  it('is the very same slip when nothing on it can change', () => {
    // 1. Set up: a blank one, and a full one
    const full = { spools: { PLA: 12 }, finishes: {} }

    // 2. Do one thing: take one off the blank one, and put one more on the full one
    const after = [changed(village, BLANK_SLIP, { plastic: 'PLA' }, -1), changed(village, full, { finish: 'silk' }, 1)]

    // 3. Check: the same two, however quick the second tap was
    expect(after[0]).toBe(BLANK_SLIP)
    expect(after[1]).toBe(full)
  })

  it('has nylon once the harbour is open, and never beach', () => {
    // 1. Set up: only the high street
    openSlip()
    const names = () => screen.getAllByRole('heading', { level: 3 }).map(({ textContent }) => textContent)
    const before = names()
    cleanup()

    // 2. Do one thing: the same with the harbour open
    openSlip({ open: ['home', 'street', 'harbour'], hasTicket: true })

    // 3. Check: nylon joins, and the finishes are there both times
    expect(before).toEqual(['PLA', 'PETG', 'TPU', 'ASA', 'Silk', 'Wood', 'Glow'])
    expect(names()).toEqual(['PLA', 'PETG', 'TPU', 'ASA', 'Nylon', 'Silk', 'Wood', 'Glow'])
  })

  it('has nothing for the stall on it until you have one', () => {
    // 1. Set up: the same morning with no stall
    openSlip({ fitted: {} })

    // 2. Do one thing: read the whole slip
    const names = screen.getAllByRole('heading').map(({ textContent }) => textContent)

    // 3. Check: the four plastics, and no word of a finish
    expect(names).toEqual(['Pat’s van', 'Plastic', 'PLA', 'PETG', 'TPU', 'ASA'])
    expect(screen.queryByText(/look of its own/)).toBeNull()
  })

  it('says what is on its way already, so nobody orders it twice', () => {
    // 1. Set up: a parcel on the step, and two spools and some silk to come
    const deliveries = [{ id: 'van-1', day: 2, spools: { ASA: 3 } }, { id: 'van-2', day: 3, spools: { PLA: 2 }, finishes: { silk: 1 } }]

    // 2. Do one thing: open a new slip
    openSlip({ deliveries })

    // 3. Check: both
    screen.getByText('There’s a parcel on your step now.')
    screen.getByText('Coming tomorrow: 2 spools of PLA and 1 of silk.')
  })
})

describe('getting to a slip', () => {
  it('is from the boxes in the notebook, once Pat has told you about the van', () => {
    // 1. Set up: the page of boxes before Pat has said anything
    openPage({ kind: 'notebook', tab: 'boxes' }, { save: { ...TUESDAY, seen: [] } })
    const before = screen.queryByRole('button', { name: 'Order some' })
    cleanup()

    // 2. Do one thing: the same page afterwards, and press it
    const { shown } = openPage({ kind: 'notebook', tab: 'boxes' }, { save: TUESDAY })
    press('Order some')

    // 3. Check: not there, and then it opens a slip
    expect(before).toBeNull()
    expect(shown().page).toEqual(SLIP)
  })

  it('goes back to the boxes when you think better of it', () => {
    // 1. Set up: a slip opened from the notebook
    openPage({ kind: 'notebook', tab: 'boxes' }, { save: TUESDAY })
    press('Order some')

    // 2. Do one thing: not now
    press('Not now')

    // 3. Check: the notebook, at the same page of it
    expect(screen.getByRole<HTMLInputElement>('radio', { name: 'Boxes' }).checked).toBe(true)
  })
})

describe('the parcel', () => {
  const ON_THE_STEP: Partial<Save> = { ...TUESDAY, deliveries: [{ id: 'van-1', day: 2, spools: { PLA: 2 }, finishes: { silk: 1 } }] }
  const [parcel] = ON_THE_STEP.deliveries!

  it('shows what came, a spool at a time, and says it in words', () => {
    // 1. Set up: a parcel with two spools of PLA and one of silk in it
    openPage({ kind: 'parcel', parcel: parcel! }, { save: { ...TUESDAY } })

    // 2. Do one thing: read the page
    const list = screen.getByRole('list')

    // 3. Check: three spools, one after another, with how much is on each
    screen.getByText(/^2 spools of PLA and 1 of silk\./)
    expect(within(list).getAllByRole('listitem').map(({ textContent }) => textContent)).toEqual(['PLA9 prints', 'PLA9 prints', 'Silk6 prints'])
    expect(list.className).toContain('lf-sliding')
  })

  it('says whether there is another one waiting outside', () => {
    // 1. Set up: one opened with nothing left on the step
    openPage({ kind: 'parcel', parcel: parcel! }, { save: TUESDAY })
    screen.getByText('That’s everything you asked for.')
    cleanup()

    // 2. Do one thing: open one with another still out there
    openPage({ kind: 'parcel', parcel: parcel! }, { save: ON_THE_STEP })

    // 3. Check: it says so, before the spools, where a big parcel cannot push it off the bottom of the page
    const another = screen.getByText('There’s another on the step.')
    expect(another.compareDocumentPosition(screen.getByRole('list')) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(screen.queryByText('That’s everything you asked for.')).toBeNull()
  })

  it('has them all out at once when things should keep still', () => {
    // 1. Set up: a phone that asks for less motion
    vi.stubGlobal('matchMedia', () => ({ ...quiet(), matches: true }))

    // 2. Do one thing: open the parcel
    openPage({ kind: 'parcel', parcel: parcel! }, { save: { ...TUESDAY } })

    // 3. Check: nothing slides
    expect(screen.getByRole('list').className).not.toContain('lf-sliding')
  })

  it('and the slip both work with no signal, and nothing is sent anywhere', () => {
    // 1. Set up: no signal, and anything that tried to use it is written down
    const sent: string[] = []
    const refuse = (what: string) => () => {
      sent.push(what)
      throw new Error('No signal')
    }
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false)
    vi.stubGlobal('fetch', refuse('fetch'))
    vi.stubGlobal('XMLHttpRequest', refuse('XMLHttpRequest'))
    vi.stubGlobal('WebSocket', refuse('WebSocket'))
    navigator.sendBeacon = refuse('beacon')

    // 2. Do one thing: order three, and open the parcel that came this morning
    const { session, shown } = openSlip({ deliveries: ON_THE_STEP.deliveries })
    more('PETG', 3)
    fireEvent.click(order())
    session.pressA()
    const here = { room: 'garden', at: { x: 11, y: 8 }, facing: 'up' } as const
    const outside = gameWith(shown().save, here)
    outside.pressA()

    // 3. Check: paid for and on its way, the parcel is on the rack, and nothing left the phone
    const { save, page } = outside.getShown()
    expect(page?.kind).toBe('parcel')
    expect([save.cash, save.spools.PLA, save.finishes.silk]).toEqual([54, 22, 6])
    expect(save.deliveries).toEqual([{ id: 'van-2', day: 3, spools: { PETG: 3 } }])
    expect(sent).toEqual([])
  })
})
