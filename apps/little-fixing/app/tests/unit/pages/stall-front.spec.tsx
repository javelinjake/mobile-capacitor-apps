import type { Save } from '@ld/little-fixing-core'
import { eveningWith, heardAbout, heardTonight, pounds, suits, toPutOut, village } from '@ld/little-fixing-core'
import { act, cleanup, fireEvent, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { toPutAtTheFront } from '@/features/board/stall-words'
import { standInCanvas } from '../canvas'
import { openPage } from '../page'

beforeEach(() => {
  standInCanvas()
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }))
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

const pegs = { day: 3, plastic: 'PETG', pieces: 1 } as const
/** The third Saturday, at half past seven, with a cheap thing and a dear one in the box. */
const THIRD = { day: 20, minute: 19 * 60 + 30, cash: 100, fitted: { 'stall-pegs': pegs, 'vent-clips': pegs }, stock: { 'dragon-eggs': 5, 'vent-clips': 5 } } satisfies Partial<Save>
const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))
const openStall = (save: Partial<Save> = {}) => openPage({ kind: 'stall' }, { save: { ...THIRD, ...save } })
const heading = () => screen.getByRole('heading').textContent
/** What is right to put there, or what is not, by its name on the page. */
function nameOf(save: Save, isRight: boolean): string {
  const key = toPutOut(save).find(one => suits(village, save, heardTonight(village, save)!, one) === isRight)!
  return toPutAtTheFront(save).find(choice => choice.key === key)!.name
}

describe('what’s at the front of the stall', () => {
  it('is asked once the table is laid, and sells before anybody has stopped when it is right', () => {
    // 1. Set up: the third Saturday, with the table laid
    const { shown } = openStall()
    const { save } = shown()
    press('Open up')
    screen.getByText(new RegExp(heardAbout(village, save)!.slice(0, 20)))
    const key = toPutAtTheFront(save).find(({ name }) => name === nameOf(save, true))!.key

    // 2. Do one thing: put the right thing there, and leave the rest of it to whoever minds the stall
    press(new RegExp(nameOf(save, true)))
    screen.getByText(new RegExp(`Sold, for ${pounds(eveningWith(village, save, key).front!.paid)}`))
    press('Who’s first?')
    press(/^Leave it to/)

    // 3. Check: it has a line of its own in what sold, and all the lines come to what you were paid
    const lines = screen.getAllByRole('listitem').map(({ textContent }) => textContent!)
    expect(lines[0]).toContain('at the front')
    const sum = lines.map(line => Number(/£(\d+)$/.exec(line)?.[1] ?? 0)).reduce((all, paid) => all + paid, 0)
    expect(shown().save.cash - 100).toBe(sum)
  })

  it('stays where it is when it is wrong, and there is no having another go at it by shutting the page', () => {
    // 1. Set up: the wrong thing at the front
    const { session, shown } = openStall()
    const { save } = shown()
    press('Open up')
    press(new RegExp(nameOf(save, false)))
    screen.getByText(/It stays where it is/)

    // 2. Do one thing: go away and come back
    act(() => session.closePage())
    act(() => session.open({ kind: 'stall' }))

    // 3. Check: the first customer is there, and nobody asks again
    expect(heading()).not.toMatch(/front|going out/)
    screen.getByText(/^1 of \d$/)
  })

  it.each([['on the first Saturday', { day: 6 }], ['with one sort of thing in the box', { stock: { 'vent-clips': 9 } }]])('is not asked %s', (_, save) => {
    // 1. Set up: the page, at a time when there is nothing to decide
    openStall(save)

    // 2. Do one thing: open up, if it asks what is going out
    if (screen.queryByRole('button', { name: 'Open up' }))
      press('Open up')

    // 3. Check: straight to the first customer
    screen.getByText(/^1 of \d$/)
  })

  it('can be nothing special', () => {
    // 1. Set up: the question
    openStall()
    press('Open up')
    expect(heading()).toBe('What’s at the front?')

    // 2. Do one thing: say nothing special
    press('Nothing special')

    // 3. Check: the evening goes on
    screen.getByText(/^1 of \d$/)
  })
})
