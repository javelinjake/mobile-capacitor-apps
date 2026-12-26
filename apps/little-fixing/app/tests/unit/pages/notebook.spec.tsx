import type { Printer, Save } from '@ld/little-fixing-core'
import type { AppPage } from '@/game/pages'
import { findQuest, PATS_VAN, village } from '@ld/little-fixing-core'
import { act, cleanup, fireEvent, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { standInCanvas } from '../canvas'
import { LANE, railcarSave } from '../down-the-line'
import { openPage } from '../page'
import { questsAnswered, readyFor } from '../side-quests'

beforeEach(() => {
  standInCanvas()
  vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue('data:image/png;base64,')
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

const NOTEBOOK: AppPage = { kind: 'notebook' }
const MARK = 'You’re on this one'
const JOB: Printer['job'] = { part: 'gate-handle', plastic: 'ASA', left: 60, takes: 60 }
/** Everybody had something mended this morning, and nobody asks again for three days. */
const ALL_MENDED_TODAY = Object.fromEntries(village.parts.map(({ who }) => [who, 2]))

const rowOf = (title: string) => within(screen.getByRole('heading', { name: title }).closest('li')!)

/** The Orders tab, with these orders in the box. */
function openOrders(save: Partial<Save>) {
  openPage(NOTEBOOK, { save })
  fireEvent.click(screen.getByRole('radio', { name: 'Orders' }))
}

describe('the people in the notebook', () => {
  it('have what they want, their own clue, and the next step', () => {
    // 1. Set up: Len and Bex have asked, and only Bex’s handle is measured
    openPage(NOTEBOOK, { save: { asked: ['gate-handle', 'radio-knob'], measured: ['gate-handle'] } })

    // 2. Do one thing: read their rows
    const [bex, len] = [rowOf('Bex: gate handle'), rowOf('Len: radio knob')]

    // 3. Check: one is to print and the other is to measure, in the words of the line at the bottom
    bex.getByText('Print the handle')
    len.getByText('On the kitchen windowsill, sun on it all day')
    len.getByText(/^Measure the radio, /)
  })

  it('have what you said not now to written under them, for whenever you like', () => {
    // 1. Set up: Sunita turned down twice and Arthur once, and the same morning with nobody turned down
    const left = { 'hello': { step: 0, day: 30, nos: 1 }, 'wobbly-table': { step: 0, day: 24, nos: 2 } }
    const words = [left, {}].map((quests) => {
      openPage(NOTEBOOK, { save: { day: 32, quests } })
      const said = screen.queryByText(/^For another day/)?.textContent
      cleanup()
      return said
    })

    // 2. Do one thing: read that line in each
    const [some, none] = words

    // 3. Check: both by name, the one who has waited longest first, and no line at all when there is nobody
    expect(some).toBe('For another day: The wobbly table with Sunita, HELLO with Arthur.')
    expect(none).toBeUndefined()
  })

  it('are followed when you press Show me, and the notebook closes', () => {
    // 1. Set up: two jobs, and the footprints lead to the first
    const { shown } = openPage(NOTEBOOK, { save: { asked: ['gate-handle', 'radio-knob'], measured: ['gate-handle', 'radio-knob'] } })
    const before = shown().goal

    // 2. Do one thing: ask to be shown the second
    fireEvent.click(screen.getByRole('button', { name: 'Show me: Len: radio knob' }))

    // 3. Check: the game leads to that one now, and there is no page in the way
    expect([before, shown().goal]).toEqual(['Print the handle', 'Print the knob'])
    expect(shown().page).toBeNull()
  })

  it('are marked when they are the one you are on', () => {
    // 1. Set up: the first of two is marked, and you ask to be shown the second
    const { session } = openPage(NOTEBOOK, { save: { asked: ['gate-handle', 'radio-knob'], measured: ['gate-handle', 'radio-knob'] } })
    rowOf('Bex: gate handle').getByText(MARK)
    fireEvent.click(screen.getByRole('button', { name: 'Show me: Len: radio knob' }))

    // 2. Do one thing: open the notebook again
    act(() => session.open(NOTEBOOK))

    // 3. Check: the second is marked now, and only the second
    rowOf('Len: radio knob').getByText(MARK)
    expect(screen.getAllByText(MARK)).toHaveLength(1)
  })

  it('can be let go of again, and then nothing leads you anywhere', () => {
    // 1. Set up: out of the gate, with two jobs, and you asked to be shown the second
    const fitted = { 'gate-handle': { day: 1, plastic: 'ASA' as const, pieces: 1 } }
    const { session, shown } = openPage(NOTEBOOK, { save: { day: 2, fitted, asked: ['letterbox-flap', 'radio-knob'], lastFitted: ALL_MENDED_TODAY } })
    fireEvent.click(screen.getByRole('button', { name: 'Show me: Len: radio knob' }))
    expect(shown().following).toBe('radio-knob')

    // 2. Do one thing: open the notebook again, and press Stop
    act(() => session.open(NOTEBOOK))
    fireEvent.click(screen.getByRole('button', { name: 'Stop showing me: Len: radio knob' }))

    // 3. Check: the page has gone, and the line only counts them
    expect(shown().page).toBeNull()
    expect(shown().following).toBeNull()
    expect(shown().goal).toBe('2 things to mend')
    expect(session.footprints).toEqual([])
  })

  it('are none of them marked when the next thing to do is the same for all of them', () => {
    // 1. Set up: two jobs measured, no plastic, enough for a spool, and the footprints lead to Pat
    const { shown } = openPage(NOTEBOOK, { save: { asked: ['gate-handle', 'radio-knob'], measured: ['gate-handle', 'radio-knob'], open: ['home', 'street'], cash: 60, spools: { PLA: 0, PETG: 0, TPU: 0, ASA: 0, Nylon: 0 } } })

    // 2. Do one thing: read the two rows
    const rows = [rowOf('Bex: gate handle'), rowOf('Len: radio knob')]

    // 3. Check: both say what the line at the bottom says, and neither says it is the one
    for (const row of rows)
      row.getByText(shown().goal)
    expect(shown().goal).toBe('You’re out of plastic. Pat sells it')
    expect(screen.queryByText(MARK)).toBeNull()
  })

  it('have a time to be ready by, and nowhere to walk to, while it prints', () => {
    // 1. Set up: 9 in the morning, and an hour of printing left
    openPage(NOTEBOOK, { save: {
      minute: 540,
      asked: ['gate-handle'],
      measured: ['gate-handle'],
      printers: [{ id: 'printer-1', kind: 'small', job: JOB }],
    } })

    // 2. Do one thing: read the row
    const bex = rowOf('Bex: gate handle')

    // 3. Check: it says when, and there is no Show me
    bex.getByText('Printing the handle, ready at 10:00am')
    expect(bex.queryByRole('button')).toBeNull()
  })

  it('say what you used when it has cracked', () => {
    // 1. Set up: the handle was printed in PLA, and it has cracked
    openPage(NOTEBOOK, { save: {
      asked: ['gate-handle'],
      measured: ['gate-handle'],
      fitted: { 'gate-handle': { day: 1, plastic: 'PLA', pieces: 1 } },
    } })

    // 2. Do one thing: read the row
    const bex = rowOf('Bex: gate handle')

    // 3. Check: it names the plastic, and leads you to print another
    bex.getByText('You used PLA. It’s cracked.')
    bex.getByRole('button')
  })

  it('say that what is in works, when you are only doing it again to do it better', () => {
    // 1. Set up: Bex’s gate handle works, and you have put it back in the notebook yourself
    openPage(NOTEBOOK, { save: {
      asked: ['gate-handle'],
      found: ['gate-handle'],
      measured: ['gate-handle'],
      fitted: { 'gate-handle': { day: 1, plastic: 'PETG', pieces: 1 } },
      cracks: [{ part: 'gate-handle', day: 40, since: 1 }],
    } })

    // 2. Do one thing: read the row
    const bex = rowOf('Bex: gate handle')

    // 3. Check: nothing about it being broken
    bex.getByText('What’s in there works. You’d like to do it better.')
    expect(bex.queryByText(/cracked/)).toBeNull()
  })

  it('do not include Ida until you have met', () => {
    // 1. Set up: the note under the works door has asked for the focus knob
    openPage(NOTEBOOK, { save: { hasTicket: true, asked: ['telescope-focus-knob'] } })
    const before = screen.getByRole('heading', { name: /telescope focus knob/ }).textContent
    cleanup()

    // 2. Do one thing: the same after you have met
    openPage(NOTEBOOK, { save: { hasTicket: true, asked: ['telescope-focus-knob'], seen: ['meeting-ida'] } })

    // 3. Check: a note first, and her name only now
    expect(before).toBe('A note: telescope focus knob')
    screen.getByRole('heading', { name: 'Ida: telescope focus knob' })
  })

  it('have the side quests in a list of their own under the jobs, with what to do next in a line', () => {
    // 1. Set up: a radio to mend, and two side quests on the go: one to look at, and one to print something for
    const quests = { 'wobbly-table': { step: 1, day: 2 }, 'missing-knight': { step: 3, day: 1, answer: 'cat' } }
    openPage(NOTEBOOK, { save: { day: 6, asked: ['radio-knob', 'chess-knight'], measured: ['chess-knight'], open: village.areas.map(({ id }) => id), quests } })

    // 2. Do one thing: read the page
    const own = within(screen.getByRole('region', { name: 'Side quests' }))
    const jobs = within(screen.getByRole('list', { name: 'People' }))

    // 3. Check: the oldest first, each with its next step, and the knight is not up there with the repairs as well
    expect(own.getAllByRole('heading', { level: 3 }).map(({ textContent }) => textContent)).toEqual(['Dev: The missing knight', 'Sunita: The wobbly table'])
    own.getByText('Print the knight')
    own.getByText('Lean on the corner table, in The Chipped Mug')
    expect(jobs.getAllByRole('heading').map(({ textContent }) => textContent)).toEqual(['Len: radio knob'])
  })

  it('lead you to a side quest when you press Show me, for as long as there is something to do in it', () => {
    // 1. Set up: Sunita’s table, half done, and nothing leading anywhere else
    const { shown, session } = openPage(NOTEBOOK, { save: readyFor(findQuest(village, 'wobbly-table')!, 1), here: { room: 'street', at: { x: 20, y: 13 }, facing: 'down' } })
    const before = session.footprints.length

    // 2. Do one thing: ask to be shown it
    fireEvent.click(screen.getByRole('button', { name: 'Show me: Sunita: The wobbly table' }))

    // 3. Check: the line at the bottom is about the table, and there are footprints to it
    expect(before).toBe(0)
    expect(shown().goal).toBe('Lean on the corner table, in The Chipped Mug')
    expect(session.footprints.length).toBeGreaterThan(0)
  })

  it('end with who else wants you, or that nobody does', () => {
    // 1. Set up: the first morning, when Bex has something to ask
    openPage(NOTEBOOK)
    screen.getByText('Bex is after a word.')
    cleanup()

    // 2. Do one thing: the same, once Bex has asked. The gate is shut, so there is nobody else to get to
    openPage(NOTEBOOK, { save: { asked: ['gate-handle'] } })

    // 3. Check: nobody else
    screen.getByText('Nobody else needs you today.')
  })

  it('say which end of the line somebody is at, when they are an hour away', () => {
    // 1. Set up: everybody has something to ask, at both ends. First from your bedroom, and then in the lane
    openPage(NOTEBOOK, { save: railcarSave(1) })
    const atHome = screen.getByText(/after a word/).textContent
    cleanup()

    // 2. Do one thing: open it down there instead
    openPage(NOTEBOOK, { save: railcarSave(1), here: LANE })
    const there = screen.getByText(/after a word/).textContent

    // 3. Check: the village is named from home, and goes without saying once you are in it
    expect(atHome).toContain('Hilda, Cyril and Bea are after a word at Much Rattling.')
    expect(there).toMatch(/^Hilda, Cyril and Bea are after a word\. .* are after a word at home\./)
  })

  it('leave a note, when nobody is there to tell you about it', () => {
    // 1. Set up: October, the works are open, Pat’s van is old news, and somebody has pushed a note under the door at the back
    const today = 36
    const drawers = { 'pattern-drawer-pulls': { day: today, plastic: 'PETG', pieces: 1 } } as const
    const mended = Object.fromEntries(Object.keys(ALL_MENDED_TODAY).filter(who => who !== 'Ida').map(who => [who, today]))
    const save: Partial<Save> = { day: today, hasTicket: true, open: ['home', 'street', 'works'], fitted: drawers, lastFitted: mended, seen: [PATS_VAN], quests: questsAnswered(0) }

    // 2. Do one thing: open the notebook
    openPage(NOTEBOOK, { save })

    // 3. Check: it says where, and not that nobody needs you
    screen.getByText('There’s something at Unit 4.')
    expect(screen.queryByText(/^Nobody/)).toBeNull()
  })

  it('say when somebody has gone on ahead of you', () => {
    // 1. Set up: the small door on to the hill has just been opened, and nobody has anything to ask
    const save: Partial<Save> = { day: 2, hasTicket: true, open: ['home', 'street', 'works', 'observatory'], fitted: { 'telescope-focus-knob': { day: 2, plastic: 'PETG', pieces: 1 } }, lastFitted: ALL_MENDED_TODAY, seen: ['pat-knew', PATS_VAN] }

    // 2. Do one thing: open the notebook
    const { shown } = openPage(NOTEBOOK, { save })

    // 3. Check: the same as the line at the bottom, and not that nobody needs you
    screen.getByText(`${shown().goal}.`)
    expect(shown().goal).toBe('The small door’s open. It goes up the hill')
    expect(screen.queryByText(/^Nobody/)).toBeNull()
  })
})

describe('the notebook with no jobs in it', () => {
  it('says nobody needs you, or that it is not written down', () => {
    // 1. Set up: the first morning, with Bex waiting to ask
    openPage(NOTEBOOK)
    screen.getByText('Nothing written down yet.')
    cleanup()

    // 2. Do one thing: a day when everybody has just had something mended
    openPage(NOTEBOOK, { save: { day: 2, lastFitted: ALL_MENDED_TODAY } })

    // 3. Check: it says so, once
    screen.getByText('Nobody needs you today. It’s a very clean page.')
    expect(screen.queryByText('Nobody else needs you today.')).toBeNull()
  })

  it('says how to fill it, for as long as there is anything broken to find', () => {
    // 1. Set up: out of the gate, with everything else still broken
    const fitted = { 'gate-handle': { day: 1, plastic: 'ASA' as const, pieces: 1 } }

    // 2. Do one thing: open it on a day when nobody is ready to ask, and on one when they are
    openPage(NOTEBOOK, { save: { day: 2, fitted, lastFitted: ALL_MENDED_TODAY } })
    screen.getByText('Nobody needs you today. Look at anything broken, and it goes in here.')
    cleanup()
    openPage(NOTEBOOK, { save: { day: 2, fitted, open: ['home', 'street'] } })

    // 3. Check: both times
    screen.getByText('Nothing written down today. Look at anything broken, and it goes in here.')
  })
})

describe('the orders in the notebook', () => {
  const ORDERS = [
    { id: 'order-1', item: 'digger-wheel', price: 14, note: 0 },
    { id: 'order-2', item: 'cable-clips', price: 9, note: 5 },
    { id: 'order-3', item: 'radio-knob', price: 11, note: 3 },
  ]

  it('say who from, how far each has got, and what they come to', () => {
    // 1. Set up: one packed, one printing until 10, and one not started
    openOrders({
      minute: 540,
      orders: ORDERS,
      nextOrder: 4,
      carrying: [{ part: 'cable-clips', plastic: 'PLA', for: 'order-2' }],
      printers: [{ id: 'printer-1', kind: 'small', job: { part: 'radio-knob', plastic: 'ASA', left: 60, takes: 60, for: 'order-3' } }],
    })

    // 2. Do one thing: read the names from top to bottom
    const names = within(screen.getByRole('list', { name: 'Orders' })).getAllByRole('heading').map(({ textContent }) => textContent)

    // 3. Check: nearest to paid for is first, and £34 is 14, 9 and 11
    expect(names).toEqual(['Cable clips', 'Radio knob', 'Digger wheel'])
    rowOf('Cable clips').getByText('A school in Wigan: “Thirty children would like to know how you did it.”')
    rowOf('Cable clips').getByText('Packed. Take it to Pat')
    rowOf('Radio knob').getByText('On printer 1, ready at 10:00am')
    rowOf('Digger wheel').getByText('Not started. Print it in your room')
    screen.getByText('They wait as long as it takes. £34 if you post them all.')
  })

  it('send you to wherever your printers are now', () => {
    // 1. Set up: you work in the garage
    openOrders({ orders: ORDERS, nextOrder: 4, place: 'garage' })

    // 2. Do one thing: read a row that is not started
    const digger = rowOf('Digger wheel')

    // 3. Check: the garage, not your room
    digger.getByText('Not started. Print it in the garage')
  })

  it('show the first dozen, and all of them when you ask', () => {
    // 1. Set up: 30 orders
    openOrders({ nextOrder: 31, orders: Array.from({ length: 30 }, (_, index) => ({ id: `order-${index + 1}`, item: 'digger-wheel', price: 10, note: index })) })
    const before = screen.getAllByRole('heading', { name: 'Digger wheel' }).length

    // 2. Do one thing: show the rest
    fireEvent.click(screen.getByRole('button', { name: 'Show all 30' }))

    // 3. Check: 12, then 30, and the money was for all 30 either way
    expect([before, screen.getAllByRole('heading', { name: 'Digger wheel' }).length]).toEqual([12, 30])
    screen.getByText('They wait as long as it takes. £300 if you post them all.')
  })

  it('put you on the first new one when you ask for the rest, because the button has gone', () => {
    // 1. Set up: 14 orders, each for a different price so they can be told apart, and the button in use
    openOrders({ nextOrder: 15, orders: Array.from({ length: 14 }, (_, index) => ({ id: `order-${index + 1}`, item: 'digger-wheel', price: 101 + index, note: index })) })
    const more = screen.getByRole('button', { name: 'Show all 14' })
    more.focus()

    // 2. Do one thing: press it
    fireEvent.click(more)

    // 3. Check: on the thirteenth of them, not back at the top of the page
    const rows = within(screen.getByRole('list', { name: 'Orders' })).getAllByRole('listitem')
    expect(rows.indexOf(document.activeElement as HTMLElement)).toBe(12)
  })

  it('know an empty box that has never had one from a box that is empty now', () => {
    // 1. Set up: a new game
    openOrders({})
    screen.getByText(/^No orders yet\./)
    cleanup()

    // 2. Do one thing: the same once you have posted some
    openOrders({ nextOrder: 9 })

    // 3. Check: none waiting
    screen.getByText(/^No orders waiting\./)
  })
})
