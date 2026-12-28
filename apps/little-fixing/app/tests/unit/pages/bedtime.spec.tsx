import type { Save } from '@ld/little-fixing-core'
import { asksToday, told, village } from '@ld/little-fixing-core'
import { act, cleanup, fireEvent, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { LOOK_FIRST, mainButton } from '@/features/buttons/main-button'
import { boxOf } from '../box'
import { standInCanvas } from '../canvas'
import { openPage } from '../page'

beforeEach(() => {
  standInCanvas()
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }))
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

const QUARTER_TO_ELEVEN = 22 * 60 + 45
const openBedtime = (save: Partial<Save> = {}) => openPage({ kind: 'bedtime' }, { save: { day: 2, minute: QUARTER_TO_ELEVEN, ...save } })
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
const printing = (part: string, left: number): Save['printers'][number] => ({ id: 'printer-1', kind: 'small', job: { part, plastic: 'PETG', left, takes: left } })
const money = () => within(screen.getByRole('list', { name: 'Today’s money' })).getAllByRole('listitem').map(line => line.textContent)

describe('bedtime', () => {
  it('adds up what came in and what went out today', () => {
    // 1. Set up: a day with parcels, one paid repair, one done for nothing, and a spool bought
    const today: Save['today'] = [
      { what: 'bought', name: 'Spool of ASA', count: 1, money: -20 },
      { what: 'mended', count: 2, money: 23 },
      { what: 'posted', count: 4, money: 52 },
    ]

    // 2. Do one thing: go to bed
    openBedtime({ today })

    // 3. Check: what came in first, then what went out
    screen.getByRole('dialog', { name: 'That’s Tuesday done.' })
    expect(money()).toEqual(['4 parcels posted+£52', '2 things mended+£23', 'A spool of ASA−£20'])
  })

  it('has a kind word for a day when nothing was sold or bought', () => {
    // 1. Set up: nothing in the ledger, and nothing printing
    // 2. Do one thing: go to bed
    openBedtime({ today: [] })

    // 3. Check: no empty list, and no fuss
    screen.getByText('Nothing in and nothing out. Some days are for walking about.')
    screen.getByText('Nothing’s printing. It’ll be a quiet night.')
    expect(screen.queryByRole('list')).toBeNull()
  })

  it('says the lever will be ready when you wake, if it will', () => {
    // 1. Set up: the lever has two hours to go, and it is a quarter to eleven
    // 2. Do one thing: go to bed
    openBedtime({ asked: ['tram-lever'], printers: [printing('tram-lever', 120)] })

    // 3. Check: it is done long before seven
    screen.getByText('The lever will be ready when you wake.')
  })

  it('counts everything on a plate, and still names what somebody asked for', () => {
    // 1. Set up: a plate with the tram lever and two things out of a box on it, and two hours to go
    const on = [{ part: 'tram-lever' }, { part: 'cable-clips', for: 'box-1' }, { part: 'cable-clips', for: 'box-1' }].map((print, index) => ({ print: { ...print, plastic: 'PETG' as const }, x: 0, y: index, block: [4, 1, 1] as [number, number, number] }))

    // 2. Do one thing: go to bed
    openBedtime({ asked: ['tram-lever'], printers: [{ id: 'printer-1', kind: 'small', job: { ...on[0]!.print, left: 120, takes: 180, plate: on } }] })

    // 3. Check: the lever by name, and the other two counted
    screen.getByText('The lever and 2 others will be ready when you wake.')
  })

  it('says what time it will be done, if that is after seven', () => {
    // 1. Set up: the lever has ten hours to go, and it is a quarter to eleven
    // 2. Do one thing: go to bed
    openBedtime({ asked: ['tram-lever'], printers: [printing('tram-lever', 600)] })

    // 3. Check: a quarter to nine, and nothing about waking up to it
    screen.getByText('The lever won’t be done until 8:45am.')
  })

  it('reminds you on a Friday that the stall is tomorrow', () => {
    // 1. Set up: a Friday, with the stall up and three things in the box
    const fitted = { 'stall-pegs': { day: 3, plastic: 'PETG', pieces: 1 } } as const

    // 2. Do one thing: go to bed
    openBedtime({ day: 5, fitted, stock: { 'vent-clips': 2, 'cable-clips': 1 } })

    // 3. Check: it says so, and counts the box
    screen.getByText('Tomorrow’s Saturday. There are 3 things in the box for the stall.')
  })

  it('says what the van is bringing in the morning, and nothing about a later one', () => {
    // 1. Set up: three spools and one of silk for tomorrow, and three more for the day after
    const deliveries = [{ id: 'van-1', day: 3, spools: { PLA: 2 }, finishes: { silk: 1 } }, { id: 'van-2', day: 4, spools: { ASA: 3 } }]

    // 2. Do one thing: go to bed
    openBedtime({ deliveries, today: [{ what: 'bought', name: 'Spool by van', count: 3, money: -52 }] })

    // 3. Check: three, and what they cost is in the day’s money
    screen.getByText('The van’s bringing 3 spools in the morning.')
    expect(money()).toEqual(['3 spools by van−£52'])
  })

  it('calls the spool you had for a full card free, and a job done for nothing thanks', () => {
    // 1. Set up: a day with one of each, and no money changing hands
    openBedtime({ today: [{ what: 'mended', count: 1, money: 0 }, { what: 'bought', name: 'Spool of TPU', count: 1, money: 0 }] })

    // 2. Do one thing: read the day’s money
    const lines = money()

    // 3. Check: nobody is thanking you for taking a spool
    expect(lines).toEqual(['1 thing mendedthanks', 'A spool of TPUfree'])
  })

  it('says nothing about the stall or parcels on the night the light comes back', () => {
    // 1. Set up: a Saturday with the stall still open, things in the box for it and a box of somebody’s in your hand
    const saturday: Partial<Save> = { day: 27, minute: 21 * 60 + 30, stock: { 'vent-clips': 2 }, boxes: [boxOf('box-1', ['gate-handle'], { pieces: [{ item: 'gate-handle', price: 7, isDone: true }] })], carrying: [{ part: 'gate-handle', plastic: 'ASA', for: 'box-1' }] }
    const mended = (id: string, day: number) => ({ [id]: { day, plastic: 'Nylon' as const, pieces: 1 } })
    const about = /stall|parcel/

    // 2. Do one thing: go to bed, on any Saturday and then on that one
    const { unmount } = openBedtime({ ...saturday, fitted: mended('stall-pegs', 3) })
    const usual = screen.queryAllByText(about).length
    unmount()
    openBedtime({ ...saturday, fitted: { ...mended('stall-pegs', 3), ...mended('lens-gear', 27) }, seen: ['the-light'] })

    // 3. Check: both are worth knowing on the first, and neither on the second
    expect(usual).toBe(2)
    expect(screen.queryAllByText(about)).toEqual([])
  })

  it('sleeps until seven the next morning, and what was printing is done', () => {
    // 1. Set up: the lever on the printer, with two hours to go
    const { session, shown } = openBedtime({ asked: ['tram-lever'], printers: [printing('tram-lever', 120)] })

    // 2. Do one thing: sleep, and wait for the dark to come and go
    press('Sleep until 7')
    act(() => Array.from({ length: 90 }).forEach(() => session.tick(1 / 30)))

    // 3. Check: day 3, seven o’clock, and the printer has finished
    const { save, page } = shown()
    expect(page).toBeNull()
    expect({ day: save.day, minute: save.minute }).toEqual({ day: 3, minute: 7 * 60 })
    expect(save.printers[0]!.job).toBeNull()
  })

  it('lets you stay up', () => {
    // 1. Set up: a quarter to eleven, at the bed
    const { session, shown } = openBedtime()

    // 2. Do one thing: not yet, and wait as long as going to bed would take
    press('Not yet')
    act(() => Array.from({ length: 90 }).forEach(() => session.tick(1 / 30)))

    // 3. Check: the page has gone, and it is still tonight, a few minutes on
    const { page, save } = shown()
    expect([page, save.day]).toEqual([null, 2])
    expect(save.minute - QUARTER_TO_ELEVEN).toBeLessThan(10)
  })
})

