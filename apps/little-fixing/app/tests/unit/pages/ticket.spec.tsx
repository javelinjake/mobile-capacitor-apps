import type { TicketPrice } from '@/lib/ticket-store'
import { act, cleanup, fireEvent, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { openPage } from '../page'

/** A pretend store. Each test says what it answers. */
const store = vi.hoisted(() => ({ ticketOffice: vi.fn(), loadPrice: vi.fn(), buyTicket: vi.fn(), findTicket: vi.fn() }))
vi.mock('@/lib/ticket-store', async original => ({ ...await original<typeof import('@/lib/ticket-store')>(), ...store }))
const count = vi.hoisted(() => vi.fn())
vi.mock('@/lib/counts', async original => ({ ...await original<typeof import('@/lib/counts')>(), count }))

beforeEach(() => {
  store.ticketOffice.mockReturnValue('store')
  store.loadPrice.mockResolvedValue({ kind: 'for-sale', option: 'ticket', price: '£3.99' } satisfies TicketPrice)
})
afterEach(() => {
  cleanup()
  vi.resetAllMocks()
})

/** Len holding out the ticket, once the store has said what it costs. */
async function openTicket() {
  const game = openPage({ kind: 'ticket' }, { save: { day: 11, cash: 58, minute: 1180 } })
  await act(async () => {})
  return game
}
const button = (name: string | RegExp) => screen.getByRole<HTMLButtonElement>('button', { name })
/** Presses it, and waits for whatever the store says. */
const press = (name: string | RegExp) => act(async () => void fireEvent.click(button(name)))
/** What a browser does to a button that is switched off while you are on it. The test page leaves you there. */
function takeKeyboardOff(off: HTMLButtonElement) {
  off.disabled = false
  off.blur()
  off.disabled = true
}
const status = () => screen.getByRole('status').textContent

describe('the ticket', () => {
  it('says it is one price, once, and covers every new chapter as well', async () => {
    // 1. Set up: Len holding it out, on a Thursday evening in June
    // 2. Do one thing: read the page
    await openTicket()

    // 3. Check: what it opens, what it costs you after today, and when it is
    screen.getByText('It opens the harbour and everywhere past it, and every new chapter we add. One price, once.')
    screen.getByText('No adverts, and nothing else to buy. The high street stays free.')
    screen.getByText('Thu, June, 7:40pm')
  })

  it('waits for the store’s own price before it can be bought', async () => {
    // 1. Set up: a store that takes its time
    let answer: (price: TicketPrice) => void = () => {}
    store.loadPrice.mockReturnValue(new Promise<TicketPrice>(resolve => void (answer = resolve)))
    await openTicket()
    const before = [button('Buy the ticket').disabled, status()]

    // 2. Do one thing: the store answers, in yen
    await act(async () => answer({ kind: 'for-sale', option: 'ticket', price: '¥1,000' }))

    // 3. Check: nothing to press until then, and the price just as the store wrote it
    expect(before).toEqual([true, 'Asking the store for the price.'])
    expect(button('Buy the ticket, ¥1,000').disabled).toBe(false)
    expect(status()).toBe('')
  })

  it('is yours for good once it is bought', async () => {
    // 1. Set up: a store that takes the money
    store.buyTicket.mockResolvedValue('bought')
    const { shown } = await openTicket()

    // 2. Do one thing: buy it
    await press('Buy the ticket, £3.99')

    // 3. Check: the right thing was bought, it is yours, and the page is out of the way while you are told about the tram
    expect(store.buyTicket).toHaveBeenCalledWith('ticket')
    expect(shown().save.hasTicket).toBe(true)
    expect(shown().page).toBeNull()
    expect(shown().line).not.toBeNull()
    expect(shown().save.cash).toBe(58)
  })

  it('says nothing when you change your mind in the store', async () => {
    // 1. Set up: a store you back out of
    store.buyTicket.mockResolvedValue('cancelled')
    const { shown } = await openTicket()

    // 2. Do one thing: press buy, and back out
    await press('Buy the ticket, £3.99')

    // 3. Check: the page as it was, with nothing said, nothing bought, and buying still there
    expect(status()).toBe('')
    expect(shown().save.hasTicket).toBe(false)
    expect(button('Buy the ticket, £3.99').disabled).toBe(false)
  })

  it('waits for a grown-up when the store has to ask one', async () => {
    // 1. Set up: a phone that asks a grown-up first
    store.buyTicket.mockResolvedValue('pending')
    const { shown } = await openTicket()

    // 2. Do one thing: press buy
    await press('Buy the ticket, £3.99')

    // 3. Check: it says what it is waiting for and how to carry on, and does not ask them twice
    expect(status()).toBe('Waiting for a grown-up’s yes, or the bank’s. Then press “I have one”.')
    expect(shown().save.hasTicket).toBe(false)
    expect(button('Buy the ticket, £3.99').disabled).toBe(true)
    expect(button('I have one').disabled).toBe(false)
  })

  it.each([
    ['offline', 'The connection went. If you were charged, press “I have one”.'],
    ['failed', 'That didn’t go through. If you were charged, press “I have one”.'],
  ])('is not yours when buying it ends %s, and it says so', async (result, words) => {
    // 1. Set up: a store that stops half way
    store.buyTicket.mockResolvedValue(result)
    const { shown } = await openTicket()

    // 2. Do one thing: press buy
    await press('Buy the ticket, £3.99')

    // 3. Check: one plain line, no ticket, and you can try again
    expect(status()).toBe(words)
    expect(shown().save.hasTicket).toBe(false)
    expect(button('Buy the ticket, £3.99').disabled).toBe(false)
  })

  it.each([
    ['cancelled', 'the button you pressed', () => button('Buy the ticket, £3.99')],
    ['pending', 'the page, because that button is still off', () => screen.getByRole('dialog')],
  ])('puts a keyboard back where it was when buying is %s: %s', async (result, _, place) => {
    // 1. Set up: Enter pressed on the button, which is off while the store thinks. A browser takes the keyboard off it
    let answer: (result: string) => void = () => {}
    store.buyTicket.mockReturnValue(new Promise<string>(resolve => void (answer = resolve)))
    await openTicket()
    const buy = button('Buy the ticket, £3.99')
    buy.focus()
    await press('Buy the ticket, £3.99')
    takeKeyboardOff(buy)
    const whileThinking = document.activeElement

    // 2. Do one thing: the store answers
    await act(async () => answer(result))

    // 3. Check: nowhere while it was thinking, and somewhere now
    expect(whileThinking).toBe(document.body)
    expect(document.activeElement).toBe(place())
  })

  it('counts a sale, and not a ticket you had already', async () => {
    // 1. Set up: one player whose store finds their old ticket
    store.findTicket.mockResolvedValue('found')
    store.buyTicket.mockResolvedValue('bought')
    await openTicket()
    await press('I have one')
    const found = [...count.mock.calls]
    cleanup()

    // 2. Do one thing: another player buys one
    await openTicket()
    await press('Buy the ticket, £3.99')

    // 3. Check: only the second is a sale, and it says no more than how long they had played
    expect(found).toEqual([])
    expect(count.mock.calls).toEqual([['ticket_bought', { minutes: expect.any(Number) }]])
  })

  it('is yours when you press buy and the store says you had one, and that is not a sale', async () => {
    // 1. Set up: a store that will not sell the same thing twice
    store.buyTicket.mockResolvedValue('found')
    const { shown } = await openTicket()

    // 2. Do one thing: press buy
    await press('Buy the ticket, £3.99')

    // 3. Check: you have it, you are told, and nothing was counted as sold
    expect(shown().save.hasTicket).toBe(true)
    expect(shown().line?.words).toBe('There it is. One ticket, and it’s yours.')
    expect(count).not.toHaveBeenCalled()
  })

  it('can ask for the price again after there was no connection', async () => {
    // 1. Set up: a phone with no connection, which then has one
    store.loadPrice.mockResolvedValueOnce({ kind: 'offline' })
    await openTicket()
    const before = status()

    // 2. Do one thing: try again
    await press('Try again')

    // 3. Check: it said why, and now there is a price
    expect(before).toBe('No connection, so no price. Try again when there is one.')
    expect(button('Buy the ticket, £3.99').disabled).toBe(false)
  })

  it('comes back when you bought it before', async () => {
    // 1. Set up: a store that knows you have one
    store.findTicket.mockResolvedValue('found')
    const { shown } = await openTicket()

    // 2. Do one thing: say so
    await press('I have one')

    // 3. Check: it is yours, you are told, and nothing was bought
    expect(shown().save.hasTicket).toBe(true)
    expect(shown().line?.words).toBe('There it is. One ticket, and it’s yours.')
    expect(store.buyTicket).not.toHaveBeenCalled()
  })

  it('says so when there is none to bring back', async () => {
    // 1. Set up: a store that has never sold you one
    store.findTicket.mockResolvedValue('none')
    const { shown } = await openTicket()

    // 2. Do one thing: say you have one
    await press('I have one')

    // 3. Check: one plain line, and still no ticket
    expect(status()).toBe('No ticket on this store account. Is there another one you use?')
    expect(shown().save.hasTicket).toBe(false)
  })

  it('takes not today for an answer', async () => {
    // 1. Set up: Len holding it out
    const { shown } = await openTicket()
    const before = shown().save

    // 2. Do one thing: say not today
    await press('Not today')

    // 3. Check: back in the village, with nothing changed and nothing said
    expect(shown().page).toBeNull()
    expect(shown().line).toBeNull()
    expect(shown().save).toBe(before)
  })

  it('is still yours when the store takes so long that you have opened something else', async () => {
    // 1. Set up: buying it, and going to the notebook while the store thinks
    let answer: (result: string) => void = () => {}
    store.buyTicket.mockReturnValue(new Promise(resolve => void (answer = resolve)))
    const { session, shown } = await openTicket()
    await press('Buy the ticket, £3.99')
    act(() => {
      session.closePage()
      session.open({ kind: 'notebook' })
    })

    // 2. Do one thing: the store says yes
    await act(async () => answer('bought'))

    // 3. Check: it is yours, and once you have been told, the notebook is still open
    expect(shown().save.hasTicket).toBe(true)
    act(() => {
      while (shown().line)
        session.pressA()
    })
    expect(shown().page?.kind).toBe('notebook')
  })
})

describe('the ticket where there is no store', () => {
  it('costs nothing in a test build, which says it is one', async () => {
    // 1. Set up: a playtest build
    store.ticketOffice.mockReturnValue('test')
    const { shown } = await openTicket()
    const before = status()

    // 2. Do one thing: take it
    await press('Take the ticket')

    // 3. Check: it said why it is free, and the way is open
    expect(before).toBe('This is a test build, so there’s no store and nothing to pay.')
    expect(shown().save.hasTicket).toBe(true)
    expect(store.loadPrice).not.toHaveBeenCalled()
    expect(count).not.toHaveBeenCalled()
  })

  it('is never free in a real build whose store has not been set up', async () => {
    // 1. Set up: a build for the stores, with nothing to buy from
    store.ticketOffice.mockReturnValue('shut')
    const { shown } = await openTicket()

    // 2. Do one thing: press everything there is but leaving
    fireEvent.click(button('Buy the ticket'))
    await press('I have one')

    // 3. Check: it is not on sale, and not given away
    expect(status()).toBe('The ticket isn’t on sale yet.')
    expect(button('Buy the ticket').disabled).toBe(true)
    expect(shown().save.hasTicket).toBe(false)
  })
})
