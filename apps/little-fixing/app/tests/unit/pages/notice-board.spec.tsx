import type { Card } from '@ld/little-fixing-core'
import { boardWords, oddCardUp, oddCardWords, oddPays, village } from '@ld/little-fixing-core'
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
    expect(within(screen.getByRole('list', { name: 'Cards' })).getAllByRole('article')).toHaveLength(1)
    expect(screen.getByRole('status').textContent).toMatch(/£50/)
  })

  it('still has something to read when there are no cards', () => {
    // 1. Set up: a bare board in May, before there is ever an odd one
    openPage({ kind: 'board' }, { save: { day: 5, cards: [] } })

    // 2. Do one thing: read it
    const papers = within(screen.getByRole('list', { name: 'Other bits of paper' })).getAllByRole('listitem')

    // 3. Check: two bits of paper, and nothing to press but the way out
    expect(papers).toHaveLength(2)
    expect(screen.getByRole('status').textContent).toBe(boardWords.noCards)
    expect(screen.queryByRole('list', { name: 'Cards' })).toBeNull()
  })
})

describe('the odd one on the board', () => {
  /** A Wednesday, a week on from the last, and whatever is in the box. */
  const fitted = Object.fromEntries(village.parts.map(({ id, plastic }) => [id, { day: 1, plastic, pieces: 1 }]))
  const onDay = (day: number, stock = {}) => openPage({ kind: 'board' }, { save: { day, cash: 10, stock, fitted, open: ['home', 'street'] } })
  /** The first week with a card like this. */
  function weekWhen(isLike: (card: NonNullable<ReturnType<typeof oddCardUp>>) => boolean): number {
    const { shown } = onDay(10)
    const { save } = shown()
    cleanup()
    return Array.from({ length: 12 }, (_, week) => 10 + week * 7).find((day) => {
      const card = oddCardUp(village, { ...save, day })
      return card && isLike(card)
    })!
  }

  it('is answered there and then, and what they say to it is at the foot of the page', () => {
    // 1. Set up: a week when somebody only wants telling something
    const { shown } = onDay(weekWhen(({ answers }) => answers.every(({ takes }) => !takes)))
    const card = oddCardUp(village, shown().save)!
    const right = card.answers.find(({ isRight }) => isRight)!
    const { title, answers } = oddCardWords[card.id]!

    // 2. Do one thing: press the right answer
    fireEvent.click(within(screen.getByRole('article', { name: title })).getByRole('button', { name: answers[right.id]!.name }))

    // 3. Check: the card has gone, you have the money, and they have said so
    expect(screen.queryByRole('article', { name: title })).toBeNull()
    expect(shown().save.cash).toBe(10 + oddPays(village, right))
    expect(screen.getByRole('status').textContent).toContain(answers[right.id]!.says)
  })

  it('has something to press only for what is in your box, and says how many there are', () => {
    // 1. Set up: a week when somebody wants a thing, with nothing in the box
    const { shown } = onDay(weekWhen(({ answers }) => answers.every(({ takes }) => takes)))
    const { title } = oddCardWords[oddCardUp(village, shown().save)!.id]!

    // 2. Do one thing: read it
    const buttons = within(screen.getByRole('article', { name: title })).getAllByRole<HTMLButtonElement>('button')

    // 3. Check: every answer is there to read, and none of them can be pressed yet
    expect(buttons.length).toBeGreaterThan(1)
    expect(buttons.every(({ disabled, textContent }) => disabled && textContent!.endsWith('None in your box'))).toBe(true)
  })
})
