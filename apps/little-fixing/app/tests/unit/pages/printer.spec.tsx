import type { OnPlate, Plate, Printer, Save } from '@ld/little-fixing-core'
import type { AppPage } from '@/game/pages'
import { boxPays, clockWords, find, village } from '@ld/little-fixing-core'
import { act, cleanup, fireEvent, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { DEFAULTS, updatePrefs } from '@/lib/prefs'
import { rowsMade } from '@/world/art/printer'
import { boxOf } from '../box'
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

  it('takes a third longer when you settled on a way up that needs props, and says so before you print it', () => {
    // 1. Set up: a signal lever cap that is to be printed with props under it, at seven in the morning
    const { shown } = openPage(PRINTER, { save: { ...wants('signal-lever-cap'), settled: { 'signal-lever-cap': { way: 'fine' } }, minute: 7 * 60 } })
    const minutes = Math.ceil(find(village, 'signal-lever-cap').minutes * 1.33)

    // 2. Do one thing: pick the plastic it wants, read when it will be ready, and print it
    pick(/^PETG/)
    const isSaid = screen.queryByText(`Ready at ${clockWords(7 * 60 + minutes)}`) !== null
    press(/^Print it/)

    // 3. Check: the page and the printer agree
    expect(isSaid).toBe(true)
    expect(shown().save.printers[0]!.job).toMatchObject({ part: 'signal-lever-cap', takes: minutes })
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
  const boxes = [boxOf('box-1', ['gate-handle', 'digger-wheel', 'digger-wheel']), boxOf('box-2', ['cable-clips', 'dragon-eggs'], { note: 5 })]

  it('starts on a job this printer can do, before anything ordered', () => {
    // 1. Set up: a big gear asked for first, then a knob, and two people have ordered boxes
    openPage(PRINTER, { save: { ...wants('big-wheel-gear', 'radio-knob'), fitted: done('gate-handle'), boxes } })

    // 2. Do one thing: see what the page opened on
    const page = screen.getByRole('dialog')

    // 3. Check: the gear needs a bigger printer, so it is the knob
    within(page).getByRole('heading', { name: 'Radio knob' })
  })

  it('lists everything by who it is for, with what is in the way', () => {
    // 1. Set up: a job that is too big, one that is fine, and two boxes
    openPage(PRINTER, { save: { ...wants('big-wheel-gear', 'radio-knob'), fitted: done('gate-handle'), boxes } })

    // 2. Do one thing: ask for something else
    press('Something else')

    // 3. Check: two groups, the reason beside the gear, and a line for each box with who it is for and what it pays
    expect(screen.getAllByRole('heading', { level: 2 }).map(({ textContent }) => textContent)).toEqual(['Somebody asked', 'Ordered'])
    screen.getByRole('button', { name: /^Big wheel gear.*Needs a large printer/ })
    screen.getByRole('button', { name: `A box of 3 Someone in Leeds, £${boxPays(boxes[0]!)}` })
    screen.getByRole('button', { name: `A box of 2 A school in Wigan, £${boxPays(boxes[1]!)}` })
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

describe('a box on the printer page', () => {
  /** Four things that go on two plates the lazy way, and £42 in all. */
  const four = boxOf('box-1', ['gate-handle', 'digger-wheel', 'gate-handle', 'digger-wheel'], { note: 5 })
  const game: Partial<Save> = { minute: 9 * 60, spools: FULL, fitted: done('gate-handle', 'digger-wheel'), boxes: [four] }

  it('says who wants it, what is in it, and what it pays', () => {
    // 1. Set up: a box of two handles and two wheels, for a school
    openPage(PRINTER, { save: game })

    // 2. Do one thing: read the page
    const page = within(screen.getByRole('dialog', { name: 'A box of 4' }))

    // 3. Check: the two of each as one line, the note, and the money
    expect(within(page.getByRole('list', { name: 'What is in it' })).getAllByRole('listitem').map(({ textContent }) => textContent)).toEqual(['Gate handle ×2', 'Digger wheel ×2'])
    page.getByText(/^“Thirty children would like to know how you did it\.”/)
    page.getByText(`£${boxPays(four)} once it’s posted.`)
  })

  it('goes on the printer in one press, with nothing to choose', () => {
    // 1. Set up: the same box, and nothing on the printer
    const { shown } = openPage(PRINTER, { save: game })
    const choices = screen.queryAllByRole('radio')

    // 2. Do one thing: have it filled for you
    press(/^Fill it for me/)

    // 3. Check: a plateful of it is printing, all of the box is laid out, and the plastic for what has started is gone
    const { printers, plates, spools } = shown().save
    const started = printers[0]!.job!.plate!
    expect(choices).toEqual([])
    expect(started.every(({ print }) => print.for === 'box-1' && print.plastic === 'ASA')).toBe(true)
    expect(started.length + plates.flatMap(({ things }) => things).length).toBe(4)
    expect(spools.ASA).toBe(4 - started.length)
  })

  it('has the next plate on it once that has been laid out, and starts it', () => {
    // 1. Set up: a printer with nothing on it, and a plate of two waiting
    const things: OnPlate[] = [{ item: 'gate-handle', for: 'box-1', x: 0, y: 0, block: [3, 1, 1] }, { item: 'digger-wheel', for: 'box-1', x: 0, y: 1, block: [2, 2, 1] }]
    const { shown } = openPage(PRINTER, { save: { ...game, boxes: [{ ...four, pieces: four.pieces.slice(0, 2) }], plates: [{ id: 'plate-1', kind: 'small', plastic: 'ASA', things }] } })
    screen.getByRole('heading', { name: 'A plate of 2' })

    // 2. Do one thing: print it
    press(/^Print this plate.*Ready at 12:00pm$/)

    // 3. Check: off the queue and on the printer, for three hours
    expect(shown().save.plates).toEqual([])
    expect(shown().save.printers[0]!.job).toMatchObject({ left: 180, takes: 180 })
  })

  it('says what is short, and who has it, when that spool is empty', () => {
    // 1. Set up: the same box, and no ASA
    openPage(PRINTER, { save: { ...game, spools: { ...FULL, ASA: 0 } } })

    // 2. Do one thing: look for a way to print it
    const fill = screen.queryByRole('button', { name: /^Fill/ })

    // 3. Check: the reason names the plastic and the shop
    expect(fill).toBeNull()
    screen.getByText('There isn’t enough ASA left. Pat sells it.')
  })

  it('can only have a plate for a large printer once you are at one', () => {
    // 1. Set up: something six long, laid out for the large one
    const plate: Plate = { id: 'plate-1', kind: 'large', plastic: 'ASA', things: [{ item: 'gate-handle', for: 'box-1', x: 5, y: 7, block: [3, 1, 1] }] }
    const save: Partial<Save> = { ...game, boxes: [{ ...four, isLarge: true, pieces: four.pieces.slice(0, 1) }], plates: [plate], printers: [HOME, { id: 'printer-9', kind: 'large', job: null }] }
    openPage(PRINTER, { save })
    screen.getByText('That was laid out for a large printer. It won’t go on this one.')
    cleanup()

    // 2. Do one thing: go to the large one
    openPage({ kind: 'printer', printer: 'printer-9' }, { save })

    // 3. Check: it can start there
    screen.getByRole('button', { name: /^Print this plate/ })
  })
})

describe('a copy to sell', () => {
  it('can go in the box for the stall once you have one', () => {
    // 1. Set up: the stall is up on the pier, and nobody has asked for or ordered a thing
    const { shown } = openPage(PRINTER, { save: { spools: FULL, fitted: done('stall-pegs') } })
    screen.getByText('For Saturday’s stall. None in the box.')

    // 2. Do one thing: print it
    press(/^Print (it|them)/)

    // 3. Check: the printer is busy with a copy for the box
    expect(shown().save.printers[0]!.job).toMatchObject({ part: 'stall-pegs', for: 'stall' })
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

  it('has a picture of it on the bed, for as much of it as there is', () => {
    // 1. Set up: a print that has just started, one half way and one with a minute left
    const jobs = [60, 30, 1].map(left => ({ left, takes: 60 }))
    const { container } = openPage(PRINTER, { save: { printers: [{ ...HOME, job: { part: 'vent-clips', plastic: 'ASA', left: 30, takes: 60 } }] } })

    // 2. Do one thing: see how much of each is drawn, of the fourteen rows there are
    const rows = jobs.map(rowsMade)

    // 3. Check: nothing yet, half of it, and all but the last row, on a picture in the page
    expect(rows).toEqual([0, 7, 13])
    expect(container.querySelectorAll('canvas')).toHaveLength(1)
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

describe('something to settle at the bench first', () => {
  const FLAP = 'letterbox-flap'

  it('says what, before you choose a plastic, and can always be printed without', () => {
    // 1. Set up: a hatch catch, measured, with how much room it needs still to settle
    openPage(PRINTER, { save: wants('hatch-catch') })
    screen.getByText('Before it prints, there’s the matter of how much room to leave round it.')
    const before = screen.queryAllByRole('radio').length

    // 2. Do one thing: just print it
    press('Just print it as it is')

    // 3. Check: straight to choosing a plastic
    expect(before).toBe(0)
    expect(screen.getAllByRole('radio')).toHaveLength(5)
    expect(screen.queryByText(/Before it prints/)).toBeNull()
  })

  it('is taught by somebody the first time, in three lines, and then the page opens', () => {
    // 1. Set up: a letterbox flap, and somebody who has never laid a first layer
    const { session, shown } = openPage(PRINTER, { save: wants(FLAP) })
    pick(/^PETG/)

    // 2. Do one thing: print it, and listen
    press(/^Print it/)
    const lines = []
    while (shown().line) {
      lines.push(shown().line!.words)
      act(() => session.pressA())
    }

    // 3. Check: three lines, then the bed, and nothing has started without you
    expect(lines).toHaveLength(3)
    screen.getByRole('dialog', { name: 'The first layer' })
    expect(shown().save.printers[0]!.job).toBeNull()
  })

  it('says nothing the next time, and comes back here when you leave it', () => {
    // 1. Set up: somebody who has heard all that
    const { shown } = openPage(PRINTER, { save: { ...wants(FLAP), seen: ['taught-layer'] } })
    pick(/^PETG/)
    press(/^Print it/)
    const line = shown().line

    // 2. Do one thing: not now
    press('Not now')

    // 3. Check: back at the printer, with the plastic still picked and nothing used
    expect(line).toBeNull()
    expect(screen.getByRole<HTMLInputElement>('radio', { name: /^PETG/ }).checked).toBe(true)
    expect(shown().save.spools).toEqual(FULL)
  })

  it('is never there for the four jobs in the house', () => {
    for (const part of ['gate-handle', 'printer-feet', 'shelf-pegs', 'shower-bracket']) {
      // 1. Set up: one of them, measured
      const { shown } = openPage(PRINTER, { save: wants(part) })

      // 2. Do one thing: pick a plastic and print it
      pick(/^PETG/)
      press(/^Print/)

      // 3. Check: two presses, and it is printing
      expect(shown().save.printers[0]!.job, part).toMatchObject({ part })
      cleanup()
    }
  })
})

describe('the travelling printer at a workbench', () => {
  it('prints it there, next to the thing it is for', () => {
    // 1. Set up: Fitz’s hose has split, and the travelling printer is plugged in at the allotments
    const { shown } = openPage(BENCH, { save: { ...wants('hose-joint'), printers: [HOME, TRAVELLING] } })
    press('Just print it as it is')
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
