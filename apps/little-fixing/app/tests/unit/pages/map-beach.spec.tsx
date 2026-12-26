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
})
