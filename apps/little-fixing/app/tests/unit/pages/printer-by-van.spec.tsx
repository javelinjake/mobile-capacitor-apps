import type { Printer, Save } from '@ld/little-fixing-core'
import type { AppPage } from '@/game/pages'
import { PATS_VAN, village } from '@ld/little-fixing-core'
import { cleanup, fireEvent, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { boxOf } from '../box'
import { standInCanvas } from '../canvas'
import { openPage } from '../page'

/** The printer's page once Pat has told you about the van: a plastic that has run out, and the finishes. */

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

const PRINTER: AppPage = { kind: 'printer', printer: 'printer-1' }
const HOME: Printer = { id: 'printer-1', kind: 'small', job: null }
const FULL = { PLA: 4, PETG: 4, TPU: 4, ASA: 4, Nylon: 4 }

const wants = (...parts: string[]): Partial<Save> => ({ asked: parts, measured: parts, spools: FULL })
const done = (...parts: string[]): Save['fitted'] => Object.fromEntries(parts.map(part => [part, { day: 1, plastic: 'ASA', pieces: 1 }]))

const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))
const pick = (name: RegExp) => fireEvent.click(screen.getByRole('radio', { name }))

describe('a plastic that has run out', () => {
  const heard: Partial<Save> = { day: 2, cash: 100, open: ['home', 'street'], seen: [PATS_VAN], fitted: done('gate-handle') }
  const outOfASA: Partial<Save> = { ...heard, spools: { ...FULL, ASA: 0 }, boxes: [boxOf('box-1', ['gate-handle', 'digger-wheel'])] }
  const SOME = /^Order some for/

  it('can be ordered for the morning from the printer, and you come back to the same page', () => {
    // 1. Set up: a box of things in ASA, no ASA, and Pat has told you about the van
    const { shown } = openPage(PRINTER, { save: outOfASA })

    // 2. Do one thing: order some, and then think better of it
    press('Order some for the morning')
    const opened = shown().page
    press('Not now')

    // 3. Check: a slip, and then the box again
    expect(opened).toEqual({ kind: 'ordering' })
    screen.getByRole('heading', { name: 'A box of 2' })
  })

  it('can be ordered when there is some, and not enough for the first plate', () => {
    // 1. Set up: the same box, with ASA for one of the two things in it, and then for both
    const orders = [1, 2].map((ASA) => {
      openPage(PRINTER, { save: { ...outOfASA, spools: { ...FULL, ASA } } })

      // 2. Do one thing: look for a way to order more
      const button = screen.queryByRole('button', { name: SOME })
      cleanup()
      return button !== null
    })

    // 3. Check: only while it is short
    expect(orders).toEqual([true, false])
  })

  it('says which day instead, once the van has gone', () => {
    // 1. Set up: the same, at ten past five on a Tuesday
    openPage(PRINTER, { save: { ...outOfASA, minute: 17 * 60 + 10 } })

    // 2. Do one thing: read the button
    const button = screen.getByRole('button', { name: SOME })

    // 3. Check: Thursday
    expect(button.textContent).toBe('Order some for Thursday')
  })

  it('says when more is coming beside its name, and that it is on the step once it is', () => {
    // 1. Set up: a job to print and no ASA, with three spools coming tomorrow, then on Thursday, then come this morning
    const job: Partial<Save> = { ...outOfASA, boxes: [], fitted: {}, asked: ['gate-handle'], measured: ['gate-handle'] }
    const words = [3, 4, 2].map((day) => {
      openPage(PRINTER, { save: { ...job, deliveries: [{ id: 'van-1', day, spools: { ASA: 3 } }] } })

      // 2. Do one thing: read what ASA says
      const { textContent } = screen.getByRole('radio', { name: /^ASA/ }).closest('label')!
      cleanup()
      return textContent
    })

    // 3. Check: which day, as the clock has it, and then where it is. It is said in full, and nobody is sent to Pat for it
    expect(words).toEqual([
      'ASA, none left, due tomorrowdue WedSun and weather',
      'ASA, none left, due on Thursdaydue ThuSun and weather',
      'ASA, none left, on your stepon your stepSun and weather',
    ])
  })

  it('leaves where to get it to the button, except for what the van cannot bring', () => {
    // 1. Set up: a job to print, and nothing on the rack but a little PLA. The harbour is shut, and then it is open
    const job: Partial<Save> = { ...heard, spools: { PLA: 3, PETG: 0, TPU: 0, ASA: 0, Nylon: 0 }, fitted: {}, asked: ['gate-handle'], measured: ['gate-handle'] }
    const words = [job, { ...job, hasTicket: true, open: ['home', 'street', 'harbour'] } satisfies Partial<Save>].map((save) => {
      openPage(PRINTER, { save })

      // 2. Do one thing: read what is under PETG and Nylon
      const under = [/^PETG/, /^Nylon/].map(name => screen.getByRole('radio', { name }).closest('label')!.textContent)
      cleanup()
      return under
    })

    // 3. Check: only the Nylon says where it is sold, and only while it is not on the slip, so that all five fit on the page
    expect(words).toEqual([
      ['PETG, none leftWater and pulling', 'Nylon, none leftGears, loads.Sold at the harbour'],
      ['PETG, none leftWater and pulling', 'Nylon, none leftGears, loads'],
    ])
  })

  it('says when more is coming beside a box, which has only the one plastic', () => {
    // 1. Set up: three spools of ASA for the morning, and a box to be made in it
    openPage(PRINTER, { save: { ...outOfASA, deliveries: [{ id: 'van-1', day: 3, spools: { ASA: 3 } }] } })

    // 2. Do one thing: look for the words
    const words = screen.getByText(/^More/)

    // 3. Check: tomorrow
    expect(words.textContent).toBe('More ASA comes tomorrow.')
  })

  it('has no such button before Pat has told you, or while you have enough of everything', () => {
    // 1. Set up: out of ASA on a day before the van, and a full rack on a day after
    openPage(PRINTER, { save: { ...outOfASA, seen: [] } })
    const before = screen.queryByRole('button', { name: SOME })
    cleanup()

    // 2. Do one thing: the full rack
    openPage(PRINTER, { save: { ...outOfASA, spools: FULL } })

    // 3. Check: neither
    expect([before, screen.queryByRole('button', { name: SOME })]).toEqual([null, null])
  })
})

