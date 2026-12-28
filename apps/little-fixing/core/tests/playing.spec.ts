import type { Target } from '../src/places/looking'
import type { RoomId } from '../src/places/types'
import type { Who } from '../src/rules/types'
import { describe, expect, it } from 'vitest'
import { describe as describeRoom } from '../src/places/describe'
import { whereIs } from '../src/places/people'
import { rooms } from '../src/places/rooms'
import { guide, thingOf } from '../src/play/guide'
import { labelFor, press } from '../src/play/press'
import { talkTo, wantsYou } from '../src/play/talk'
import { asksToday } from '../src/rules/jobs'
import { village } from '../src/rules/village'
import { isUnsigned, partWords } from '../src/story/parts'
import * as told from '../src/story/told'
import { downTheLine, everywhere, fitted, printers, saveWith } from './save-with'

const thing = (room: RoomId, id: string): Target => ({ thing: rooms[room].things.find(candidate => candidate.id === id)! })
const gate = thing('garden', thingOf('gate-handle'))
const person = (who: Who): Target => ({ who })

describe('what A does', () => {
  it('calls the shop empty until it is yours', () => {
    // 1. Set up: the shop's door on the high street, before you can afford it and once it is bought
    const shop: Target = { door: rooms.street.doors.find(({ to }) => to.room === 'shop')! }
    const at = { x: 38, y: 10 }

    // 2. Do one thing: read what A says at it, and what a screen reader says about it
    const label = labelFor(village, saveWith({ place: 'garage' }), shop)
    const heard = [saveWith({ place: 'garage' }), saveWith({ place: 'shop' })].map(save => describeRoom(rooms.street, save, at, 'up', [], null))

    // 3. Check: empty, empty, yours
    expect(label).toBe('Look at the empty shop')
    expect(heard[0]).toContain('The empty shop ahead.')
    expect(heard[1]).toContain('Your shop ahead.')
  })

  it('measures, then does nothing much, then fits, as a job moves on', () => {
    // 1. Set up: the same gate before you are asked, asked, measured, and with the handle in your pocket
    const asked = saveWith({ asked: ['gate-handle'] })
    const measured = saveWith({ asked: ['gate-handle'], measured: ['gate-handle'] })
    const held = saveWith({ ...measured, carrying: [{ part: 'gate-handle', plastic: 'ASA' }] })

    // 2. Do one thing: look at what A says each time
    const labels = [saveWith(), asked, measured, held].map(save => labelFor(village, save, gate))

    // 3. Check: look, measure, look, fit
    expect(labels).toEqual(['Look at the gate', 'Measure the gate', 'Look at the gate', 'Fit the handle'])
  })

  it('says the light is on only when the last of the eight pieces is in', () => {
    // 1. Set up: the telescope on the quay, with seven pieces of the lamp gear fitted, and with all eight
    const gear = fitted('lens-gear')['lens-gear']!
    const [seven, eight] = [7, 8].map(pieces => saveWith({ fitted: { 'lens-gear': { ...gear, pieces } } }))
    const { use } = rooms.harbour.things.find(({ id }) => id === 'telescope')!
    const later = use.kind === 'look' ? use.later!.find(({ after }) => after === 'lens-gear')!.says : []

    // 2. Do one thing: look through it both times
    const said = [seven!, eight!].map(save => press(village, save, thing('harbour', 'telescope'), 0.5).says.map(({ words }) => words))

    // 3. Check: the old words, and then the new ones
    expect(said[0]).not.toEqual(later)
    expect(said[1]).toEqual(later)
  })

  it('opens the measuring page for a thing somebody has asked about', () => {
    // 1. Set up: Bex has asked for the handle
    const save = saveWith({ asked: ['gate-handle'] })

    // 2. Do one thing: press A at the gate
    const outcome = press(village, save, gate, 0.5)

    // 3. Check: the page, and nothing written down yet
    expect(outcome).toEqual({ save, says: [], then: { kind: 'measure', part: 'gate-handle' } })
  })

  it('pays you, and says how many hooks are left only at the start and the end', () => {
    // 1. Set up: the first job of all, and one half way through the game
    const first = saveWith({ asked: ['gate-handle'], measured: ['gate-handle'], carrying: [{ part: 'gate-handle', plastic: 'ASA' }] })
    const half = { ...first, fitted: fitted(...village.parts.slice(1, 30).map(({ id }) => id)) }

    // 2. Do one thing: fit the handle in both
    const [atFirst, later] = [first, half].map(save => press(village, save, gate, 0.5))

    // 3. Check: £5 each time, and the pegboard is only mentioned the first time
    expect(atFirst!.save.cash - first.cash).toBe(5)
    expect(atFirst!.says).toEqual(expect.arrayContaining(told.onThePegboard(59)))
    expect(later!.says).toHaveLength(atFirst!.says.length - told.onThePegboard(59).length)
  })

  it('pays for the knob in the note without a name, until you have met whoever wrote it', () => {
    // 1. Set up: the knob in your hand at the little door, before the hill, and a new one long after it
    const save = saveWith({ asked: ['telescope-focus-knob'], measured: ['telescope-focus-knob'], carrying: [{ part: 'telescope-focus-knob', plastic: 'PETG' }] })
    const door = thing('works', thingOf('telescope-focus-knob'))

    // 2. Do one thing: leave it there, and see whether the job is still unsigned either side of the meeting
    const { save: after, says } = press(village, save, door, 0.5)
    const unsigned = [[], ['meeting-ida']].map(seen => isUnsigned({ seen }, 'telescope-focus-knob'))

    // 3. Check: the £50 is there, nobody is named, and only the meeting signs the note
    expect(after.cash - save.cash).toBe(50)
    expect(says).toEqual(expect.arrayContaining(told.leftForYou(50)))
    expect(says.map(({ words }) => words).join(' ')).not.toContain('Ida')
    expect(unsigned).toEqual([true, false])
  })

  it('puts nothing between Ida’s last word about the gear and what Len says next, even when it is the last hook', () => {
    // 1. Set up: everything else mended, seven pieces in, and the eighth in your arms with Ida beside you
    const gear = { ...fitted('lens-gear')['lens-gear']!, pieces: 7 }
    const save = saveWith({
      fitted: { ...fitted(...village.parts.map(({ id }) => id)), 'lens-gear': gear },
      asked: ['lens-gear'],
      measured: ['lens-gear'],
      carrying: [{ part: 'lens-gear', plastic: 'Nylon' }],
    })

    // 2. Do one thing: put it in
    const { save: after, says } = press(village, save, thing('lens-room', thingOf('lens-gear')), 0.5, [{ who: 'Ida', at: { x: 0, y: 0 } }])

    // 3. Check: all eight are in, and all you hear is her
    expect(after.fitted['lens-gear']!.pieces).toBe(8)
    expect(says).toEqual(partWords['lens-gear']!.fitted)
  })

  it('leaves out what somebody would have said if they are not in the room', () => {
    // 1. Set up: the handle, with Bex beside you and with only Len there
    const save = saveWith({ asked: ['gate-handle'], measured: ['gate-handle'], carrying: [{ part: 'gate-handle', plastic: 'ASA' }] })
    const { at } = rooms.garden.spots['by-gate-handle']!

    // 2. Do one thing: fit it in front of each
    const [withBex, withLen] = (['Bex', 'Len'] as const).map(who => press(village, save, gate, 0.5, [{ who, at }]).says.map(line => line.who))

    // 3. Check: Bex speaks when she is there, and nobody speaks for her when she is not
    expect(withBex).toContain('Bex')
    expect(withLen).not.toContain('Bex')
  })

  it('picks up everything that is ready in one go, and stops when your hands are full', () => {
    // 1. Set up: two finished parts and one pair of hands, and then a backpack
    const shelf = [{ part: 'radio-knob', plastic: 'PETG' }, { part: 'letterbox-flap', plastic: 'PETG' }] as const
    const hands = saveWith({ asked: ['radio-knob', 'letterbox-flap'], shelf: [...shelf] })
    const bag = { ...hands, canCarry: 4 }

    // 2. Do one thing: press A at the shelf in both
    const [one, both] = [hands, bag].map(save => press(village, save, thing('bedroom', 'shelf'), 0).save.carrying.length)

    // 3. Check: one, and both
    expect([one, both]).toEqual([1, 2])
  })
})

