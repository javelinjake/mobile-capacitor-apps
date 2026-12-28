import type { Save } from '@ld/little-fixing-core'
import { cleanup, fireEvent, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { openPage } from '../page'

afterEach(cleanup)

const fitted = (...ids: string[]) => Object.fromEntries(ids.map(id => [id, { day: 1, plastic: 'ASA', pieces: 1 }])) as Save['fitted']
const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))
const inPlaces = () => within(screen.getByRole('list', { name: 'Places' })).getAllByRole('button').map(button => button.getAttribute('aria-label'))

describe('your shelf', () => {
  const save: Partial<Save> = { rewards: ['home-shelf'], seen: ['reward-home-shelf'], fitted: fitted('gate-handle', 'printer-feet', 'shelf-pegs'), stock: { 'dragon-eggs in silk': 2 } }

  it('fills up a press at a time, moving on to the next empty place by itself', () => {
    // 1. Set up: a new shelf, with nothing on it
    const { shown } = openPage({ kind: 'home-shelf' }, { save })

    // 2. Do one thing: press two things, one after the other
    press(/^Gate handle/)
    press(/^Dragon eggs/)

    // 3. Check: they are side by side, and not one has gone from the box
    expect(inPlaces()).toEqual(['Place 1, Gate handle', 'Place 2, Dragon eggs, silk', 'Place 3, empty', 'Place 4, empty', 'Place 5, empty', 'Place 6, empty'])
    expect(shown().save.homeShelf.slice(0, 2)).toEqual(['gate-handle', 'dragon-eggs in silk'])
    expect(shown().save.stock).toEqual(save.stock)
  })

  it('moves a thing that is up already, and takes one down', () => {
    // 1. Set up: the gate handle in the first place
    const { shown } = openPage({ kind: 'home-shelf' }, { save: { ...save, homeShelf: ['gate-handle', null, null, null, null, null] } })

    // 2. Do one thing: choose the fourth place and press the gate handle, and then take it down again
    press('Place 4, empty')
    press(/^Gate handle/)
    const moved = [...shown().save.homeShelf]
    press('Place 4, Gate handle')
    press('Take it down')

    // 3. Check: there was only ever one of it, and then none
    expect(moved).toEqual([null, null, null, 'gate-handle', null, null])
    expect(shown().save.homeShelf.filter(Boolean)).toEqual([])
  })
})

describe('pat’s window', () => {
  it('has a price on everything, and what is in the box comes first', () => {
    // 1. Set up: long after there is a stall, the window is yours, with two silk dragon eggs in the box
    openPage({ kind: 'pats-window' }, { save: { day: 40, rewards: ['pats-window'], fitted: fitted('gate-handle'), stock: { 'dragon-eggs in silk': 2 } } })

    // 2. Do one thing: read the first and the last thing that could go in it
    const things = within(screen.getByRole('list', { name: 'What could go there' })).getAllByRole('button').map(({ textContent }) => textContent)

    // 3. Check: three places, the silk with how many there are, and the others with none
    expect(inPlaces()).toHaveLength(3)
    expect(things[0]).toMatch(/^Dragon eggs, silk£\d+, 2 in the box$/)
    expect(things.at(-1)).toMatch(/£\d+, none in the box$/)
  })
})