describe('a finish on the printer page', () => {
  const silky: Partial<Save> = { day: 6, spools: FULL, fitted: done('stall-pegs'), finishes: { silk: 5, wood: 0, glow: 0, beach: 0 } }
  const at = (item: string): AppPage => ({ kind: 'printer', printer: 'printer-1', item })

  it('can be chosen for a copy for the stall, with what is left and what it sells for', () => {
    // 1. Set up: dragon eggs for the stall, and five prints of silk
    const { shown } = openPage(at('dragon-eggs'), { save: silky })
    const plain = screen.getByRole<HTMLInputElement>('radio', { name: /^PLA/ })
    const before = plain.checked

    // 2. Do one thing: pick the silk, and print them
    pick(/^Silk, 5 prints left ?Sells for £32$/)
    press(/^Print/)

    // 3. Check: it was going to be plain until you said, and it is silk that has been used
    expect(before).toBe(true)
    const { save } = shown()
    expect(save.printers[0]!.job).toMatchObject({ part: 'dragon-eggs', for: 'stall', finish: 'silk' })
    expect([save.finishes.silk, save.spools]).toEqual([4, FULL])
  })

  it('says so and looks it when the filament from the beach came out lumpy', () => {
    // 1. Set up: three prints of it, for a spool that came out even and one that did not, and a number for each new picture
    standInCanvas()
    let painted = 0
    vi.mocked(HTMLCanvasElement.prototype.toDataURL).mockImplementation(() => `picture ${++painted}`)
    const wound = { ...silky, finishes: { silk: 0, wood: 0, glow: 0, beach: 3 } }
    const [even, evenAgain, lumpy] = [undefined, undefined, 3].map((lumps) => {
      openPage(at('dragon-eggs'), { save: { ...wound, beach: { day: 0, taken: [], bits: 0, ...(lumps ? { lumpy: lumps } : {}) } } })

      // 2. Do one thing: look at what there is to pick
      const label = screen.getByRole('radio', { name: /beach/i }).closest('label')!
      const [name, price] = label.textContent.split(/, .*Sells for/)
      const seen = { name, price, picture: label.querySelector('img')!.getAttribute('src') }
      cleanup()
      return seen
    })

    // 3. Check: only one of them is lumpy, in its name and its picture, and they sell for the same
    expect([even!.name, lumpy!.name]).toEqual(['Beach', 'Lumpy beach'])
    expect(evenAgain).toEqual(even)
    expect(lumpy!.picture).not.toBe(even!.picture)
    expect(lumpy!.price).toBe(even!.price)
  })

  it('is never offered for a repair, for a box, or for a copy of something that is not PLA', () => {
    // 1. Set up: the silk, and one of each of those
    const saves: [string, Partial<Save>][] = [
      ['gate-handle', wants('gate-handle')],
      ['dragon-eggs', { boxes: [boxOf('box-1', ['dragon-eggs', 'cable-clips'])] }],
      ['plant-pots', {}],
    ]

    // 2. Do one thing: look for silk on each page
    const found = saves.map(([item, more]) => {
      openPage(at(item), { save: { ...silky, ...more, spools: FULL } })
      const silk = screen.queryByText(/Silk/)
      cleanup()
      return silk
    })

    // 3. Check: nowhere
    expect(found).toEqual([null, null, null])
  })

  it('has the way to order plain PLA beside it once that has run out, and says when it is due', () => {
    // 1. Set up: dragon eggs for the stall with silk and no PLA, before you have ordered any and after
    const out: Partial<Save> = { ...silky, seen: [PATS_VAN], spools: { ...FULL, PLA: 0 } }
    const seen = [[], [{ id: 'van-1', day: 7, spools: { PLA: 3 } }]].map((deliveries) => {
      openPage(at('dragon-eggs'), { save: { ...out, deliveries } })

      // 2. Do one thing: read what there is to print it in
      const choices = within(screen.getByRole('group', { name: 'Print it in' }))
      const words = [...choices.getAllByRole('radio').map(radio => radio.closest('label')!.textContent), choices.getByRole('button').textContent]
      cleanup()
      return words
    })

    // 3. Check: PLA says that it is due, and ordering some is a choice like the others both times
    const order = 'Order some for the morning'
    expect(seen).toEqual([
      ['PLA, none leftSells for £24', 'Silk, 5 prints leftSells for £32', order],
      ['PLA, none left, due tomorrowdue SunSells for £24', 'Silk, 5 prints leftSells for £32', order],
    ])
  })

  it('will do when the plain PLA has run out, and then it asks you to pick', () => {
    // 1. Set up: no PLA, and the silk
    const { shown } = openPage(at('dragon-eggs'), { save: { ...silky, spools: { ...FULL, PLA: 0 } } })
    const button = screen.getByRole<HTMLButtonElement>('button', { name: /^Pick a spool/ })
    const before = [button.disabled, screen.getByRole<HTMLInputElement>('radio', { name: /^PLA, none left/ }).disabled]

    // 2. Do one thing: pick it, and print
    pick(/^Silk/)
    press(/^Print/)

    // 3. Check: nothing was chosen for you, and it is printing in silk
    expect(before).toEqual([true, true])
    expect(shown().save.printers[0]!.job).toMatchObject({ finish: 'silk' })
  })
})

