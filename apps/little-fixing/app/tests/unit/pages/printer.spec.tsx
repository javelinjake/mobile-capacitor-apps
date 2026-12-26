import type { Order, Printer, Save } from '@ld/little-fixing-core'
import type { AppPage } from '@/game/pages'
import { find, PATS_VAN, village } from '@ld/little-fixing-core'
import { cleanup, fireEvent, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { DEFAULTS, updatePrefs } from '@/lib/prefs'
import { openPage } from '../page'

afterEach(() => {
  cleanup()
  updatePrefs(DEFAULTS)
})

const PRINTER: AppPage = { kind: 'printer', printer: 'printer-1' }
const BENCH: AppPage = { kind: 'printer', printer: 'printer-2', bench: 'allotments' }
const HOME: Printer = { id: 'printer-1', kind: 'small', job: null }
const TRAVELLING: Printer = { id: 'printer-2', kind: 'travelling', job: null }
const FULL = { PLA: 4, PETG: 4, TPU: 4, ASA: 4, Nylon: 4 }

const wants = (...parts: string[]): Partial<Save> => ({ asked: parts, measured: parts, spools: FULL })
const done = (...parts: string[]): Save['fitted'] => Object.fromEntries(parts.map(part => [part, { day: 1, plastic: 'ASA', pieces: 1 }]))
const order = (id: string, item: string, price: number): Order => ({ id, item, price, note: 0 })

const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))
const pick = (name: RegExp) => fireEvent.click(screen.getByRole('radio', { name }))

describe('a job on the printer page', () => {
  it('has who asked, their clue, how long it takes and when it would be ready', () => {
    // 1. Set up: Bex wants a gate handle, and it is measured. It is seven in the morning
    openPage(PRINTER, { save: { ...wants('gate-handle'), minute: 7 * 60 } })

    // 2. Do one thing: read the page
    const page = within(screen.getByRole('dialog', { name: 'Gate handle' }))

    // 3. Check: the clue is Bex’s own, and the time is the village clock’s
    page.getByText('“It lives outside, in the sun and the rain.” Bex')
    page.getByText('Takes 40 minutes.')
    page.getByText('Ready at 7:40am')
  })

  it('goes on in the plastic you picked, and the page closes', () => {
    // 1. Set up: a measured gate handle, and a free printer
    const { shown } = openPage(PRINTER, { save: wants('gate-handle') })

    // 2. Do one thing: pick PETG and print it
    pick(/^PETG/)
    press(/^Print it/)

    // 3. Check: it is on the printer in PETG, one print has gone from that spool, and nothing is in the way
    const { save, page } = shown()
    expect(save.printers[0]!.job).toMatchObject({ part: 'gate-handle', plastic: 'PETG' })
    expect([save.spools.PETG, page]).toEqual([3, null])
  })

  it('cannot go on until you pick a plastic, and the button says so', () => {
    // 1. Set up: a measured gate handle, and nothing picked
    const { shown } = openPage(PRINTER, { save: wants('gate-handle') })

    // 2. Do one thing: press the main button
    press(/^Pick a plastic/)

    // 3. Check: nothing has started, and none of the five has been picked for you
    expect(shown().save.printers[0]!.job).toBeNull()
    expect(screen.getAllByRole('radio').filter(radio => (radio as HTMLInputElement).checked)).toEqual([])
  })

  it('does not say who wrote the note until you have met her', () => {
    // 1. Set up: the note under the works door, measured, before and after you have met Ida
    const clue = find(village, 'telescope-focus-knob').clue
    openPage(PRINTER, { save: wants('telescope-focus-knob', 'gate-handle') })
    screen.getByText(`“${clue}.” It isn’t signed.`)
    press('Something else')
    screen.getByText('For whoever wrote the note')
    cleanup()

    // 2. Do one thing: the same once you have
    openPage(PRINTER, { save: { ...wants('telescope-focus-knob', 'gate-handle'), seen: ['meeting-ida'] } })

    // 3. Check: now it has her name on it, on both
    screen.getByText(`“${clue}.” Ida`)
    press('Something else')
    screen.getByText('For Ida')
  })

  it('says what to do first when it has not been measured', () => {
    // 1. Set up: Bex has asked, and nobody has measured
    openPage(PRINTER, { save: { ...wants('gate-handle'), measured: [] } })

    // 2. Do one thing: look for a way to print it
    const print = screen.queryByRole('button', { name: /^Print|^Pick/ })

    // 3. Check: there is a reason in place of the button
    expect(print).toBeNull()
    screen.getByText(/^Measure .* first\./)
  })

  it('says why not after ten at night', () => {
    // 1. Set up: five past ten, before Bex has her soft feet for the printer
    openPage(PRINTER, { save: { ...wants('gate-handle'), minute: 22 * 60 + 5 } })

    // 2. Do one thing: look for a way to print it
    const print = screen.queryByRole('button', { name: /^Print|^Pick/ })

    // 3. Check: the reason is Bex’s wall
    expect(print).toBeNull()
    screen.getByText('Not after ten. It rattles through Bex’s wall.')
  })

  it('says it needs a large printer when it is too big for this one', () => {
    // 1. Set up: Olwen’s big gear, and one small printer
    openPage(PRINTER, { save: wants('big-wheel-gear') })

    // 2. Do one thing: look for a way to print it
    const print = screen.queryByRole('button', { name: /^Print|^Pick/ })

    // 3. Check: the page says what would do it
    expect(print).toBeNull()
    screen.getByText(/^That needs a large printer/)
  })

  it('says which plastic cracked last time', () => {
    // 1. Set up: Len’s knob was made in PLA for a sunny windowsill, and it cracked overnight
    openPage(PRINTER, { save: { ...wants('radio-knob'), day: 3, fitted: { 'radio-knob': { day: 1, plastic: 'PLA', pieces: 1 } } } })

    // 2. Do one thing: read the page
    const page = within(screen.getByRole('dialog', { name: 'Radio knob' }))

    // 3. Check: it tells you what did not work, and not what would
    page.getByText('PLA cracked, last time.')
    expect(page.queryByText('Suits this job')).toBeNull()
  })
})