describe('a printer that is busy', () => {
  const job = { part: 'gate-handle', plastic: 'PETG' as const, left: 20, takes: 40 }

  it('opens its page, to show how far it has got', () => {
    // 1. Set up: a gate handle half way up, on the printer in your bedroom
    const save = saveWith({ printers: [{ ...printers(1)[0]!, job }] })

    // 2. Do one thing: press A at it
    const { says, then, save: after } = press(village, save, thing('bedroom', 'printer-0'), 0)

    // 3. Check: the page, with nobody saying anything first, and nothing is changed by looking
    expect(then).toEqual({ kind: 'printer', printer: 'printer-1' })
    expect(says).toEqual([])
    expect(after).toBe(save)
  })

  it('does the same at the workbench the travelling one is plugged into, and says so at any other', () => {
    // 1. Set up: the travelling printer, busy at the harbour
    const save = saveWith({ open: everywhere, printers: [...printers(1), { id: 'bag', kind: 'travelling', job: { ...job, bench: 'harbour' } }] })
    const benches = Object.values(rooms).flatMap(({ things }) => things.filter(({ use }) => use.kind === 'bench'))

    // 2. Do one thing: press A at every workbench there is
    const opened = benches.map(bench => ({ bench: bench.use, outcome: press(village, save, { thing: bench }, 0) }))

    // 3. Check: one page, at the right one, and a few words at the others
    const pages = opened.filter(({ outcome }) => outcome.then)
    expect(pages.map(({ outcome }) => outcome.then)).toEqual([{ kind: 'printer', printer: 'bag', bench: 'harbour' }])
    expect(opened.filter(({ outcome }) => !outcome.then).every(({ outcome }) => outcome.says === told.benchElsewhere)).toBe(true)
    expect(opened.length).toBeGreaterThan(1)
  })
})

