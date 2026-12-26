import type { Save } from '@ld/little-fixing-core'
import type { AppPage } from '@/game/pages'
import { WHY_NOT_BUY_WORDS } from '@ld/little-fixing-core'
import { cleanup, fireEvent, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { openPage } from '../page'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

const PAT: AppPage = { kind: 'counter', seller: 'Pat' }
const DOV: AppPage = { kind: 'counter', seller: 'Dov' }
const NONE = { PLA: 0, PETG: 0, TPU: 0, ASA: 0, Nylon: 0 }
const HARBOUR: Partial<Save> = { open: ['home', 'street', 'harbour'], hasTicket: true }
const REEL_MENDED: Partial<Save> = { ...HARBOUR, fitted: { 'reel-handle': { day: 1, plastic: 'PETG', pieces: 1 } } }

const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))
const rowOf = (name: string) => within(screen.getByRole('heading', { name }).closest('li')!)
const atPats = (save: Partial<Save> = {}) => openPage(PAT, { save: { open: ['home', 'street'], ...save } })

describe('a shop counter', () => {
  it('has what each spool is good for, what you have left and what it costs', () => {
    // 1. Set up: Pat’s counter, with four prints of ASA at home
    atPats({ cash: 100, spools: { ...NONE, ASA: 4 } })

    // 2. Do one thing: read the row
    const row = rowOf('ASA')

    // 3. Check: all three are there
    row.getByText('Outdoors in sun and weather')
    row.getByText('4 prints left')
    row.getByRole('button', { name: 'Buy a spool of ASA, £20' })
  })

  it('stays open, so you can buy one thing after another', () => {
    // 1. Set up: enough for a spool and a backpack
    const { shown } = atPats({ cash: 100, spools: NONE })

    // 2. Do one thing: buy both, one after the other
    press('Buy a spool of PETG, £16')
    press('Buy a backpack, £45')

    // 3. Check: you have both, the money has gone, and the counter is still there with nobody talking over it
    const { save, page, line } = shown()
    expect([save.spools.PETG, save.canCarry, save.cash]).toEqual([9, 4, 39])
    expect([page?.kind, line]).toEqual(['counter', null])
  })

  it('says what you have just bought at the foot of the page', () => {
    // 1. Set up: enough for a spool
    atPats({ cash: 100 })

    // 2. Do one thing: buy it
    press('Buy a spool of PETG, £16')

    // 3. Check: the words are there, for eyes and for a screen reader
    expect(screen.getByRole('status').textContent).toMatch(/^A spool of PETG\. That’s 9 prints/)
  })

  it('says how much you are short, and nothing is spent if you press it', () => {
    // 1. Set up: eight pounds, and TPU is twenty-two
    const { shown } = atPats({ cash: 8, spools: { ...NONE, PLA: 4 } })

    // 2. Do one thing: press the price anyway
    press('Buy a spool of TPU, £22 £14 short')

    // 3. Check: it answers you, and the money is still yours
    expect(screen.getByRole('status').textContent).toMatch(/^A spool of TPU\. Not today\./)
    expect([shown().save.cash, shown().save.spools.TPU]).toEqual([8, 0])
  })

  it('says “Yours” in place of a price once you own the thing', () => {
    // 1. Set up: enough for the backpack
    atPats({ cash: 100 })

    // 2. Do one thing: buy it
    press('Buy a backpack, £45')

    // 3. Check: there is no way to buy a second, and that is the only thing it says about it
    rowOf('Backpack').getByText('Yours')
    expect(rowOf('Backpack').queryByText(WHY_NOT_BUY_WORDS['got-it'])).toBeNull()
    expect(rowOf('Backpack').queryByRole('button')).toBeNull()
  })

  it('takes you to the words when the button you pressed has gone', () => {
    // 1. Set up: a keyboard or a screen reader is on the backpack’s price
    atPats({ cash: 100 })
    const price = screen.getByRole('button', { name: 'Buy a backpack, £45' })
    price.focus()

    // 2. Do one thing: buy it
    fireEvent.click(price)

    // 3. Check: you are on the words about it, not back at the top of the game
    expect(document.activeElement).toBe(screen.getByRole('status'))
  })

  it('closes when that’s all', () => {
    // 1. Set up: Pat’s counter
    const { shown } = atPats()

    // 2. Do one thing: say so
    press('That’s all')

    // 3. Check: the page has gone
    expect(shown().page).toBeNull()
  })
})

