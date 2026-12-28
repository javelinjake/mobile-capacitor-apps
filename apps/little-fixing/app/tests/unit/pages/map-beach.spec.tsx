import type { Save } from '@ld/little-fixing-core'
import type { Kept } from '@/game/kept'
import { cleanup, fireEvent, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { standInCanvas } from '../canvas'
import { openPage } from '../page'

beforeEach(() => standInCanvas())
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

/** What a screen reader hears for each place on the Map tab. */
function placesOnTheMap(save: Partial<Save>, here?: Kept['here']) {
  openPage({ kind: 'notebook' }, { save, here })
  fireEvent.click(screen.getByRole('radio', { name: 'Map' }))
  const places = within(screen.getByRole('list', { name: 'The village' })).getAllByRole('listitem').map(place => place.querySelector('.sr-only')!.textContent)
  cleanup()
  return places
}

describe('the beach on the map', () => {
  it('is there from the day the tide goes out, and has nothing in it to mend', () => {
    // 1. Set up: the evening of the fourth day, and the next morning
    const days = [4, 5].map(day => ({ day, open: ['home', 'street'] as Save['open'] }))

    // 2. Do one thing: open the map on each
    const [before, after] = days.map(save => placesOnTheMap(save))

    // 3. Check: one more place, with no job in it
    expect(after!.filter(words => !before!.includes(words))).toEqual(['The beach. Below the high street, any day you like.'])
  })

  it('is where you are when you are on it, and so is the sandbank, and nowhere else is', () => {
    // 1. Set up: standing on the one, and then on the other
    const save = { day: 9, open: ['home', 'street', 'harbour'] as Save['open'], hasTicket: true }
    const spots = [{ room: 'tideline', at: { x: 5, y: 6 } }, { room: 'sandbank', at: { x: 13, y: 10 } }] as const

    // 2. Do one thing: open the map at each
    const here = spots.map(spot => placesOnTheMap(save, { ...spot, facing: 'down' }).filter(words => words!.includes('You are here')))

    // 3. Check: the beach, both times
    expect(here).toEqual([['The beach. You are here.'], ['The beach. You are here.']])
  })

  it('says how to get to the sandbank once Mags will take you, and never a word about it before', () => {
    // 1. Set up: the beach before the harbour has given you anything, and after
    const saves = [[], ['harbour']].map(rewards => ({ day: 9, open: ['home', 'street', 'harbour'] as Save['open'], hasTicket: true, rewards }))

    // 2. Do one thing: open the map with each
    const [before, after] = saves.map(save => placesOnTheMap(save).at(-1))

    // 3. Check: only the second mentions it, and says where the boat goes from
    expect(before).not.toMatch(/sandbank|Mags/)
    expect(after).toBe('The beach. Below the high street, any day you like. Mags’s dinghy goes out to the sandbank from the far end.')
  })

  it('opens what you have found there, once you have picked something up, and comes back to the map', () => {
    // 1. Set up: the map before you have ever been, and after
    const openMap = (beach?: Save['beach']) => {
      const page = openPage({ kind: 'notebook' }, { save: { day: 9, ...beach && { beach } } })
      fireEvent.click(screen.getByRole('radio', { name: 'Map' }))
      return page
    }
    openMap()
    const before = screen.queryByRole('button', { name: /^The beach/ })
    cleanup()
    const { shown } = openMap({ day: 8, taken: [], bits: 2 })

    // 2. Do one thing: tap the beach
    fireEvent.click(screen.getByRole('button', { name: 'The beach: what you’ve found' }))
    const there = shown().page?.kind
    fireEvent.click(screen.getByRole('button', { name: 'Back to the notebook' }))

    // 3. Check: nothing to tap at first, and then the tray, and the map again
    expect([before, there]).toEqual([null, 'finds'])
    screen.getByRole('list', { name: 'The village' })
  })
})
