import type { Save, Talker } from '@ld/little-fixing-core'
import { customers, isStallEarly, rooms, stallDay, village } from '@ld/little-fixing-core'
import { act, cleanup, fireEvent, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { asking, unsold } from '@/features/board/stall-words'
import { standInCanvas } from '../canvas'
import { LANE, railcarSave } from '../down-the-line'
import { gameWith, openPage } from '../page'

beforeEach(() => {
  standInCanvas()
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }))
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

const PRICE = village.parts.find(({ id }) => id === 'vent-clips')!.sells
/** A Saturday at half past seven, with the awning up. */
const SATURDAY = { day: 6, minute: 19 * 60 + 30, cash: 100, fitted: { 'stall-pegs': { day: 3, plastic: 'PETG', pieces: 1 }, 'vent-clips': { day: 2, plastic: 'ASA', pieces: 1 } } } satisfies Partial<Save>
const openStall = (stock: Save['stock'], save: Partial<Save> = {}) => openPage({ kind: 'stall' }, { save: { ...SATURDAY, stock, ...save } })

const EGGS = village.everyday.find(({ id }) => id === 'dragon-eggs')!.sells
/** The first Saturday with the stall out in the evening when the only person at it, with a box of dragon eggs, is somebody like this. */
function saturdayWhen(isRight: (talker: Talker) => boolean): number {
  const { save } = gameWith({ ...SATURDAY, stock: { 'dragon-eggs': 1 } }).getShown()
  return Array.from({ length: 50 }, (_, week) => 6 + week * 7).find(day => !isStallEarly(day) && isRight(stallDay(village, { ...save, day }).talkers[0]!))!
}

const button = (name: string | RegExp) => screen.getByRole<HTMLButtonElement>('button', { name })
const press = (name: string | RegExp) => fireEvent.click(button(name))
const KEEP = /^Keep to/
const WHOSE = 'Tell them whose it was'
const NEXT = /^(?:Who’s next\?|Add it all up)$/
const heading = () => screen.getByRole('heading').textContent
/** How many people stop this evening, from "1 of 4". */
const howMany = () => Number(screen.getByText(/^1 of \d$/).textContent!.at(-1))
const lines = () => within(screen.getByRole('list', { name: 'What sold' })).getAllByRole('listitem').map(line => line.textContent!)
const inTheBox = (save: Save) => Object.values(save.stock).reduce((sum, count) => sum + count, 0)

function answerEverybody(how: string | RegExp) {
  for (let left = howMany(); left > 0; left--) {
    press(how)
    press(NEXT)
  }
}

