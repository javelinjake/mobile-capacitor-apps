import type { Save } from '@ld/little-fixing-core'
import type { Hold } from '@/features/buttons/WalkPad'
import { apart, daysOnThePage, houseParts, newSave, PATS_VAN, scenes, village, whatsOn } from '@ld/little-fixing-core'
import { act, cleanup, fireEvent, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { pressArrow } from '@/features/buttons/page-arrows'
import { dayWords } from '@/features/notebook/day-words'
import { standInCanvas } from '../canvas'
import { openPage } from '../page'
import { questsAnswered } from '../side-quests'

beforeEach(() => {
  standInCanvas()
  vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue('data:image/png;base64,')
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

const mended = (day: number, ...parts: string[]): Save['fitted'] => Object.fromEntries(parts.map(id => [id, { day, plastic: 'PLA', pieces: 1 }]))
/** Out of the gate on Tuesday, with nobody after a word. */
const TUESDAY: Partial<Save> = { day: 2, open: ['home', 'street'], fitted: mended(1, 'gate-handle'), lastFitted: Object.fromEntries(village.parts.map(({ who }) => [who, 2])) }

const KERB_DAY = 'Kerb day. People leave what’s broken outside, for anybody who wants it.'

/** The notebook, open at the calendar. */
function openCalendar(save: Partial<Save> = {}) {
  const game = openPage({ kind: 'notebook' }, { save })
  fireEvent.click(screen.getByRole('radio', { name: 'Days' }))
  return game
}
const days = () => within(screen.getByRole('group', { name: 'Days' })).getAllByRole<HTMLInputElement>('radio')
const chosen = () => days().find(({ checked }) => checked)!.getAttribute('aria-label')!
const choose = (name: RegExp) => fireEvent.click(screen.getByRole('radio', { name }))
/** What the page says about the day you are looking at: its name, and then a line for each thing. */
function read(): string[] {
  const title = screen.getAllByRole('heading', { level: 2 }).at(-1)!
  return [...title.parentElement!.children].map(({ textContent }) => textContent)
}
const pressKey = (key: string) => act(async () => void fireEvent.keyDown(document.activeElement!, { key }))

describe('the calendar in the notebook', () => {
  it('opens on today, with this month and the next, and something true about the very first morning', () => {
    // 1. Set up: a new game, with nothing done in it
    // 2. Do one thing: open the calendar
    openCalendar()

    // 3. Check: two rows of seven, today chosen, who is after a word, and what is next
    expect(days()).toHaveLength(14)
    expect(chosen()).toBe('Monday in May, today')
    expect(read()).toEqual(['Today, a dry Monday in May', 'Bex is after a word.', 'Next is kerb day, on Wednesday.'])
  })

  it('says what it is like outside today, in words', () => {
    // 1. Set up: August’s Monday, which is a bank holiday, so it rains
    openCalendar({ ...TUESDAY, day: 22 })

    // 2. Do one thing: read today
    const [title] = read()

    // 3. Check: the day, the month and the rain, with no picture needed
    expect(title).toBe('Today, a wet Monday in August')
  })

  it('reads out the day you tap, with where a big day is and when', () => {
    // 1. Set up: Tuesday in the first week
    openCalendar(TUESDAY)

    // 2. Do one thing: tap Saturday
    choose(/^Saturday in May/)

    // 3. Check: Mending Morning, and who to see about the harbour
    expect(chosen()).toBe('Saturday in May, 2 things on it')
    expect(read()).toEqual(['Saturday', 'Mending Morning. The high street, 9:00am to 12:00pm.', 'The first day the harbour can open. See Len about it.'])
  })

  it('goes from day to day with the arrow keys, and stops at the ends', async () => {
    // 1. Set up: Tuesday chosen, with the keyboard on it
    openCalendar(TUESDAY)
    days()[1]!.focus()

    // 2. Do one thing: down a month, right, up a month, and then left four times
    const seen: string[] = []
    const isOnIt: boolean[] = []
    for (const key of ['ArrowDown', 'ArrowRight', 'ArrowUp', 'ArrowLeft', 'ArrowLeft', 'ArrowLeft', 'ArrowLeft']) {
      await pressKey(key)
      seen.push(chosen().split(',')[0]!)
      isOnIt.push(days().find(({ checked }) => checked) === document.activeElement)
    }
    // The browser would go round to the other end of the row by itself.
    const isLeftToTheBrowser = fireEvent.keyDown(document.activeElement!, { key: 'ArrowLeft' })

    // 3. Check: each one in turn with the keyboard on it, and Monday is as far as it goes
    expect(isOnIt).toEqual(seen.map(() => true))
    expect(isLeftToTheBrowser).toBe(false)
    expect(seen).toEqual(['Tuesday in June', 'Wednesday in June', 'Wednesday in May', 'Tuesday in May', 'Monday in May', 'Monday in May', 'Monday in May'])
  })

  it('goes from day to day with the arrows on the handheld as well', () => {
    // 1. Set up: Tuesday chosen, and the page as the handheld has it
    const { container } = openCalendar(TUESDAY)
    const press = (direction: Parameters<Hold>[1]) => act(() => pressArrow(container, direction!))

    // 2. Do one thing: press right, and then down
    press('right')
    press('down')

    // 3. Check: Wednesday, and a month on, which is kerb day like any other
    expect(chosen()).toBe('Wednesday in June, 1 thing on it')
  })

  it('looks back at a day with what you mended on it', () => {
    // 1. Set up: Wednesday, with one thing mended on Monday, none on Tuesday and four on Wednesday
    openCalendar({ ...TUESDAY, day: 3, fitted: { ...TUESDAY.fitted, ...mended(3, 'shelf-pegs', 'radio-knob', 'cup-hooks', 'missing-f') } })

    // 2. Do one thing: read all three
    const words = [/^Monday in May/, /^Tuesday in May/, /^Wednesday in May/].map((day) => {
      choose(day)
      return read()
    })

    // 3. Check: the gate handle, a kind word for nothing, and only the first of a long list
    expect(words[0]).toEqual(['Monday', 'You mended the gate handle.'])
    expect(words[1]).toEqual(['Tuesday', 'Nothing written down. Some days are like that.'])
    expect(words[2]).toContain('You mended the shelf pegs, the radio knob and 2 more.')
  })

  it('has the side quests you are in the middle of, and what you made for one, apart from anything you mended', () => {
    // 1. Set up: the owl box under way since yesterday, when the plastic bird went up and the shelf pegs went in as well
    const { 'owl-box': _owls, ...over } = questsAnswered(1)
    openCalendar({ ...TUESDAY, day: 31, hasTicket: true, open: village.areas.map(({ id }) => id), lastFitted: Object.fromEntries(village.parts.map(({ who }) => [who, 31])), fitted: { ...mended(1, ...village.parts.map(({ id }) => id)), ...mended(30, 'shelf-pegs', 'decoy-bird') }, quests: { ...over, 'owl-box': { step: 1, day: 30 } } })
    const today = read()

    // 2. Do one thing: look back at yesterday
    choose(/^Tuesday in September/)
    const yesterday = read()

    // 3. Check: it is a side quest going on, and the bird was made and not mended
    expect(today).toContain('1 side quest going on: The owl box.')
    expect(yesterday).toContain('You mended the shelf pegs.')
    expect(yesterday).toContain('The gull: you made the plastic bird.')
  })

  it('says it will all keep, and not that nobody needs you, once you have told somebody “Not now”', () => {
    // 1. Set up: nothing in the notebook, nothing wrong at home and nobody with a repair. Sunita has been told her table can wait, and Dev has a chessboard
    const { 'missing-knight': _knight, ...over } = questsAnswered(1)
    openCalendar({ ...TUESDAY, day: 9, quests: { ...over, 'wobbly-table': { step: 0, day: 9 } }, open: village.areas.map(({ id }) => id), hasTicket: true, fitted: mended(1, ...[...village.parts, ...houseParts(village)].map(({ id }) => id)), seen: scenes.map(({ id }) => id) })

    // 2. Do one thing: read today
    const words = read()

    // 3. Check: Dev is after a word, and you could sleep in all the same
    expect(words).toContain('Dev is after a word.')
    expect(words.some(line => /^It’ll all keep until .+\. You could sleep in\.$/.test(line))).toBe(true)
    expect(words.join()).not.toContain('Nobody needs anything')
  })

  it('says what is next for a day with nothing on it, past the end of the page as well', () => {
    // 1. Set up: Tuesday in the first week, with nothing ever left out on a Wednesday
    openCalendar({ ...TUESDAY, apart: { ...newSave(1).apart, taken: apart.THINGS.map(({ id }) => id) } })

    // 2. Do one thing: read a Sunday in this month and a Sunday in the next
    const words = [/^Sunday in May/, /^Sunday in June/].map((day) => {
      choose(day)
      return read()
    })

    // 3. Check: the allotments are the morning after, and July has the fete
    expect(words.map(([title, , next]) => [title, next])).toEqual([
      ['Sunday', 'Next is the first day the allotments can open, on Monday in June.'],
      ['Sunday in June', 'Next is The Fete, on Saturday in July.'],
    ])
  })

  it('never says the same thing about two empty days next to each other, over or to come', () => {
    // 1. Set up: the last Sunday in May, with nothing done all week, and every day on the page
    const save = { ...newSave(1), ...TUESDAY, day: 7 }
    const days = daysOnThePage(save).filter(day => day !== save.day)

    // 2. Do one thing: read the first line of each empty one, and nothing for a day with something on
    const lines = days.map(day => whatsOn(village, save, day).length === 0 ? dayWords(save, day).lines[0]! : null)
    const [over, toCome] = [lines.filter((line, index) => line && days[index]! < save.day), lines.filter((line, index) => line && days[index]! > save.day)]

    // 3. Check: some of each, no two together the same, and a day to come never sounds as if it were over
    expect([over.length > 2, toCome.length > 3]).toEqual([true, true])
    expect(lines.filter((line, index) => line !== null && line === lines[index + 1])).toEqual([])
    expect(over.filter(line => toCome.includes(line))).toEqual([])
  })

  it('has the parcel, the market and the stall on their days, in words', () => {
    // 1. Set up: Thursday in September with every way open, the market lit, the stall up, two things in the box and filament on its way
    openCalendar({
      ...TUESDAY,
      day: 32,
      minute: 600,
      hasTicket: true,
      open: village.areas.map(({ id }) => id),
      fitted: mended(1, 'gate-handle', 'tram-lever', 'lantern-clips', 'stall-pegs'),
      stock: { 'vent-clips': 2 },
      deliveries: [{ id: 'one', day: 33, spools: { TPU: 3 } }],
    })

    // 2. Do one thing: read Friday and Saturday
    const words = [/^Friday in September/, /^Saturday in September/].map((day) => {
      choose(day)
      return read().slice(1)
    })

    // 3. Check: each says when, and the box is counted
    expect(words[0]).toEqual(['A parcel of filament, first thing.', 'The market’s on the quay from 4:00pm, so there’ll be another box.'])
    expect(words[1]).toEqual(expect.arrayContaining(['Your stall on the pier, 5:00pm to 10:00pm. 2 things in the box for it.']))
  })

  it('has your table in the lane on a Wednesday, apart from the stall on the pier, and says who did it with you', () => {
    // 1. Set up: a Monday and a Thursday in September with both of them yours, one thing in the box, and the table opened on the Wednesday between
    const both = (day: number): Partial<Save> => ({ ...TUESDAY, day, hasTicket: true, open: village.areas.map(({ id }) => id), fitted: mended(1, 'gate-handle', 'stall-pegs', 'ticket-machine-gear'), rewards: ['lane-stall'], stock: { 'vent-clips': 1 } })
    const wednesday = (save: Partial<Save>) => {
      openCalendar(save)
      choose(/^Wednesday in September/)
      const words = read().slice(1)
      cleanup()
      return words
    }

    // 2. Do one thing: read that Wednesday from before and from after
    const [before, after] = [wednesday(both(29)), wednesday({ ...both(32), lastStall: 31 })]

    // 3. Check: where, when and what for, with kerb day under it because there is time for both, and then that Hilda was there too
    expect(before).toEqual(['Your table at Much Rattling, 11:00am to 5:00pm. 1 thing in the box for it.', KERB_DAY])
    expect(after).toEqual(['You and Hilda did the table at Much Rattling.'])
  })

  it('has a parcel on the morning the slip said it would come', () => {
    // 1. Set up: Tuesday in May with £100, and Pat has told you about the van
    const { shown } = openPage({ kind: 'ordering' }, { save: { ...TUESDAY, minute: 600, cash: 100, seen: [PATS_VAN] } })

    // 2. Do one thing: order three PLA, and open the calendar on the game as it is now
    Array.from({ length: 3 }, () => fireEvent.click(screen.getByRole('button', { name: 'One more PLA' })))
    const order = screen.getByRole('button', { name: /^Order, / })
    const promised = order.textContent
    fireEvent.click(order)
    const { save } = shown()
    cleanup()
    openCalendar(save)

    // 3. Check: tomorrow on the button, tomorrow under today, and on Wednesday itself, which is kerb day as well.
    expect(promised).toMatch(/Comes tomorrow$/)
    expect(read()).toContain('Next is a parcel, tomorrow.')
    choose(/^Wednesday in May/)
    expect(read()).toEqual(['Wednesday', 'A parcel of filament, first thing.', KERB_DAY])
  })

  it('keeps a picture of a big day you went to, in the row of twelve months', () => {
    // 1. Set up: July, and you went to Mending Morning and missed The Long Table
    openCalendar({ ...TUESDAY, day: 15, bigDays: { 'mending-morning': { year: 1 } } })

    // 2. Do one thing: read the year
    const months = within(screen.getByRole('list', { name: 'The year' })).getAllByRole('listitem')

    // 3. Check: twelve, one picture, in May, and July is this month
    expect(months).toHaveLength(12)
    expect(months.filter(month => month.querySelector('img')).map(month => month.firstChild!.textContent)).toEqual(['May. You went to Mending Morning'])
    expect(months.filter(month => month.hasAttribute('aria-current')).map(month => month.firstChild!.textContent)).toEqual(['July, this month'])
  })
})
