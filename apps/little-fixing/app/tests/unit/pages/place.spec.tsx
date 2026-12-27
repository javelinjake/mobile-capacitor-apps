import type { PlaceId, Save } from '@ld/little-fixing-core'
import { pounds, village } from '@ld/little-fixing-core'
import { cleanup, fireEvent, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { openPage } from '../page'

afterEach(cleanup)

const EVERYWHERE: Save['open'] = ['home', 'street', 'harbour', 'works']

/** The ticket as well, or the works would be shut however open its door is. */
const at = (place: PlaceId, save: Partial<Save>) => openPage({ kind: 'place', place }, { save: { open: EVERYWHERE, hasTicket: true, ...save } })
const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))
/** "It costs £120", and the others beside it. */
const facts = () => screen.getAllByRole('term').map(term => `${term.textContent} ${term.nextElementSibling!.textContent}`)

describe('somewhere bigger to work', () => {
  it('has what it does for you, what it costs and what you have', () => {
    // 1. Set up: your room, and enough for the garage
    at('garage', { cash: 186 })

    // 2. Do one thing: read the page
    const read = facts()

    // 3. Check: the question, the room for printers, and the money
    screen.getByRole('heading', { name: 'Buy the garage?' })
    screen.getByText('Room for 3 printers, not 2.')
    expect(read).toEqual(['It costs £120', 'You have £186'])
  })

  it('is yours when you say yes, and you hear about it', () => {
    // 1. Set up: enough for the garage
    const { shown } = at('garage', { cash: 186 })

    // 2. Do one thing: buy it
    press('Buy it, £120')

    // 3. Check: you work there, the money has gone, and the page is out of the way of the words
    const { save, page, line } = shown()
    expect([save.place, save.cash, page]).toEqual(['garage', 66, null])
    expect(line?.words).toMatch(/^The garage is yours\./)
  })

  it('costs nothing when you say no', () => {
    // 1. Set up: enough for the garage
    const { shown } = at('garage', { cash: 186 })

    // 2. Do one thing: say not now
    press('Not now')

    // 3. Check: the page has gone and nothing else has changed
    const { save, page } = shown()
    expect([save.place, save.cash, page]).toEqual(['box-room', 186, null])
  })

  it('says how much you are short, and does not offer to sell', () => {
    // 1. Set up: twenty-two pounds
    at('garage', { cash: 22 })

    // 2. Do one thing: read the money
    const read = facts()

    // 3. Check: the sum is done for you, and the only button closes the page
    expect(read).toEqual(['It costs £120', 'You have £22', 'Short by £98'])
    expect(screen.queryByRole('button', { name: /^Buy/ })).toBeNull()
    screen.getByRole('button', { name: 'All right' })
  })

  it('says which place comes first when this one is too big a step', () => {
    // 1. Set up: enough for the shop, still working in your room
    at('shop', { cash: 640 })

    // 2. Do one thing: look for a way to buy it
    const buy = screen.queryByRole('button', { name: /^Buy/ })

    // 3. Check: it sends you to the garage, with its price
    expect(buy).toBeNull()
    screen.getByText('You’d rattle about in there. The garage comes first, for £120.')
  })

  it('says it is yours when it is', () => {
    // 1. Set up: you work in the last bay already
    at('works-3', { cash: 400, place: 'works-3' })

    // 2. Do one thing: look for a price
    const prices = screen.queryAllByRole('term')

    // 3. Check: there is nothing to pay
    expect(prices).toEqual([])
    screen.getByText('It’s yours. You work here.')
  })

  it.each(village.places.filter(({ costs }) => costs > 0))('can be bought: $name', ({ id, costs }) => {
    // 1. Set up: you work in the place before it, with exactly enough
    const before = village.places[village.places.findIndex(place => place.id === id) - 1]!
    const { shown } = at(id, { cash: costs, place: before.id })

    // 2. Do one thing: buy it
    press(`Buy it, ${pounds(costs)}`)

    // 3. Check: you work there now, with nothing left
    expect([shown().save.place, shown().save.cash]).toEqual([id, 0])
  })
})