describe('the stall', () => {
  it('puts everybody’s money in your pocket once, when the last person has their answer', () => {
    // 1. Set up: ten sets of vent clips, and everybody told whose the first ones were, which always works
    const { shown } = openStall({ 'vent-clips': 10 })
    const people = howMany()
    for (let person = 1; person < people; person++) {
      press(WHOSE)
      press(NEXT)
    }
    const before = shown().save.cash

    // 2. Do one thing: answer the last one
    press(WHOSE)

    // 3. Check: nobody is next; nothing until then, then all ten paid for and out of the box, and a friend each for Monday
    button('Add it all up')
    expect(before).toBe(100)
    expect(shown().save.cash).toBe(100 + 10 * PRICE)
    expect(inTheBox(shown().save)).toBe(0)
    expect(shown().save.friends).toHaveLength(people)
  })

  it('adds the evening up, a line for each person and one for the rest', () => {
    // 1. Set up: ten sets of vent clips, and everybody told whose they were
    const { shown } = openStall({ 'vent-clips': 10 })
    const people = howMany()

    // 2. Do one thing: see the evening through
    answerEverybody(WHOSE)

    // 3. Check: the total is what you were paid, and packing up does not pay you again
    expect(heading()).toBe(`£${10 * PRICE} in the tin.`)
    expect(lines()).toEqual([...Array.from({ length: people }, () => `Vent clips£${PRICE}`), `${10 - people} more, while you talked£${(10 - people) * PRICE}`])
    press('Pack up')
    expect(shown().page).toBeNull()
    expect(shown().save.cash).toBe(100 + 10 * PRICE)
  })

  it('carries on where you stopped if you leave half way, with nothing sold in between', () => {
    // 1. Set up: the first person answered, and the second one asking
    const { session, shown } = openStall({ 'vent-clips': 10 })
    press(WHOSE)
    press(NEXT)
    const second = heading()

    // 2. Do one thing: leave, and come back
    press('Back soon')
    const away = shown()
    act(() => session.open({ kind: 'stall' }))

    // 3. Check: the box and the money had not moved, and it is the same second person asking the same thing
    expect([away.page, away.save.cash, inTheBox(away.save)]).toEqual([null, 100, 10])
    screen.getByText(/^2 of \d$/)
    expect(heading()).toBe(second)
  })

  it('keeps you on the page when the next person comes, though the button you pressed has gone', () => {
    // 1. Set up: the first person answered, and “Who’s next?” in use
    openStall({ 'vent-clips': 10 })
    press(WHOSE)
    const next = button(NEXT)
    const wasOnIt = document.activeElement === next

    // 2. Do one thing: press it
    fireEvent.click(next)

    // 3. Check: on it before, and now on the page, a Tab away from its first button
    expect(wasOnIt).toBe(true)
    expect(document.activeElement).toBe(screen.getByRole('dialog'))
  })

  it('lets Bex finish, who tells everybody what is on the ticket', () => {
    // 1. Set up: ten sets of vent clips, and nobody answered yet
    const { shown } = openStall({ 'vent-clips': 10 })
    const openedWith = shown().save

    // 2. Do one thing: leave it to Bex
    press('Leave it to Bex')

    // 3. Check: the evening is over, and every line that sold is at the ticket price
    const limits = stallDay(village, openedWith).talkers.map(({ limit }) => limit)
    expect(lines().slice(0, -1)).toEqual(limits.map(limit => `Vent clips${limit >= PRICE ? `£${PRICE}` : 'not sold'}`))
    expect(heading()).toBe(`£${shown().save.cash - 100} in the tin.`)
    expect(shown().save.lastStall).toBe(6)
  })

  it('lets them put it back, and it is still yours', () => {
    // 1. Set up: a Saturday when the only person will not pay the ticket for a box of dragon eggs
    const { shown } = openStall({ 'dragon-eggs': 1 }, { day: saturdayWhen(({ price, limit }) => limit < price) })

    // 2. Do one thing: keep to the ticket
    press(`Keep to £${EGGS}`)

    // 3. Check: it goes back, nobody has paid, and it is in the box for next week
    screen.getByText('It goes back on the table.')
    press(NEXT)
    expect(heading()).toBe('Nobody, tonight.')
    expect([shown().save.cash, shown().save.stock]).toEqual([100, { 'dragon-eggs': 1 }])
  })

  it('lets you knock a fifth off for somebody who would not have paid the ticket', () => {
    // 1. Set up: a Saturday when the only person has nearly enough for a box of dragon eggs
    const { shown } = openStall({ 'dragon-eggs': 1 }, { day: saturdayWhen(({ price, limit }) => limit < price && limit > price * 0.85) })

    // 2. Do one thing: call it £19, which is a fifth off £24 in whole pounds
    press(`Call it £${Math.round(EGGS * 0.8)}`)

    // 3. Check: sold, for exactly that
    screen.getByText(`Sold, for £${Math.round(EGGS * 0.8)}.`)
    expect([shown().save.cash, shown().save.stock]).toEqual([100 + Math.round(EGGS * 0.8), {}])
  })

  it('cannot tell a story about something that was never anybody’s', () => {
    // 1. Set up: cable clips, which are only ever made to sell
    // 2. Do one thing: open the stall
    openStall({ 'cable-clips': 1 })

    // 3. Check: the third answer is where it always is, and says why not
    expect(button('This was never anybody’s').disabled).toBe(true)
    expect(screen.queryByRole('button', { name: WHOSE })).toBeNull()
  })

  it('says what is on the table, and takes things off it as they go', () => {
    // 1. Set up: nine sets of vent clips on the table and one in somebody’s hand
    openStall({ 'vent-clips': 10 })
    const before = screen.getByRole('img').getAttribute('aria-label')

    // 2. Do one thing: see the evening through
    answerEverybody(WHOSE)

    // 3. Check: nine to begin with, and none at the end
    expect(before).toBe('Your stall on the pier with the lights on. On the table: Vent clips (9)')
    expect(screen.getByRole('img').getAttribute('aria-label')).toBe('Your stall on the pier with the lights on. On the table: nothing left')
  })

  it('names the finish a thing is in, while they hold it up and when it has sold', () => {
    // 1. Set up: one box of dragon eggs in silk, on a Saturday when whoever stops will pay what is on the ticket
    const stock = { 'dragon-eggs in silk': 1 }
    const { save } = gameWith({ ...SATURDAY, stock }).getShown()
    const day = Array.from({ length: 50 }, (_, week) => 6 + week * 7).find((saturday) => {
      const [talker] = stallDay(village, { ...save, day: saturday }).talkers
      return talker!.limit >= talker!.price
    })!
    openStall(stock, { day })
    const asked = screen.getByRole('dialog').textContent

    // 2. Do one thing: keep to the ticket
    press('Keep to £32')
    press(NEXT)

    // 3. Check: £32 is a third more than £24, and the line for it says silk
    expect(EGGS).toBe(24)
    expect(asked).toContain('£32')
    expect(lines()).toEqual(['Dragon eggs, silk£32'])
  })

  it('has silk ones on the table, and calls them silk in the middle of a sentence', () => {
    // 1. Set up: somebody who names what they have picked up, and two sorts of dragon egg. The box has only silk ones in
    const customer = { ...customers[0]!, says: 'How much for {thing}?', does: '' }
    const copies = [{ item: 'dragon-eggs' }, { item: 'dragon-eggs', finish: 'silk' as const }]

    // 2. Do one thing: ask about each, and look along the table
    const said = copies.map(copy => asking(customer, { ...copy, price: 24, limit: 24, index: 0, roll: 0 }).says)
    openStall({ 'dragon-eggs in silk': 9 })
    const table = screen.getByRole('img').getAttribute('aria-label')

    // 3. Check: the two are not mixed up in words, and there are eight silk ones and one in somebody’s hand
    expect(new Set(said).size).toBe(2)
    expect(said[1]).toMatch(/silk/)
    expect(table).toMatch(/On the table: Dragon eggs, silk \(8\)$/)
  })

  it('is only a table once the evening is over', () => {
    // 1. Set up: this Saturday’s stall has been and gone
    const { shown } = openStall({ 'vent-clips': 10 }, { lastStall: 6 })

    // 2. Do one thing: close the page
    screen.getByText(/^It has a day of its own/)
    press('Close')

    // 3. Check: nobody could be served twice
    expect(screen.queryByRole('button', { name: KEEP })).toBeNull()
    expect(shown().save.cash).toBe(100)
  })

  it('is packed up by Bex at ten if you wandered off, and you are paid', { timeout: 30_000 }, () => {
    // 1. Set up: the first person told whose it was at ten to ten, and then you go for a walk
    const { session, shown } = openStall({ 'vent-clips': 10 }, { minute: 21 * 60 + 50 })
    press(WHOSE)
    press(NEXT)
    press('Back soon')
    const before = shown().save.cash

    // 2. Do one thing: let ten o’clock come
    act(() => {
      for (let frame = 0; frame < 60 * 20 && !shown().line; frame++)
        session.tick(1 / 60)
    })

    // 3. Check: told once, on the hour, with every penny of it in your pocket and in the day’s takings
    const { save, line } = shown()
    expect([before, save.minute, save.lastStall]).toEqual([100, 22 * 60, 6])
    expect(line!.words).toBe(`Bex packed up the stall. £${save.cash - 100} in the tin.`)
    expect(save.cash).toBeGreaterThan(100 + PRICE)
  })

  it('is packed up before you go to bed, so the day adds up', () => {
    // 1. Set up: beside your bed on a Saturday night, with the stall open and nobody answered
    const { session, shown } = openPage({ kind: 'stall' }, { save: { ...SATURDAY, minute: 21 * 60, stock: { 'vent-clips': 10 } }, here: { room: 'bedroom', ...rooms.bedroom.entrances.bedside! } })
    press('Back soon')

    // 2. Do one thing: press A at the bed
    act(() => void session.pressA())
    const { line, save } = shown()
    act(() => void session.pressA())

    // 3. Check: Bex first, and then bedtime, with the money already in it
    expect(line!.words).toMatch(/^Bex packed up the stall/)
    expect(save.cash).toBeGreaterThan(100)
    expect(shown().page?.kind).toBe('bedtime')
  })
})