describe('the lens gear', () => {
  const pieces = saveWith({
    asked: ['lens-gear'],
    measured: ['lens-gear'],
    canCarry: 4,
    carrying: [{ part: 'lens-gear', plastic: 'Nylon' }, { part: 'lens-gear', plastic: 'Nylon' }],
    shelf: [{ part: 'lens-gear', plastic: 'Nylon' }, { part: 'plant-pots', plastic: 'ASA', for: 'box-1' }],
  })

  it('leaves the printers and the shelf working while you hold two pieces and the next one waits', () => {
    // 1. Set up: two pieces in your backpack, another on the shelf, a box to tape up, and an idle printer
    const printer = thing('bedroom', 'printer-0')
    const shelf = thing('bedroom', 'shelf')

    // 2. Do one thing: press A at each
    const [atPrinter, atShelf] = [printer, shelf].map(target => press(village, pieces, target, 0))

    // 3. Check: the printer opens, the box is taped up, and nobody says your hands are full
    expect([labelFor(village, pieces, printer), labelFor(village, pieces, shelf)]).toEqual(['Use the printer', 'Tape up the boxes'])
    expect(atPrinter!.then).toEqual({ kind: 'printer', printer: 'printer-1' })
    expect(atShelf!.save.carrying).toHaveLength(3)
  })

  it('says your hands are full when a piece is all there is on the shelf', () => {
    // 1. Set up: the same, without the box
    const save = { ...pieces, shelf: pieces.shelf.slice(0, 1) }

    // 2. Do one thing: press A at the shelf
    const outcome = press(village, save, thing('bedroom', 'shelf'), 0)

    // 3. Check: that, and nothing moved
    expect(outcome).toEqual({ save, says: told.handsFull })
  })
})

describe('talking to somebody', () => {
  it('gives you their job, and after that reminds you what they are waiting for', () => {
    // 1. Set up: the street is open, and Len would like his radio back
    const save = saveWith({ day: 2, open: ['home', 'street'], fitted: fitted('gate-handle') })
    const waiting = wantsYou(village, save)

    // 2. Do one thing: talk to Len twice
    const first = talkTo(village, save, 'Len')
    const second = talkTo(village, first.save, 'Len')

    // 3. Check: the job is in the notebook, his bubble has gone, and the second time is the reminder
    expect(waiting).toContain('Len')
    expect(first.says).toEqual(partWords['radio-knob']!.asks)
    expect(first.save.asked).toEqual(['radio-knob'])
    expect(wantsYou(village, first.save)).not.toContain('Len')
    expect(second).toEqual({ save: first.save, says: [{ who: 'Len', words: partWords['radio-knob']!.waiting }] })
  })

  it('hands over a second one of something you mended long ago, for what it sells for', () => {
    // 1. Set up: after the ending, Len would like another knob, and it is in your pocket
    const everything = fitted(...village.parts.map(({ id }) => id))
    const save = saveWith({ day: 90, open: everywhere, fitted: everything, asked: ['radio-knob'], measured: ['radio-knob'], carrying: [{ part: 'radio-knob', plastic: 'ASA' }], seen: ['kits-plan', 'the-light'] })
    const { sells } = village.parts.find(({ id }) => id === 'radio-knob')!

    // 2. Do one thing: press A on Len
    const label = labelFor(village, save, person('Len'))
    const { save: after } = press(village, save, person('Len'), 0)

    // 3. Check: given and paid for, and the pegboard still says the day you first mended it, on a brass hook now
    expect(label).toBe('Give Len the knob')
    expect([after.cash - save.cash, after.carrying, after.asked]).toEqual([sells, [], []])
    expect(after.fitted['radio-knob']).toEqual({ ...everything['radio-knob'], isNeat: true })
  })
})