describe('the five plastics', () => {
  it('say what each is good for and what is left on it', () => {
    // 1. Set up: a full shelf, but only one print left of ASA
    openPage(PRINTER, { save: { ...wants('gate-handle'), spools: { ...FULL, ASA: 1 } } })

    // 2. Do one thing: read the choices
    const names = screen.getAllByRole('radio').map(radio => radio.closest('label')!.textContent.replace(/\s+/g, ' '))

    // 3. Check: all five are there, each with its use and how much is left
    expect(names).toEqual([
      expect.stringMatching(/^PLA, 4 prints left ?Cheap, dry places$/),
      expect.stringMatching(/^PETG, 4 prints left ?Water and pulling$/),
      expect.stringMatching(/^TPU, 4 prints left ?Bends and grips$/),
      expect.stringMatching(/^ASA, 1 print left ?Sun and weather$/),
      expect.stringMatching(/^Nylon, 4 prints left ?Gears, loads$/),
    ])
  })

  it('never say which one is right', () => {
    // 1. Set up: the settings as they come
    openPage(PRINTER, { save: wants('gate-handle') })

    // 2. Do one thing: look for a hint
    const hint = screen.queryByText('Suits this job')

    // 3. Check: there is none
    expect(hint).toBeNull()
  })

  it('say which one suits, in words, when “Name the plastic” is on', () => {
    // 1. Set up: the setting is on, and the job lives out in the sun
    updatePrefs({ namesPlastic: true })
    openPage(PRINTER, { save: wants('gate-handle') })

    // 2. Do one thing: find what is marked
    const marked = screen.getAllByText('Suits this job').map(words => words.closest('label')!)

    // 3. Check: it is ASA, and only ASA
    expect(marked).toHaveLength(1)
    within(marked[0]!).getByText(/^ASA/)
  })

  it('cannot be picked when the spool is empty, and say who sells it', () => {
    // 1. Set up: no TPU left
    openPage(PRINTER, { save: { ...wants('gate-handle'), spools: { ...FULL, TPU: 0 } } })

    // 2. Do one thing: find it among the choices
    const tpu = screen.getByRole<HTMLInputElement>('radio', { name: /^TPU, none left/ })

    // 3. Check: it is shut off, and its own words say where to go
    expect(tpu.disabled).toBe(true)
    within(tpu.closest('label')!).getByText('Pat sells it')
  })
})