describe('the table in the lane', () => {
  /** A Wednesday at noon, at Much Rattling, with the table that came with the eleventh. */
  const WEDNESDAY = { day: 31, minute: 12 * 60, stock: { 'vent-clips': 10 }, rewards: ['lane-stall'] }
  const openLane = (save: Partial<Save> = {}) => openPage({ kind: 'stall' }, { save: railcarSave(11, { ...WEDNESDAY, ...save }), here: LANE })

  it('is your own stall, out of the same box, with the picture and the people of the lane', () => {
    // 1. Set up: ten sets of vent clips, on a Wednesday
    const { shown } = openLane()
    const people = howMany()
    screen.getByRole('img', { name: /^Your table in the lane at Much Rattling, outside the tea room\./ })
    const before = shown().save.cash

    // 2. Do one thing: tell everybody whose they were
    answerEverybody(WHOSE)

    // 3. Check: ten sold at the pier’s prices, and a friend each for Monday
    expect(shown().save.cash - before).toBe(10 * PRICE)
    expect(inTheBox(shown().save)).toBe(0)
    expect(shown().save.friends).toHaveLength(people)
  })

  it('can be left to Hilda, who lives there', () => {
    // 1. Set up: a Wednesday, with somebody asking
    const { shown } = openLane()

    // 2. Do one thing: leave it to her
    press('Leave it to Hilda')

    // 3. Check: the day is over, and something sold
    expect(heading()).toMatch(/in the tin\.$/)
    expect(shown().save.lastStall).toBe(31)
  })

  it('says it is next Wednesday that anything left is for', () => {
    // 1. Set up: a day when nobody wanted anything
    // 2. Do one thing: read what it says, and what it says on the pier
    const words = [31, 34].map(day => unsold(day).words)

    // 3. Check: each has its own day
    expect(words).toEqual(['It all goes back in the box for next Wednesday.', 'It all goes back in the box for next Saturday.'])
  })
})
