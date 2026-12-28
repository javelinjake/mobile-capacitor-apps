import type { AreaId, NearbyId, Save } from '@ld/little-fixing-core'
import type { Kept } from '@/game/kept'
import { find, village, villages, villageStories } from '@ld/little-fixing-core'
import { cleanup, fireEvent, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mapUrl } from '@/features/notebook/map-picture'
import { MAY } from '@/world/art/kit/months'
import { standInCanvas } from '../canvas'
import { LANE, railcarSave, STATION } from '../down-the-line'
import { openPage } from '../page'

beforeEach(() => {
  standInCanvas()
  vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue('data:image/png;base64,')
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

/** In, and made of what each of them should be: the wrong plastic is not counted. */
const fitted = (...ids: string[]) => Object.fromEntries(ids.map(id => [id, { day: 1, plastic: find(village, id).plastic, pieces: 1 }])) as Save['fitted']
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
      'Your place. You are here. 1 of 12 mended.',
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

  it('rides to a tram stop from that place’s page, from anywhere the tram goes', () => {
    // 1. Set up: standing at the harbour, with the pier open and the station not, and every place looked at in turn
    const save = { hasTicket: true, open: ['home', 'street', 'harbour', 'pier', 'allotments'] as AreaId[], fitted: fitted('gate-handle', 'tram-lever', 'vent-clips', 'big-wheel-gear') }
    const { shown } = openMap(save, 'harbour')
    const names = screen.getAllByRole('button', { name: /: what’s left to do$/ }).map(button => button.getAttribute('aria-label')!)
    const canRide = names.filter((name) => {
      fireEvent.click(screen.getByRole('button', { name }))
      const hasRide = screen.queryByRole('button', { name: 'Ride there' }) !== null
      fireEvent.click(screen.getByRole('button', { name: 'Back to the map' }))
      return hasRide
    })
    fireEvent.click(screen.getByRole('button', { name: 'The pier: what’s left to do' }))

    // 2. Do one thing: ride there
    fireEvent.click(screen.getByRole('button', { name: 'Ride there' }))

    // 3. Check: only the two other open stops had it on their page, and you are on your way
    expect(names).toHaveLength(9)
    expect(canRide).toEqual(['High street: what’s left to do', 'The pier: what’s left to do'])
    expect(shown()).toMatchObject({ page: null, isRiding: true })
  })

  it('offers no ride from your own bedroom', () => {
    // 1. Set up: the same village, upstairs at home
    const save = { hasTicket: true, open: ['home', 'street', 'harbour'] as AreaId[], fitted: fitted('gate-handle', 'tram-lever') }

    // 2. Do one thing: open the map
    openMap(save, 'bedroom')

    // 3. Check: the page for the harbour is only a page
    fireEvent.click(screen.getByRole('button', { name: 'The harbour: what’s left to do' }))
    expect(screen.queryByRole('button', { name: 'Ride there' })).toBeNull()
  })

  it('stops talking about closed places when there are none', () => {
    // 1. Set up: everything is open, and what was wrong with your place to begin with is mended
    const save = { hasTicket: true, open: EVERYWHERE, fitted: fitted('gate-handle', 'printer-feet', 'shower-bracket', 'shelf-pegs') }

    // 2. Do one thing: open the map
    const { places } = openMap(save)

    // 3. Check: no closed place, and no line about them
    expect(places[0]).toBe('Your place. You are here. 4 of 12 mended.')
    expect(places.filter(words => words!.includes('Closed'))).toEqual([])
    expect(screen.queryByText(CLOSED)).toBeNull()
  })

  it('is painted once, and again only when the village has changed', () => {
    // 1. Set up: a map that has been painted
    const look = { open: ['home', 'street'] as AreaId[], here: 'home' as NearbyId, hasTram: false, hasClock: false, isLit: false, hasBeach: false, dress: MAY }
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

describe('the map, down the line', () => {
  const { nobodyKnows, before, after } = villageStories['much-rattling'].known
  function openLine(save: Partial<Save>, here?: Kept['here']) {
    const { shown } = openPage({ kind: 'notebook' }, { save, here })
    fireEvent.click(screen.getByRole('radio', { name: 'Map' }))
    const list = screen.queryByRole('list', { name: 'Down the line' })
    return { shown, villages: list ? within(list).getAllByRole('listitem').map(item => ({ heard: item.querySelector('.sr-only')!.textContent, known: item.querySelector('p')!.textContent })) : null }
  }

  it('says nothing about it until the railcar is out from under its sheet', () => {
    // 1. Set up: the ticket machine gear is not in yet
    const save = railcarSave()
    const { 'ticket-machine-gear': _, ...fitted } = save.fitted!

    // 2. Do one thing: open the map
    const { villages } = openLine({ ...save, fitted })

    // 3. Check: nine places, and no more
    expect(villages).toBeNull()
  })

  it('has every stop, and says more about it as you find out', () => {
    // 1. Set up: before you have been, half way through, with all eleven in and everybody waiting for you, and once the clock has struck
    const seen = ['did-it-strike', 'that-was-it']
    const saves = [railcarSave(0), railcarSave(4), railcarSave(11, { seen }), railcarSave(11, { seen: [...seen, 'much-rattling-mended'] })]

    // 2. Do one thing: open the map each time
    const rows = saves.map((save) => {
      const { villages } = openLine(save)
      cleanup()
      return villages!.slice(0, 1)
    })

    // 3. Check: what nobody knows, what the trouble is, where they all are, and how it is these days. And a row for each of the others
    expect(openLine(railcarSave(0)).villages).toHaveLength(villages.length)
    expect(rows).toEqual([
      [{ heard: 'Much Rattling. You haven’t been yet.', known: nobodyKnows }],
      [{ heard: 'Much Rattling. 4 of 11 mended.', known: before }],
      [{ heard: 'Much Rattling. All 11 mended.', known: 'Everybody’s out by the clock tower.' }],
      [{ heard: 'Much Rattling. All 11 mended.', known: after }],
    ])
  })

  it('takes the railcar from the yard, from the village’s own page', () => {
    // 1. Set up: standing in the yard, with Much Rattling’s page open, the same way as anywhere the tram goes
    const { shown } = openLine(railcarSave(4), STATION)
    fireEvent.click(screen.getByRole('button', { name: 'Much Rattling: what’s left to do' }))

    // 2. Do one thing: ride there
    fireEvent.click(screen.getByRole('button', { name: 'Ride there' }))

    // 3. Check: no map, and on your way
    expect(shown()).toMatchObject({ page: null, isRiding: true })
  })

  it('knows when you are there, and takes you home', () => {
    // 1. Set up: standing in the lane, where nothing at home can be ridden to
    const { shown, villages } = openLine(railcarSave(4), LANE)
    const trams = screen.queryAllByText('Tap a place to see what’s left to do there, or to ride there.')

    // 2. Do one thing: tap the way home
    fireEvent.click(screen.getByRole('button', { name: 'Take the railcar home' }))

    // 3. Check: it said you were here, and now you are leaving
    expect(villages![0]!.heard).toBe('Much Rattling. You are here. 4 of 11 mended.')
    expect(trams).toEqual([])
    expect(shown()).toMatchObject({ page: null, isRiding: true })
  })

  it('offers no ride from anywhere the railcar does not stop', () => {
    // 1. Set up: your own bedroom
    // 2. Do one thing: open the map
    openLine(railcarSave(4), { room: 'bedroom', at: { x: 5, y: 5 }, facing: 'down' })

    // 3. Check: no way home, and the village’s page is only a page
    expect(screen.queryAllByRole('button', { name: /railcar/ })).toEqual([])
    fireEvent.click(screen.getByRole('button', { name: 'Much Rattling: what’s left to do' }))
    expect(screen.queryByRole('button', { name: 'Ride there' })).toBeNull()
  })
})