describe('choosing what to print', () => {
  const orders = [order('order-1', 'gate-handle', 9), order('order-2', 'gate-handle', 9)]

  it('starts on a job this printer can do, before anything ordered', () => {
    // 1. Set up: a big gear asked for first, then a knob, and two people have ordered handles
    openPage(PRINTER, { save: { ...wants('big-wheel-gear', 'radio-knob'), fitted: done('gate-handle'), orders } })

    // 2. Do one thing: see what the page opened on
    const page = screen.getByRole('dialog')

    // 3. Check: the gear needs a bigger printer, so it is the knob
    within(page).getByRole('heading', { name: 'Radio knob' })
  })

  it('lists everything by who it is for, with what is in the way', () => {
    // 1. Set up: a job that is too big, one that is fine, and two orders for the same thing
    openPage(PRINTER, { save: { ...wants('big-wheel-gear', 'radio-knob'), fitted: done('gate-handle'), orders } })

    // 2. Do one thing: ask for something else
    press('Something else')

    // 3. Check: two groups, the reason beside the gear, and the two orders as one line
    expect(screen.getAllByRole('heading', { level: 2 }).map(({ textContent }) => textContent)).toEqual(['Somebody asked', 'Ordered'])
    screen.getByRole('button', { name: /^Big wheel gear.*Needs a large printer/ })
    screen.getByRole('button', { name: /^Gate handle.*2 wanted, £9 each/ })
  })

  it('writes the reason in the darker colour on the yellow row, where the red cannot be read', () => {
    // 1. Set up: two jobs that are too big for this printer
    openPage(PRINTER, { save: { ...wants('big-wheel-gear', 'dome-wheel', 'radio-knob') } })
    press('Something else')

    // 2. Do one thing: choose one of them, and go back to the list
    press(/^Big wheel gear/)
    press('Something else')

    // 3. Check: the yellow row’s reason is not in red, and the other one’s still is
    const [chosen, other] = [/^Big wheel gear/, /^Dome wheel/].map(name => within(screen.getByRole('button', { name })).getByText('Needs a large printer'))
    expect(chosen!.closest('button')!.getAttribute('aria-current')).toBe('true')
    expect(chosen!.className).not.toContain('text-clue')
    expect(other!.className).toContain('text-clue')
  })

  it('goes back to the page with the one you chose', () => {
    // 1. Set up: two jobs, open on the first, with a plastic picked for it
    openPage(PRINTER, { save: wants('gate-handle', 'radio-knob') })
    pick(/^PLA/)

    // 2. Do one thing: choose the other one from the list
    press('Something else')
    press(/^Radio knob/)

    // 3. Check: the page is about the knob now, and its plastic is still to pick
    screen.getByRole('heading', { name: 'Radio knob' })
    screen.getByRole('button', { name: /^Pick a plastic/ })
  })
})

describe('a copy to sell', () => {
  it('is printed for the order that has waited longest, with no plastic to choose', () => {
    // 1. Set up: two people want the gate handle you made in ASA
    const { shown } = openPage(PRINTER, { save: { spools: FULL, fitted: done('gate-handle'), orders: [order('order-1', 'gate-handle', 9), order('order-2', 'gate-handle', 8)] } })
    const choices = screen.queryAllByRole('radio')

    // 2. Do one thing: print it
    press(/^Print it/)

    // 3. Check: it is for the first of them, in the plastic the first one was made in
    expect(choices).toEqual([])
    expect(shown().save.printers[0]!.job).toMatchObject({ part: 'gate-handle', plastic: 'ASA', for: 'order-1' })
  })

  it('says what is short, and who has it, when that spool is empty', () => {
    // 1. Set up: an order for something made in ASA, and no ASA
    openPage(PRINTER, { save: { spools: { ...FULL, ASA: 0 }, fitted: done('gate-handle'), orders: [order('order-1', 'gate-handle', 9)] } })

    // 2. Do one thing: look for a way to print it
    const print = screen.queryByRole('button', { name: /^Print/ })

    // 3. Check: the reason names the plastic and the shop
    expect(print).toBeNull()
    screen.getByText('There isn’t enough ASA left. Pat sells it.')
  })

  it('can go in the box for the stall once you have one', () => {
    // 1. Set up: the stall is up on the pier, and nobody has asked for or ordered a thing
    const { shown } = openPage(PRINTER, { save: { spools: FULL, fitted: done('stall-pegs') } })
    screen.getByText('For the stall on Saturday. None in the box yet.')

    // 2. Do one thing: print it
    press(/^Print (it|them)/)

    // 3. Check: the printer is busy with a copy for the box
    expect(shown().save.printers[0]!.job).toMatchObject({ part: 'stall-pegs', for: 'stall' })
  })
})

