import type { Save } from '@ld/little-fixing-core'
import { awayPlaces, LETTERS_IN_A_LAP, LETTERS_THERE_ARE, letterWords } from '@ld/little-fixing-core'
import { cleanup, fireEvent, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { CORK, paintCork } from '@/world/art/home/postcards'
import { isPainted } from '@/world/art/postcards'
import { winterSave } from '../after-the-light'
import { standInCanvas } from '../canvas'
import { openPage } from '../page'

beforeEach(() => standInCanvas())
afterEach(cleanup)

const cards = (...ids: string[]): Save['letters'] => ids.map(id => ({ id, day: 70, isRead: true }))
const openWall = (letters: Save['letters']) => openPage({ kind: 'postcards' }, { save: winterSave([], { letters }) })
const pinned = () => screen.queryAllByRole('listitem')

describe('the postcards over your bed', () => {
  it('has a picture painted for each place there is', () => {
    // 1. Set up: every place that writes to you
    const places = awayPlaces.map(({ id }) => id)

    // 2. Do one thing: look for its picture
    const bare = places.filter(place => !isPainted(place))

    // 3. Check: there is one for each letter, and none is only a sky
    expect(places).toHaveLength(LETTERS_THERE_ARE)
    expect(bare).toEqual([])
  })

  it('has room on the cork for one that is added later, over the top of the first', () => {
    // 1. Set up: a card from everywhere there is a place for, and one more
    const names = [...awayPlaces.map(({ id }) => id), awayPlaces[0]!.id].join('/')

    // 2. Do one thing: paint the cork with all of them
    const painted = paintCork(names)

    // 3. Check: it is the same cork, and nothing fell off it
    expect([painted.width, painted.height]).toEqual([CORK.width, CORK.height])
  })

  it.each([1, LETTERS_IN_A_LAP])('has every one that has come on it, and says nothing about the rest: %i', (count) => {
    // 1. Set up: this many have come back
    const come = cards(...Array.from({ length: count }, (_, number) => `postcard:${number + 1}:fine:1`))

    // 2. Do one thing: look at the wall
    openWall(come)

    // 3. Check: that many are pinned up, and that is the only number
    expect(pinned()).toHaveLength(count)
    screen.getByText(`${count} up`)
  })

  it('lets you read one again, and goes back to the wall', () => {
    // 1. Set up: two are up
    openWall(cards('postcard:1:neat:1', 'postcard:2:wrong:1'))
    const words = letterWords('postcard:1:neat:1')!

    // 2. Do one thing: pick the first
    fireEvent.click(pinned()[0]!.querySelector('button')!)

    // 3. Check: every word of it is there, and the way back is to the wall
    expect(words.says.filter(line => !screen.queryByText(line))).toEqual([])
    fireEvent.click(screen.getByRole('button', { name: 'Back to the wall' }))
    expect(pinned()).toHaveLength(2)
  })

  it('puts you back at the one you have just read, and not at the start of them all', () => {
    // 1. Set up: all of them are up, and the tenth is open
    openWall(cards(...Array.from({ length: LETTERS_IN_A_LAP }, (_, number) => `postcard:${number + 1}:fine:1`)))
    fireEvent.click(pinned()[9]!.querySelector('button')!)

    // 2. Do one thing: go back to the wall
    fireEvent.click(screen.getByRole('button', { name: 'Back to the wall' }))

    // 3. Check: the keys carry on from the tenth
    expect(document.activeElement).toBe(pinned()[9]!.querySelector('button'))
  })

  it('has only the last one from a place that has written twice', () => {
    // 1. Set up: the first one went wrong and the second did not
    const letters = cards('postcard:1:wrong:1', 'postcard:1:fine:2')

    // 2. Do one thing: look at the wall
    openWall(letters)

    // 3. Check: one card, and it is the happy one
    expect(pinned()).toHaveLength(1)
    screen.getByRole('button', { name: new RegExp(awayPlaces[0]!.name) })
  })
})