describe('what to do next', () => {
  it('follows one job from the gate to the printer and back', () => {
    // 1. Set up: the handle at each stage
    const asked = saveWith({ seen: ['first-morning'], asked: ['gate-handle'] })
    const measured = { ...asked, measured: ['gate-handle'] }
    const job = { part: 'gate-handle', plastic: 'ASA', left: 40, takes: 40 } as const
    const printing = { ...measured, printers: [{ ...printers(1)[0]!, job }] }
    const ready = { ...measured, shelf: [{ part: 'gate-handle', plastic: 'ASA' as const }] }
    const held = { ...measured, carrying: ready.shelf }

    // 2. Do one thing: ask what is next at each
    const steps = [asked, measured, printing, ready, held].map(save => guide(village, save))

    // 3. Check: the words, and where the footprints go
    expect(steps.map(({ words }) => words)).toEqual([
      'Measure the gate, at the end of the path',
      'Print the handle',
      'Printing the handle, ready at 7:40am',
      'The handle is ready',
      'Fit the handle, at the end of the path',
    ])
    expect(steps.map(({ to }) => to && 'room' in to ? to.room : null)).toEqual(['garden', 'bedroom', null, 'bedroom', 'garden'])
  })

  it('shows the way to the job you asked about, before one that is nearer done', () => {
    // 1. Set up: the flap is in your hand, and you asked to be shown the radio
    const save = saveWith({ open: ['home', 'street'], asked: ['radio-knob', 'letterbox-flap'], measured: ['letterbox-flap'], carrying: [{ part: 'letterbox-flap', plastic: 'PETG' }] })

    // 2. Do one thing: ask with and without
    const [byItself, shown] = [guide(village, save), guide(village, save, 'radio-knob')]

    // 3. Check: the flap first by itself, and the radio when you asked for it
    expect([byItself.words.includes(partWords['letterbox-flap']!.carry), shown.words.includes(partWords['radio-knob']!.thing)]).toEqual([true, true])
  })

  it('sends you to a note, and keeps quiet about who wrote it', () => {
    // 1. Set up: everything the knob waits for is done, and everything down the line, and nobody has met Ida
    const done = village.parts.filter(({ area }) => ['home', 'street', 'harbour', 'allotments', 'pier', 'station'].includes(area)).map(({ id }) => id)
    const save = saveWith({ day: 40, place: 'shop', hasTicket: true, open: everywhere.slice(0, 7), fitted: fitted(...done, 'works-door-crank', 'pattern-drawer-pulls', 'canteen-urn-tap', 'belt-roller', 'skylight-catch', ...downTheLine), seen: ['first-morning'] })
    const couldAsk = asksToday(village, save).map(({ id }) => id)

    // 2. Do one thing: ask what is next, and where Ida is
    const { words } = guide(village, save)

    // 3. Check: the works, and not a word about Ida
    expect(couldAsk).toEqual(['telescope-focus-knob'])
    expect(words).toBe('There’s something at Unit 4')
    expect(whereIs(village, save, 'Ida')).toBeNull()
  })

  it('says what you are saving up for when nobody needs anything, and leads to bed', () => {
    // 1. Set up: day two, too soon for Bex to ask again, and then past bedtime
    const quiet = saveWith({ day: 2, open: ['home'], fitted: fitted('gate-handle'), lastFitted: { Bex: 1 } })

    // 2. Do one thing: ask in the morning, and at 9 at night
    const [morning, night] = [quiet, { ...quiet, minute: 21 * 60 }].map(save => guide(village, save))

    // 3. Check: what the wait is for, and bed both times, because there is nowhere else to go round to
    const bed = { room: 'bedroom', thing: 'bed' }
    expect(morning).toEqual({ words: 'Saving up for the garage, £120', to: bed })
    expect(night).toEqual({ words: 'Bed, whenever you like', to: bed })
  })
})