describe('a plastic that has run out', () => {
  const heard: Partial<Save> = { day: 2, cash: 100, open: ['home', 'street'], seen: [PATS_VAN], fitted: done('gate-handle') }
  const outOfASA: Partial<Save> = { ...heard, spools: { ...FULL, ASA: 0 }, orders: [order('order-1', 'gate-handle', 9)] }
  const SOME = /^Order some for/

  it('can be ordered for the morning from the printer, and you come back to the same page', () => {
    // 1. Set up: an order for something in ASA, no ASA, and Pat has told you about the van
    const { shown } = openPage(PRINTER, { save: outOfASA })

    // 2. Do one thing: order some, and then think better of it
    press('Order some for the morning')
    const opened = shown().page
    press('Not now')

    // 3. Check: a slip, and then the gate handle again
    expect(opened).toEqual({ kind: 'ordering' })
    screen.getByRole('heading', { name: 'Gate handle' })
  })

  it('says which day instead, once the van has gone', () => {
    // 1. Set up: the same, at ten past five on a Tuesday
    openPage(PRINTER, { save: { ...outOfASA, minute: 17 * 60 + 10 } })

    // 2. Do one thing: read the button
    const button = screen.getByRole('button', { name: SOME })

    // 3. Check: Thursday
    expect(button.textContent).toBe('Order some for Thursday')
  })

  it('says when more is coming under its own name, and that it is on the step once it is', () => {
    // 1. Set up: a job to print and no ASA, with three spools coming tomorrow, then on Thursday, then come this morning
    const job: Partial<Save> = { ...outOfASA, orders: [], fitted: {}, asked: ['gate-handle'], measured: ['gate-handle'] }
    const words = [3, 4, 2].map((day) => {
      openPage(PRINTER, { save: { ...job, deliveries: [{ id: 'van-1', day, spools: { ASA: 3 } }] } })

      // 2. Do one thing: read what is under ASA
      const { textContent } = screen.getByRole('radio', { name: /^ASA/ }).closest('label')!
      cleanup()
      return textContent
    })

    // 3. Check: which morning, and then where it is, and nobody is sent to Pat for it
    expect(words).toEqual(['Comes tomorrow', 'Comes on Thursday', 'On your step'].map(when => `ASA, none leftSun and weather.${when}`))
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

  it('says when more is coming beside a copy to sell, which has only the one plastic', () => {
    // 1. Set up: three spools of ASA for the morning, and an order for something in it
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
    pick(/^Silk, 5 left ?Sells for £32$/)
    press(/^Print/)

    // 3. Check: it was going to be plain until you said, and it is silk that has been used
    expect(before).toBe(true)
    const { save } = shown()
    expect(save.printers[0]!.job).toMatchObject({ part: 'dragon-eggs', for: 'stall', finish: 'silk' })
    expect([save.finishes.silk, save.spools]).toEqual([4, FULL])
  })

  it('is never offered for a repair, for an order, or for a copy of something that is not PLA', () => {
    // 1. Set up: the silk, and one of each of those
    const saves: [string, Partial<Save>][] = [
      ['gate-handle', wants('gate-handle')],
      ['dragon-eggs', { orders: [order('order-1', 'dragon-eggs', 24)] }],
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

describe('a printer with nothing to choose', () => {
  it('says what is on it and when it will be done, while it is busy', () => {
    // 1. Set up: twenty to ten, and the clips have thirty-five minutes to go
    const job = { part: 'vent-clips', plastic: 'ASA', left: 35, takes: 70 } as const
    openPage(PRINTER, { save: { minute: 9 * 60 + 40, printers: [{ ...HOME, job }] } })

    // 2. Do one thing: read the page
    const page = within(screen.getByRole('dialog', { name: 'The printer' }))

    // 3. Check: what, how long, how far and when
    page.getByText(/^Vent clips, 8\. 35 minutes to go\./)
    page.getByText('In ASA. Ready at 10:15am.')
    expect(page.getByRole<HTMLProgressElement>('progressbar', { name: 'How far it has got' }).value).toBe(35)
  })

  it('says so when nobody wants anything', () => {
    // 1. Set up: the first morning, before anybody has asked
    const { shown } = openPage(PRINTER)
    screen.getByText('Nobody’s waiting for anything to be printed.')

    // 2. Do one thing: leave it be
    press('All right')

    // 3. Check: the page has gone
    expect(shown().page).toBeNull()
  })
})

describe('the travelling printer at a workbench', () => {
  it('prints it there, next to the thing it is for', () => {
    // 1. Set up: Fitz’s hose has split, and the travelling printer is plugged in at the allotments
    const { shown } = openPage(BENCH, { save: { ...wants('hose-joint'), printers: [HOME, TRAVELLING] } })
    screen.getByText('Slower than the ones at home, but you are standing next to the hose.')

    // 2. Do one thing: pick PETG and print it
    pick(/^PETG/)
    press(/^Print it here/)

    // 3. Check: the travelling one has it, at that bench, and the one at home is still free
    const { printers } = shown().save
    expect(printers[1]!.job).toMatchObject({ part: 'hose-joint', plastic: 'PETG', bench: 'allotments' })
    expect(printers[0]!.job).toBeNull()
  })

  it('sends you home with anything over an hour', () => {
    // 1. Set up: the station clock hand, which is nearly two hours’ work
    openPage(BENCH, { save: { ...wants('station-clock-hand'), printers: [HOME, TRAVELLING] } })

    // 2. Do one thing: look for a way to print it
    const print = screen.queryByRole('button', { name: /^Print|^Pick/ })

    // 3. Check: it says where to print it
    expect(print).toBeNull()
    screen.getByText(/Print it at home\.$/)
  })
})