describe('the stamp card on the counter', () => {
  it('stays where it is as you buy, with the spools under it and the words at the foot', () => {
    // 1. Set up: a counter where a long line has made the foot 60 high, which a page would let go of by itself
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function (this: HTMLElement) {
      return Math.max(this.textContent.length > 60 ? 60 : 40, Number.parseInt(this.style.minHeight) || 0)
    })
    atPats({ cash: 100, stamps: 4 })
    press('Take a spool of PLA, Free')
    const long = screen.getByRole('status').style.minHeight

    // 2. Do one thing: buy another, which there is less to say about
    press('Buy a spool of PLA, £14')

    // 3. Check: it was the long line that made room, and it has kept it
    expect([long, screen.getByRole('status').style.minHeight]).toEqual(['60px', '60px'])
  })

  it('says how far it is to a free spool, and counts up as you buy', () => {
    // 1. Set up: two stamps, and enough for a spool
    atPats({ cash: 100, stamps: 2 })
    screen.getByText('Pat’s card. 2 more, then one free.')

    // 2. Do one thing: buy one
    press('Buy a spool of PLA, £14')

    // 3. Check: three of the four, in words and for a screen reader
    screen.getByText('Pat’s card. 1 more, then one free.')
    screen.getByRole('img', { name: '3 of 4 stamps' })
  })

  it('says what it is for while it is empty', () => {
    // 1. Set up: no stamps yet
    atPats({ cash: 100, stamps: 0 })

    // 2. Do one thing: read the card
    const words = screen.getByText(/^Pat’s card/).textContent

    // 3. Check: how often one is free, and four empty spaces
    expect(words).toBe('Pat’s card. One spool in 5 is free.')
    screen.getByRole('img', { name: '0 of 4 stamps' })
  })

  it('makes every spool free when it is full, until you have taken one', () => {
    // 1. Set up: a full card, and not a penny
    const { shown } = atPats({ cash: 0, stamps: 4, spools: { ...NONE, PLA: 4 } })
    screen.getByText('Your card’s full. The next spool’s free.')

    // 2. Do one thing: take the dearest one Pat has
    press('Take a spool of TPU, Free')

    // 3. Check: it is yours for nothing, it says what for, and the prices are back
    const { save } = shown()
    expect([save.spools.TPU, save.cash, save.stamps]).toEqual([9, 0, 0])
    expect(screen.getByRole('status').textContent).toMatch(/^A spool of TPU, for one full card\./)
    screen.getByRole('button', { name: 'Buy a spool of TPU, £22 £22 short' })
  })
})

describe('pat’s spare spool', () => {
  const stuck: Partial<Save> = { cash: 3, spools: NONE, asked: ['gate-handle'], measured: ['gate-handle'] }

  it('is there when you have no plastic and no money, and Pat says so when you take it', () => {
    // 1. Set up: a job to print, nothing to print it with, and three pounds
    const { shown } = atPats(stuck)

    // 2. Do one thing: take it
    press('Take it')

    // 3. Check: it cost nothing, and the page has closed so that Pat can speak
    const { save, page, line } = shown()
    expect([save.cash, Object.values(save.spools).some(prints => prints > 0)]).toEqual([3, true])
    expect([page, line?.who]).toEqual([null, 'Pat'])
  })

  it('is not there when you can manage without', () => {
    // 1. Set up: the same job, and enough for a spool
    atPats({ ...stuck, cash: 60 })

    // 2. Do one thing: look for it
    const spare = screen.queryByRole('button', { name: 'Take it' })

    // 3. Check: Pat has not mentioned one
    expect(spare).toBeNull()
  })
})

describe('dov’s counter', () => {
  it('says why Nylon and the large printer cannot be had yet', () => {
    // 1. Set up: plenty of money, and Dov’s reel still has no handle
    openPage(DOV, { save: { ...HARBOUR, cash: 900 } })

    // 2. Do one thing: read both rows
    const rows = [rowOf('Nylon'), rowOf('Large printer')]

    // 3. Check: each has the reason and its price, and no button that would do nothing
    for (const row of rows) {
      row.getByText('Dov can’t get to it until his reel has a handle again.')
      row.getByText(/^£/)
      expect(row.queryByRole('button')).toBeNull()
    }
  })

  it('sells Nylon once his reel is mended', () => {
    // 1. Set up: the handle is on, and there is enough for a spool
    const { shown } = openPage(DOV, { save: { ...REEL_MENDED, cash: 50, spools: NONE } })

    // 2. Do one thing: buy it
    press('Buy a spool of Nylon, £34')

    // 3. Check: it is yours
    expect([shown().save.spools.Nylon, shown().save.cash]).toEqual([9, 16])
  })

  it('says there is no room for a large printer where you work now', () => {
    // 1. Set up: the money and the reel are fine, but you work in the box room
    openPage(DOV, { save: { ...REEL_MENDED, cash: 900 } })

    // 2. Do one thing: read the row
    const row = rowOf('Large printer')

    // 3. Check: it is the room that is in the way
    row.getByText('There’s no room for one of those where you work now.')
  })

  it('closes before the travelling printer is explained', () => {
    // 1. Set up: enough for it. The first one comes with a word about workbenches
    const { shown } = openPage(DOV, { save: { ...HARBOUR, cash: 200 } })

    // 2. Do one thing: buy it
    press('Buy a travelling printer, £150')

    // 3. Check: it is yours, and the words have the screen to themselves
    const { save, page, line } = shown()
    expect(save.gear).toContain('travelling-printer')
    expect(page).toBeNull()
    expect(line).not.toBeNull()
  })
})
