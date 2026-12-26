import type { AreaId, Save } from '@ld/little-fixing-core'
import { village } from '@ld/little-fixing-core'
import { cleanup, fireEvent, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mapUrl } from '@/features/notebook/map-picture'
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

const fitted = (...ids: string[]) => Object.fromEntries(ids.map(id => [id, { day: 1, plastic: 'ASA', pieces: 1 }])) as Save['fitted']
const EVERYWHERE = village.areas.map(({ id }) => id as AreaId)
const CLOSED = /^Every closed place is closed because a part is missing\./
const TICKET = 'Past the high street, you need the ticket as well.'

/** The Map tab, and what a screen reader hears for each place. */
function openMap(save: Partial<Save>, room?: 'bedroom' | 'harbour') {
  const { shown } = openPage({ kind: 'notebook' }, { save, here: room && { room, at: { x: 5, y: 5 }, facing: 'down' } })
  fireEvent.click(screen.getByRole('radio', { name: 'Map' }))
  const places = within(screen.getByRole('list', { name: 'The village' })).getAllByRole('listitem')
  return { shown, places: places.map(place => place.querySelector('.sr-only')!.textContent) }
}

describe('the map', () => {
  it('says how many are mended where you can go, and what is missing where you cannot', () => {
    // 1. Set up: the first morning, with the gate just mended
    const save = { open: ['home', 'street'] as AreaId[], fitted: fitted('gate-handle') }

    // 2. Do one thing: open the map
    const { places } = openMap(save, 'bedroom')

    // 3. Check: all nine, in order, and the reason why the rest are closed
    expect(places).toHaveLength(9)
    expect(places.slice(0, 3)).toEqual([
      'Your place. You are here. 1 of 4 mended.',
      'High street. 0 of 11 mended.',
      'The harbour. Closed. It needs the tram lever.',
    ])
    screen.getByText(CLOSED)
    expect(screen.queryByText(TICKET)).toBeNull()
  })

  it('says a place needs the ticket once its part is in and you have not got one', () => {
    // 1. Set up: the tram runs, and there is no ticket
    const save = { open: ['home', 'street', 'harbour'] as AreaId[], fitted: fitted('gate-handle', 'tram-lever') }

    // 2. Do one thing: open the map
    const { places } = openMap(save)

    // 3. Check: the harbour is closed for the ticket, and the pier for its part
    expect(places[2]).toBe('The harbour. Closed. It needs the ticket.')
    expect(places[4]).toBe('The pier. Closed. It needs the big wheel gear.')
    screen.getByText(TICKET)
  })

  it('says the allotments wait for the tram, not for a ticket nobody has mentioned yet', () => {
    // 1. Set up: Pat's clips are in, so the gate is unlocked, and the tram has no lever
    const save = { open: ['home', 'street', 'allotments'] as AreaId[], fitted: fitted('gate-handle', 'vent-clips') }

    // 2. Do one thing: open the map
    const { places } = openMap(save)

    // 3. Check: the same reason the gate gives, and no word of a ticket
    expect(places[3]).toBe('The allotments. Closed. It needs the tram lever.')
    expect(screen.queryByText(TICKET)).toBeNull()
  })

  it('opens the harbour with the ticket and knows when you are there', () => {
    // 1. Set up: the same with the ticket, standing at the harbour
    const save = { hasTicket: true, open: ['home', 'street', 'harbour'] as AreaId[], fitted: fitted('gate-handle', 'tram-lever') }

    // 2. Do one thing: open the map
    const { places } = openMap(save, 'harbour')

    // 3. Check: open, and you are in it
    expect(places[2]).toBe('The harbour. You are here. 0 of 11 mended.')
    expect(screen.queryByText(TICKET)).toBeNull()
  })

  it('rides to a tram stop you tap, from anywhere the tram goes', () => {
    // 1. Set up: standing at the harbour, with the pier open and the station not
    const save = { hasTicket: true, open: ['home', 'street', 'harbour', 'pier', 'allotments'] as AreaId[], fitted: fitted('gate-handle', 'tram-lever', 'vent-clips', 'big-wheel-gear') }
    const { shown } = openMap(save, 'harbour')
    const rides = screen.getAllByRole('button', { name: /^Take the tram/ })

    // 2. Do one thing: tap the pier
    fireEvent.click(screen.getByRole('button', { name: 'Take the tram to the pier' }))

    // 3. Check: only the two other open stops could be tapped, and you are on your way
    expect(rides).toHaveLength(2)
    expect(shown()).toMatchObject({ page: null, isRiding: true })
  })

  it('offers no ride from your own bedroom', () => {
    // 1. Set up: the same village, upstairs at home
    const save = { hasTicket: true, open: ['home', 'street', 'harbour'] as AreaId[], fitted: fitted('gate-handle', 'tram-lever') }

    // 2. Do one thing: open the map
    openMap(save, 'bedroom')

    // 3. Check: nothing to tap
    expect(screen.queryByRole('button', { name: /^Take the tram/ })).toBeNull()
  })

  it('stops talking about closed places when there are none', () => {
    // 1. Set up: everything is open, and all of your place is mended
    const save = { hasTicket: true, open: EVERYWHERE, fitted: fitted('gate-handle', 'printer-feet', 'shower-bracket', 'shelf-pegs') }

    // 2. Do one thing: open the map
    const { places } = openMap(save)

    // 3. Check: no closed place, and no line about them
    expect(places[0]).toBe('Your place. You are here. All 4 mended.')
    expect(places.filter(words => words!.includes('Closed'))).toEqual([])
    expect(screen.queryByText(CLOSED)).toBeNull()
  })

  it('is painted once, and again only when the village has changed', () => {
    // 1. Set up: a map that has been painted
    const look = { open: ['home', 'street'] as AreaId[], here: 'home' as AreaId, hasTram: false, hasClock: false, isLit: false, hasBeach: false }
    mapUrl(look)
    const toDataURL = vi.mocked(HTMLCanvasElement.prototype.toDataURL)
    toDataURL.mockClear()

    // 2. Do one thing: ask for it again, and then with the harbour open
    mapUrl({ ...look })
    const again = toDataURL.mock.calls.length
    mapUrl({ ...look, open: [...look.open, 'harbour'] })

    // 3. Check: nothing painted, then one
    expect([again, toDataURL.mock.calls.length]).toEqual([0, 1])
  })
})
