import type { Card } from '@ld/little-fixing-core'
import { boardWords } from '@ld/little-fixing-core'
import { cleanup, fireEvent, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { standInCanvas } from '../canvas'
import { openPage } from '../page'

beforeEach(() => standInCanvas())
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

const card = (changes: Partial<Card>): Card => ({ id: 'one', who: 'Wren', item: 'dragon-eggs', count: 2, day: 30, pays: 50, note: 0, ...changes })
const two = [card({}), card({ id: 'two', who: 'Pat', count: 3, note: 1 })]

describe('the page of the notice board', () => {
  it('has a button on a card only when there are enough in your box, and says how many there are when not', () => {
    // 1. Set up: a card for two and a card for three, with two in the box
    openPage({ kind: 'board' }, { save: { day: 30, cards: two, stock: { 'dragon-eggs': 2 } } })

    // 2. Do one thing: read them
    const cards = within(screen.getByRole('list', { name: 'Cards' })).getAllByRole('article')

    // 3. Check: one you can see to, one you cannot yet
    expect(cards.map(one => within(one).queryAllByRole('button').length)).toEqual([1, 0])
    within(cards[1]!).getByText('Two in your box')
  })

  it('pays you for a card, takes it down, and leaves the other', () => {
    // 1. Set up: the same two cards
    const { shown } = openPage({ kind: 'board' }, { save: { day: 30, cash: 10, cards: two, stock: { 'dragon-eggs': 2 } } })

    // 2. Do one thing: hand them over
    fireEvent.click(screen.getByRole('button', { name: 'Leave them with Wren' }))

    // 3. Check: £50 more, the box is empty, one card is left, and it says what happened
    const { cash, stock, cards } = shown().save
    expect([cash, stock, cards.map(({ id }) => id)]).toEqual([60, {}, ['two']])
    expect(screen.getAllByRole('article')).toHaveLength(1)
    expect(screen.getByRole('status').textContent).toMatch(/£50/)
  })

  it('still has something to read when there are no cards', () => {
    // 1. Set up: a bare board
    openPage({ kind: 'board' }, { save: { day: 30, cards: [] } })

    // 2. Do one thing: read it
    const papers = within(screen.getByRole('list', { name: 'Other bits of paper' })).getAllByRole('listitem')

    // 3. Check: two bits of paper, and nothing to press but the way out
    expect(papers).toHaveLength(2)
    expect(screen.getByRole('status').textContent).toBe(boardWords.noCards)
    expect(screen.queryByRole('list', { name: 'Cards' })).toBeNull()
  })
})
