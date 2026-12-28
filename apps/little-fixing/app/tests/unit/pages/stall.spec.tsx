import type { CustomerKind, Save, Talker } from '@ld/little-fixing-core'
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
/** The first Saturday with the stall out in the evening when the first person at it, with this in the box, is somebody like this. */
function saturdayWhen(isRight: (talker: Talker) => boolean, stock: Save['stock'] = { 'dragon-eggs': 1 }): number {
  const { save } = gameWith({ ...SATURDAY, stock }).getShown()
  return Array.from({ length: 50 }, (_, week) => 6 + week * 7).find(day => !isStallEarly({ ...save, day }) && isRight(stallDay(village, { ...save, day }).talkers[0]!))!
}

const button = (name: string | RegExp) => screen.getByRole<HTMLButtonElement>('button', { name })
const press = (name: string | RegExp) => fireEvent.click(button(name))
const KEEP = /^Keep to/
const WHOSE = 'Whose it was'
/** What each kind of customer came to hear. */
const ANSWER: Record<CustomerKind, string | RegExp> = { neighbour: WHOSE, bargain: /^Call it/, collector: KEEP, unsure: 'How it works' }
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
    // 1. Set up: ten sets of vent clips, and everybody but the last told what each of them came to hear
    const { shown } = openStall({ 'vent-clips': 10 })
    const { talkers } = stallDay(village, shown().save)
    for (const { kind } of talkers.slice(0, -1)) {
      press(ANSWER[kind])
      press(NEXT)
    }
    const before = shown().save

    // 2. Do one thing: answer the last one
    press(ANSWER[talkers.at(-1)!.kind])

    // 3. Check: nothing until then, and then all ten paid for, with a fifth off for anybody who asked the price, and a friend for whoever asked whose they were
    button('Add it all up')
    const cheap = talkers.filter(({ kind }) => kind === 'bargain').reduce((sum, { others }) => sum + 1 + others.length, 0)
    expect([before.cash, inTheBox(before)]).toEqual([100, 10])
    expect(shown().save.cash).toBe(100 + (10 - cheap) * PRICE + cheap * Math.round(PRICE * 0.8))
    expect(inTheBox(shown().save)).toBe(0)
    expect(shown().save.friends).toHaveLength(talkers.filter(({ kind }) => kind === 'neighbour').length)
  })

  it('adds the evening up, a line for each person and one for the rest', () => {
    // 1. Set up: fourteen sets of vent clips, which is more than anybody could talk their way through
    const { shown } = openStall({ 'vent-clips': 14 })
    const people = howMany()

    // 2. Do one thing: see the evening through
    answerEverybody(WHOSE)

    // 3. Check: the total is what you were paid, there is a line for everybody and one for the rest, and packing up does not pay you again
    const { cash } = shown().save
    expect(heading()).toBe(`£${cash - 100} in the tin.`)
    expect(lines()).toHaveLength(people + 1)
    expect(lines().at(-1)).toMatch(/^\d+ more, while you talked£\d+$/)
    press('Pack up')
    expect(shown().page).toBeNull()
    expect(shown().save.cash).toBe(cash)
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
    // 1. Set up: fourteen sets of vent clips, and nobody answered yet
    const { shown } = openStall({ 'vent-clips': 14 })
    const openedWith = shown().save

    // 2. Do one thing: leave it to Bex
    press('Leave it to Bex')

    // 3. Check: the evening is over, everything that sold is at the ticket price, and whoever wanted something off has put it back
    const { talkers } = stallDay(village, openedWith)
    expect(lines().slice(0, -1)).toEqual(talkers.map(({ kind }) => `Vent clips${kind === 'bargain' ? 'not sold' : `£${PRICE}`}`))
    expect(heading()).toBe(`£${shown().save.cash - 100} in the tin.`)
    expect(shown().save.lastStall).toBe(6)
  })

  it('lets them put it back, and it is still yours', () => {
    // 1. Set up: a Saturday when the only person wants something off a box of dragon eggs
    const { shown } = openStall({ 'dragon-eggs': 1 }, { day: saturdayWhen(({ kind }) => kind === 'bargain') })

    // 2. Do one thing: keep to the ticket
    press(`Keep to £${EGGS}`)

    // 3. Check: it goes back, nobody has paid, and it is in the box for next week
    screen.getByText('It goes back on the table.')
    press(NEXT)
    expect(heading()).toBe('Nobody, tonight.')
    expect([shown().save.cash, shown().save.stock]).toEqual([100, { 'dragon-eggs': 1 }])
  })

  it('sells two at a fifth off to somebody who was after a bargain', () => {
    // 1. Set up: a Saturday when the first person has looked at the ticket before the dragon eggs, and there are two boxes
    const stock = { 'dragon-eggs': 2 }
    const { shown } = openStall(stock, { day: saturdayWhen(({ kind }) => kind === 'bargain', stock) })

    // 2. Do one thing: call it £19, which is a fifth off £24 in whole pounds
    press('Call it £19')

    // 3. Check: both of them sold, for twice that
    screen.getByText('Two sold, for £38.')
    expect(EGGS).toBe(24)
    expect([shown().save.cash, shown().save.stock]).toEqual([138, {}])
  })

  it('has one answer that brings in whoever was watching, for somebody who is not sure what it is', () => {
    // 1. Set up: a Saturday when the first of them is holding a box of dragon eggs the wrong way up, with three to sell
    const stock = { 'dragon-eggs': 3 }
    const { shown } = openStall(stock, { day: saturdayWhen(({ kind }) => kind === 'unsure', stock) })

    // 2. Do one thing: show how they work
    press('How it works')

    // 3. Check: all three gone, at the ticket price
    screen.getByText('Three sold, for £72. There was nearly a queue.')
    expect(shown().save.cash).toBe(172)
  })

  it('lets you choose what goes on the table, and remembers what you kept back', () => {
    // 1. Set up: two sorts of thing in the box, and the page that asks
    const { session, shown } = openStall({ 'vent-clips': 2, 'dragon-eggs': 1 })
    const asked = heading()
    const before = screen.getByRole('img').getAttribute('aria-label')

    // 2. Do one thing: keep the dragon eggs
    press(/^Dragon eggs/)

    // 3. Check: they are off the table in the picture, nobody picks them up, and next time they are still kept
    const after = screen.getByRole('img').getAttribute('aria-label')
    expect(asked).toBe('What’s going out?')
    expect(before).toMatch(/Dragon eggs, Vent clips \(2\)$/)
    expect(after).toMatch(/On the table: Vent clips \(2\)$/)
    press('Open up')
    answerEverybody(KEEP)
    expect(shown().save.stock['dragon-eggs']).toBe(1)
    act(() => session.closePage())
    expect(shown().save.keptBack).toEqual(['dragon-eggs'])
  })

  it('asks before it sells the only thing in the box, when that might be a present', () => {
    // 1. Set up: one bee in the box and nothing else, with everybody still to give something to
    const { shown } = openStall({ 'bee in silk': 1 })
    const asked = [heading(), screen.queryByText(/^Is any of it a present\?/) !== null]

    // 2. Do one thing: keep it
    press(/^Bee, silk/)

    // 3. Check: you were asked, it is still in the box, and the stall will not open on nothing
    expect(asked).toEqual(['What’s going out?', true])
    expect([shown().save.stock, shown().save.keptBack]).toEqual([{ 'bee in silk': 1 }, ['bee in silk']])
    expect(button('Open up').disabled).toBe(true)
  })

  it('will not open with nothing on the table', () => {
    // 1. Set up: two sorts of thing in the box
    openStall({ 'vent-clips': 2, 'dragon-eggs': 1 })

    // 2. Do one thing: keep both of them
    press(/^Dragon eggs/)
    press(/^Vent clips/)

    // 3. Check: it says so, and there is no opening up until something is out
    screen.getByText(/^One thing, at least/)
    expect(button('Open up').disabled).toBe(true)
  })

  it('cannot tell a story about something that was never anybody’s', () => {
    // 1. Set up: cable clips, which are only ever made to sell
    // 2. Do one thing: open the stall
    openStall({ 'cable-clips': 1 })

    // 3. Check: the answer is where it always is, and says why not
    expect(button('Nobody’s yet').disabled).toBe(true)
    expect(screen.queryByRole('button', { name: WHOSE })).toBeNull()
  })

  it('says what is on the table, and takes things off it as they go', () => {
    // 1. Set up: nine sets of vent clips on the table and one in somebody’s hand
    const { shown } = openStall({ 'vent-clips': 10 })
    const before = screen.getByRole('img').getAttribute('aria-label')

    // 2. Do one thing: see the evening through
    answerEverybody(WHOSE)

    // 3. Check: nine to begin with, and at the end only what is still in the box
    const left = inTheBox(shown().save)
    const words = left === 0 ? 'nothing left' : `Vent clips${left > 1 ? ` (${left})` : ''}`
    expect(before).toBe('Your stall on the pier with the lights on. On the table: Vent clips (9)')
    expect(screen.getByRole('img').getAttribute('aria-label')).toBe(`Your stall on the pier with the lights on. On the table: ${words}`)
  })

  it('names the finish a thing is in, while they hold it up and when it has sold', () => {
    // 1. Set up: one box of dragon eggs in silk, on a Saturday when whoever stops will pay what is on the ticket
    const stock = { 'dragon-eggs in silk': 1 }
    openStall(stock, { day: saturdayWhen(({ kind }) => kind === 'collector', stock) })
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
    const said = copies.map(copy => asking(customer, copy).says)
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

    // 2. Do one thing: see everybody
    answerEverybody(WHOSE)

    // 3. Check: something sold, out of the same box, and it is seen to for the day
    expect(people).toBeGreaterThan(2)
    expect(shown().save.cash).toBeGreaterThan(before)
    expect(inTheBox(shown().save)).toBeLessThan(10)
    expect(shown().save.lastStall).toBe(31)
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