describe('the van and the bench on one page', () => {
  /** Something with a question to settle before it prints, and no ASA. */
  const heard: Partial<Save> = { ...wants('hatch-catch'), day: 23, cash: 100, open: village.areas.map(({ id }) => id), hasTicket: true, seen: [PATS_VAN], spools: { ...FULL, ASA: 0 } }

  it('asks about the bench first, and about plastic only once that is out of the way', () => {
    // 1. Set up: a hatch catch, with how much room it needs still to settle, and one plastic run out
    openPage(PRINTER, { save: heard })
    const isOffered = () => [screen.queryByRole('button', { name: 'To the bench' }), screen.queryByRole('button', { name: /^Order some/ }), screen.queryByRole('radio', { name: /^PETG/ })].map(found => found !== null)
    const before = isOffered()

    // 2. Do one thing: say it need not go by the bench
    press('Just print it as it is')

    // 3. Check: one thing at a time, the bench and then the plastics with the way to get more
    expect(before).toEqual([true, false, false])
    expect(isOffered()).toEqual([false, true, true])
  })

  it('has not forgotten what you chose when you come back from ordering some', () => {
    // 1. Set up: the same, printing it as it is, in PLA
    openPage(PRINTER, { save: heard })
    press('Just print it as it is')
    pick(/^PLA/)

    // 2. Do one thing: go and fill in a slip, and think better of it
    press(/^Order some/)
    press('Not now')

    // 3. Check: not back at the bench, and PLA still picked, so one more press prints it
    expect(screen.queryByRole('button', { name: 'To the bench' })).toBeNull()
    expect(screen.getByRole<HTMLInputElement>('radio', { name: /^PLA/ }).checked).toBe(true)
    expect(screen.getByRole<HTMLButtonElement>('button', { name: /^Print it/ }).disabled).toBe(false)
  })

  it('says what a print in a finish is in, while it is on the bed', () => {
    // 1. Set up: dragon eggs in silk, half done
    standInCanvas()
    const job = { part: 'dragon-eggs', plastic: 'PLA' as const, for: 'stall', finish: 'silk' as const, left: 60, takes: 120 }

    // 2. Do one thing: look at the printer
    openPage(PRINTER, { save: { printers: [{ ...HOME, job }] } })

    // 3. Check: silk, and not PLA
    within(screen.getByRole('dialog', { name: 'The printer' })).getByText(/^In silk\. Ready at /)
  })
})