describe('an empty day', () => {
  /** Tuesday, with the gate and the kettle mended and only the house to go to. Bex was seen to this morning, and it is Friday before she needs anything else. */
  const empty: Partial<Save> = { day: 2, minute: 10 * 60, open: ['home'], fitted: { 'gate-handle': { day: 1, plastic: 'ASA', pieces: 1 }, 'kettle-lid-knob': { day: 1, plastic: 'PETG', pieces: 1 } }, lastFitted: { Bex: 2 } }

  it('is slept through, as far as the first morning somebody needs you', () => {
    // 1. Set up: ten in the morning, at the bed
    const { session, shown } = openBedtime(empty)
    screen.getByRole('dialog', { name: 'Nothing on today.' })
    screen.getByText('Nobody needs anything until Friday. Sleep in until then?')

    // 2. Do one thing: sleep in, and wait for the dark to come and go
    press('Sleep in until Friday')
    act(() => Array.from({ length: 90 }).forEach(() => session.tick(1 / 30)))

    // 3. Check: Friday at seven, told so, and Bex is after a word
    const { page, save, line } = shown()
    expect([page, save.day, save.minute]).toEqual([null, 5, 7 * 60])
    expect(line!.words).toContain('all the way to Friday')
    expect(asksToday(village, save).map(({ who }) => who)).toContain('Bex')
  })

  it('does not say that nothing was on when you have been mending things since seven', () => {
    // 1. Set up: the same day, with the gate handle fitted this morning and paid for
    const today: Save['today'] = [{ what: 'mended', count: 1, money: 5 }]

    // 2. Do one thing: go to bed, with nobody left who needs you
    openBedtime({ ...empty, today })

    // 3. Check: there is nothing else on, which is not the same
    screen.getByRole('dialog', { name: 'Nothing else on today.' })
  })

  it('is not called empty while there is a box to print, only one that will keep', () => {
    // 1. Set up: the same day, with one box on the only printer and another nobody has begun on
    const job = { part: 'gate-handle', plastic: 'ASA' as const, left: 90, takes: 90, for: 'box-1' }
    const boxes = ['box-1', 'box-2'].map(id => boxOf(id, ['gate-handle']))

    // 2. Do one thing: go to bed
    openBedtime({ ...empty, boxes, printers: [{ id: 'printer-1', kind: 'small', job }] })

    // 3. Check: the page says that it will keep, and still offers the lie-in
    screen.getByRole('dialog', { name: 'Nothing that won’t keep.' })
    screen.getByText('It’ll all keep until Friday. Sleep in until then?')
    screen.getByRole('button', { name: 'Sleep in until Friday' })
  })

  it('has a picture of the room by day, and of you asleep in it once it is late', () => {
    // 1. Set up: the same empty day, at ten in the morning and at a quarter to eleven at night
    const times = [10 * 60, QUARTER_TO_ELEVEN]

    // 2. Do one thing: open the page at each
    const pictures = times.map((minute) => {
      openBedtime({ ...empty, minute })
      const label = screen.getByRole('img').getAttribute('aria-label')
      cleanup()
      return label
    })

    // 3. Check: nobody is in bed at ten in the morning
    expect(pictures).toEqual(['Your room by day, with the bed made and the cat on the rug', 'You, asleep in your room, with the lamp on and the cat on the rug'])
  })

  it('has the cat on the end of your bed, once it has a flap to come in by', () => {
    // 1. Set up: the same day, late, with the hinge in
    openBedtime({ ...empty, minute: QUARTER_TO_ELEVEN, fitted: { ...empty.fitted, 'cat-flap-hinge': { day: 1, plastic: 'Nylon', pieces: 1 } } })

    // 2. Do one thing: ask what the picture is of
    const label = screen.getByRole('img').getAttribute('aria-label')

    // 3. Check: not on the rug any more
    expect(label).toBe('You, asleep in your room, with the lamp on and the cat on the end of the bed')
  })

  it('can be sat out instead, on the edge of the bed', () => {
    // 1. Set up: the same page
    const { shown } = openBedtime(empty)

    // 2. Do one thing: only sit
    press('Just sit down')

    // 3. Check: the page has gone, and you are told how to get up again, on the same day
    const { page, line, save } = shown()
    expect([page, save.day]).toEqual([null, 2])
    expect(line).toEqual(told.bedSit[0])
  })

  it('still lets you off with one night, once it is late', () => {
    // 1. Set up: the same day, at a quarter to eleven, and one with Bex up and wanting something in the morning
    const nights = [empty, { ...empty, lastFitted: {} }]

    // 2. Do one thing: go to bed on each, and read the buttons
    const buttons = nights.map((save) => {
      const { unmount } = openBedtime({ ...save, minute: QUARTER_TO_ELEVEN })
      const names = screen.getAllByRole('button').map(button => button.textContent)
      const main = mainButton(document, LOOK_FIRST)?.textContent
      unmount()
      return { names, main }
    })

    // 3. Check: one night or as far as Friday, and then only the one. Either way there is one that A presses, and no doubt which
    expect(buttons).toEqual([
      { names: ['Not yet', 'Sleep until 7', 'Sleep in until Friday'], main: 'Sleep in until Friday' },
      { names: ['Not yet', 'Sleep until 7'], main: 'Sleep until 7' },
    ])
  })
})
