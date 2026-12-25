import type { AreaId, RoomId, Save } from '@ld/little-fixing-core'
import { cleanup, fireEvent, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { openPage } from '../page'

afterEach(cleanup)

const OPEN = ['home', 'street', 'harbour'] as AreaId[]
/** What makes it run at all. */
const LEVER = { 'tram-lever': { day: 1, plastic: 'ASA', pieces: 1 } } as Save['fitted']

/** The page at a stop, with these places open. */
function openTram(room: RoomId, save: Partial<Save>) {
  return openPage({ kind: 'tram' }, { save: { hasTicket: true, open: OPEN, fitted: LEVER, ...save }, here: { room, at: { x: 5, y: 5 }, facing: 'down' } })
}

const stops = () => screen.getAllByRole('listitem').map(({ textContent }) => textContent)

describe('the tram page', () => {
  it('offers the open stops, and not the one you are at', () => {
    // 1. Set up: the high street stop, with the harbour open
    openTram('street', {})

    // 2. Do one thing: look for what can be pressed
    const buttons = screen.getAllByRole('button').map(({ textContent }) => textContent)

    // 3. Check: the harbour, and staying put
    expect(buttons).toEqual(['The harbour0 of 11 mended', 'Stay here'])
    expect(stops()[0]).toBe('High streetYou’re here')
  })

  it('says what the other stops are missing', () => {
    // 1. Set up: no ticket, with the lever in
    openTram('street', { hasTicket: false })

    // 2. Do one thing: read the stops
    const words = stops()

    // 3. Check: the ticket for one, and a part for each of the others
    expect(words.slice(1)).toEqual([
      'The harbourIt needs the ticket.',
      'The pierIt needs the big wheel gear.',
      'The old stationIt needs the station clock hand.',
    ])
  })

  it('takes you when you choose one', () => {
    // 1. Set up: the high street stop
    const { session, shown } = openTram('street', {})

    // 2. Do one thing: choose the harbour
    fireEvent.click(screen.getByRole('button', { name: /^The harbour/ }))

    // 3. Check: you are riding, and there is no page in the way
    expect(session.isRiding).toBe(true)
    expect(shown().page).toBeNull()
  })

  it('lets you stay', () => {
    // 1. Set up: the harbour stop
    const { session, shown } = openTram('harbour', {})

    // 2. Do one thing: change your mind
    fireEvent.click(screen.getByRole('button', { name: 'Stay here' }))

    // 3. Check: no page and no tram
    expect(shown().page).toBeNull()
    expect(session.isRiding).toBe(false)
  })

  it('is the last tram on the night the light comes back, and only then', () => {
    // 1. Set up: the harbour stop, with the gear for the light fitted today
    const lit = { 'lens-gear': { day: 9, plastic: 'Nylon', pieces: 8 } } as const
    openTram('harbour', { day: 9, seen: ['the-light'], fitted: lit })
    screen.getByRole('heading', { name: 'The last tram' })
    screen.getByText('They’re holding it for you. It won’t go without you.')
    cleanup()

    // 2. Do one thing: come back the next day
    openTram('harbour', { day: 10, seen: ['the-light', 'last-tram'], fitted: lit })

    // 3. Check: a tram like any other
    screen.getByRole('heading', { name: 'The tram' })
  })

  it('says how long the ride is', () => {
    // 1. Set up: the high street stop
    openTram('street', {})

    // 2. Do one thing: read the line at the top
    const words = screen.getByText(/seconds to any stop/).textContent

    // 3. Check: nine seconds, which is 18 minutes at two a second
    expect(words).toBe('9 seconds to any stop. By the village clock, 18 minutes at most.')
  })
})
