import type { Target } from '../src/places/looking'
import type { Save, Who } from '../src/rules/types'
import { describe, expect, it } from 'vitest'
import { ROOM_OF, whereIs } from '../src/places/people'
import { rooms } from '../src/places/rooms'
import { thingOf } from '../src/play/guide'
import { press } from '../src/play/press'
import { talkTo } from '../src/play/talk'
import { asksToday, canFind, fit, takeOn } from '../src/rules/jobs'
import { village } from '../src/rules/village'
import { partWords } from '../src/story/parts'
import * as told from '../src/story/told'
import { everywhere, fitted, saveWith } from './save-with'

const allParts = village.parts.map(({ id }) => id)
const broken = (id: string): Target => ({ thing: rooms[ROOM_OF[id]!].things.find(thing => thing.id === thingOf(id))! })
const findable = (save: Save) => allParts.filter(id => canFind(village, save, id))
const asking = (save: Save) => asksToday(village, save).map(({ id }) => id)
/** Walks up to it and presses A, with this many people in the room, each of them right beside it. */
function look(save: Save, id: string, ...beside: Who[]) {
  const target = broken(id)
  const at = 'thing' in target ? target.thing.at[0]! : { x: 0, y: 0 }
  return press(village, save, target, 0, beside.map(who => ({ who, at })))
}
/** The high street is open, nobody has asked for a thing, and Bex would sooner you had a look round first. */
const outOfTheGate = (changes: Partial<Save> = {}) => saveWith({ day: 2, open: ['home', 'street'], fitted: fitted('gate-handle'), lastFitted: { Bex: 1 }, ...changes })
const holding = (part: string, plastic: 'ASA' | 'PLA' | 'PETG' | 'TPU') => ({ asked: [part], measured: [part], carrying: [{ part, plastic }] })

/** Somebody always asks for these. The story turns on them, or it needs you to have been asked. */
const STORY = [
  'gate-handle',
  'tram-lever',
  'vent-clips',
  'lantern-clips',
  'big-wheel-gear',
  'station-clock-hand',
  'fair-organ-keys',
  'stall-pegs',
  'ticket-machine-gear',
  'works-door-crank',
  'pattern-drawer-pulls',
  'telescope-focus-knob',
  'dome-wheel',
  'walking-stick-foot',
  'lighthouse-door-handle',
  'lens-gear',
]

describe('what you can take on by looking at it', () => {
  it('is everything broken in your own place and on the high street, the minute the gate opens', () => {
    // 1. Set up: the first morning, before the handle goes on and after
    const saves = [saveWith(), outOfTheGate({ day: 1 })]

    // 2. Do one thing: see what can be found
    const [before, after] = saves.map(findable)

    // 3. Check: nothing at first, and then eleven, though only four people would ask today
    expect(before).toEqual([])
    expect(after).toHaveLength(11)
    expect(asking(saves[1]!)).toHaveLength(4)
  })

  it('is never one of the sixteen the story turns on', () => {
    // 1. Set up: December, when it is too early for nothing, everything open, and each part in turn the only thing left to mend
    const last = (id: string) => saveWith({ day: 50, place: 'works-3', hasTicket: true, open: everywhere, fitted: fitted(...allParts.filter(other => other !== id)) })

    // 2. Do one thing: see which cannot be found
    const never = allParts.filter(id => !canFind(village, last(id), id))
    const opensTheWay = village.parts.filter(({ opens }) => opens).map(({ id }) => id)

    // 3. Check: those sixteen, and every one that opens a new place is among them
    expect(never.sort()).toEqual([...STORY].sort())
    expect(opensTheWay.filter(id => !STORY.includes(id))).toEqual([])
  })

  it('is nothing you cannot walk to, and nothing in Nylon until Dov can sell it', () => {
    // 1. Set up: the harbour open with no ticket, then with one, then the allotments before and after Dov’s reel turns
    const harbour = outOfTheGate({ open: ['home', 'street', 'harbour'], fitted: fitted('gate-handle', 'tram-lever') })
    const allotments = { ...harbour, hasTicket: true, open: everywhere.slice(0, 4) }
    const withNylon = { ...allotments, fitted: fitted('gate-handle', 'tram-lever', 'reel-handle') }

    // 2. Do one thing: try the crane, and Pat’s seed drill
    const crane = [harbour, { ...harbour, hasTicket: true }].map(save => canFind(village, save, 'crane-switch'))
    const drill = [allotments, withNylon].map(save => canFind(village, save, 'seed-drill-wheel'))

    // 3. Check: no and then yes, both times
    expect(crane).toEqual([false, true])
    expect(drill).toEqual([false, true])
  })

  it('goes in the notebook once, and comes out when it is mended', () => {
    // 1. Set up: Pat’s letterbox, found
    const found = takeOn(village, outOfTheGate(), 'letterbox-flap')

    // 2. Do one thing: find it again, and mend it
    const again = takeOn(village, found, 'letterbox-flap')
    const mended = fit(village, { ...found, ...holding('letterbox-flap', 'ASA') }, 'letterbox-flap', 0)

    // 3. Check: the very same save, and then no trace of it in either list
    expect([found.asked, found.found]).toEqual([['letterbox-flap'], ['letterbox-flap']])
    expect(again).toBe(found)
    expect([mended.asked, mended.found, mended.fitted['letterbox-flap']?.plastic]).toEqual([[], [], 'ASA'])
  })
})

describe('a job you found yourself', () => {
  it('never stops whoever it belongs to asking for something else', () => {
    // 1. Set up: Sunita’s coffee machine in your notebook, once found and once because she asked
    const wants = { asked: ['steam-tap-knob'] }
    const saves = [outOfTheGate({ ...wants, found: ['steam-tap-knob'] }), outOfTheGate(wants)]

    // 2. Do one thing: see whether she would ask for her cup hooks
    const wouldAsk = saves.map(save => asking(save).includes('cup-hooks'))

    // 3. Check: she would, unless she has asked for something already
    expect(wouldAsk).toEqual([true, false])
  })

  it('never makes them wait longer to ask again, unless it is the first thing you ever did for them', () => {
    // 1. Set up: Pat’s scale, found, for somebody who last had something mended on day 2, and for a stranger
    const job = { day: 4, ...holding('parcel-scale-feet', 'TPU'), found: ['parcel-scale-feet'] }
    const saves = [outOfTheGate({ ...job, lastFitted: { Pat: 2 } }), outOfTheGate(job), outOfTheGate({ ...job, found: [], lastFitted: { Pat: 2 } })]

    // 2. Do one thing: fit it
    const waitsFrom = saves.map(save => fit(village, save, 'parcel-scale-feet', 0).lastFitted.Pat)

    // 3. Check: still from day 2, and from today for the stranger, and from today for one that was asked for
    expect(waitsFrom).toEqual([2, 4, 4])
  })
})

describe('looking at something broken that nobody has asked about', () => {
  it('puts it in your notebook, and explains that the first time only', () => {
    // 1. Set up: out of the gate, with the letterbox and Len’s radio both broken
    const save = outOfTheGate()

    // 2. Do one thing: look at one and then the other, with nobody about
    const first = look(save, 'letterbox-flap')
    const second = look(first.save, 'radio-knob')

    // 3. Check: both are in, and what is wrong with it is always said first
    expect(second.save.asked).toEqual(['letterbox-flap', 'radio-knob'])
    expect(first.says.map(({ words }) => words)).toEqual([partWords['letterbox-flap']!.broken, told.first.find[0]!.words])
    expect(second.says.map(({ words }) => words)).toEqual([partWords['radio-knob']!.broken, told.found[0]!.words])
  })

  it('has whoever it belongs to speak up, if they are standing there', () => {
    // 1. Set up: Len’s radio, with Len beside it, with Bex beside it, and with Len the other side of the room
    const save = outOfTheGate()
    const faraway = press(village, save, broken('radio-knob'), 0, [{ who: 'Len', at: { x: 90, y: 90 } }])

    // 2. Do one thing: look at it each time, and then talk to Len
    const [withLen, withBex] = [look(save, 'radio-knob', 'Len'), look(save, 'radio-knob', 'Bex')]
    const next = talkTo(village, withLen.save, 'Len')

    // 3. Check: he tells you himself, she does not, he does not shout, and he never tells you twice
    expect(withLen.says.slice(1)).toEqual(partWords['radio-knob']!.asks)
    expect([withBex, faraway].map(({ says }) => says.some(({ who }) => who))).toEqual([false, false])
    expect(next.says).toEqual([{ who: 'Len', words: partWords['radio-knob']!.waiting }])
  })

  it('says the gate comes first on the first morning', () => {
    // 1. Set up: the first morning, with the shelf in your cupboard broken as well
    const save = saveWith({ asked: ['gate-handle'] })

    // 2. Do one thing: look at it
    const after = look(save, 'shelf-pegs')

    // 3. Check: it can wait, and it is not in the notebook
    expect(after.says.at(-1)).toEqual(told.gateFirst[0])
    expect(after.save.asked).toEqual(['gate-handle'])
  })

  it('leaves the story’s own jobs until somebody asks, and says who is ready to', () => {
    // 1. Set up: the tram stop, on a day when Len would ask about it, and on one when he would not yet
    const ready = outOfTheGate({ day: 9, fitted: fitted('gate-handle', 'radio-knob') })
    const saves = [ready, { ...ready, lastFitted: { Len: 8 } }]

    // 2. Do one thing: look at the lever both times
    const after = saves.map(save => look(save, 'tram-lever'))

    // 3. Check: Len is after a word, and then only that somebody will be, and the notebook is still empty
    expect(after.map(({ says }) => says.at(-1))).toEqual([told.isAsking('Len')[0], told.toBeAsked[0]])
    expect(after.map(({ save }) => save.asked)).toEqual([[], []])
  })

  it('gives nothing away about the small door before the note comes', () => {
    // 1. Set up: October, with the works open, and nobody has met Ida
    const save = saveWith({ day: 40, place: 'shop', hasTicket: true, open: everywhere.slice(0, 7), fitted: fitted('gate-handle', 'works-door-crank') })

    // 2. Do one thing: look at the small door
    const { says } = look(save, 'telescope-focus-knob')

    // 3. Check: what you can see, and not a word more
    expect(says.map(({ words }) => words)).toEqual([partWords['telescope-focus-knob']!.broken])
  })
})

describe('talking to somebody about what you found', () => {
  it('gets you their next request first, then what they have to say about it, once', () => {
    // 1. Set up: you found Sunita’s coffee machine while she was out, and she would like her cups off the floor
    const save = outOfTheGate({ asked: ['steam-tap-knob'], found: ['steam-tap-knob'] })

    // 2. Do one thing: talk to her three times
    const first = talkTo(village, save, 'Sunita')
    const second = talkTo(village, first.save, 'Sunita')
    const third = talkTo(village, second.save, 'Sunita')

    // 3. Check: the news, then the machine, and then a reminder of one of them
    expect(first.says).toEqual(partWords['cup-hooks']!.asks)
    expect(second.says).toEqual(partWords['steam-tap-knob']!.asks)
    expect(third.save).toBe(second.save)
    expect([partWords['cup-hooks']!.waiting, partWords['steam-tap-knob']!.waiting]).toContain(third.says[0]!.words)
  })

  it('reminds you of a different one now and then, when you have several of theirs', () => {
    // 1. Set up: two of Mags’s jobs in your notebook, and a whole day of asking her
    const save = saveWith({ day: 6, open: everywhere.slice(0, 3), hasTicket: true, fitted: fitted('gate-handle', 'tram-lever'), asked: ['hatch-catch', 'net-floats'], seen: ['first-tram'] })
    const hours = Array.from({ length: 10 }, (_, hour) => ({ ...save, minute: 540 + hour * 11 }))

    // 2. Do one thing: talk to her each time
    const said = new Set(hours.map(each => talkTo(village, each, 'Mags').says.map(({ words }) => words).join()))

    // 3. Check: both, and nothing else
    expect(said).toEqual(new Set([partWords['hatch-catch']!.waiting, partWords['net-floats']!.waiting]))
  })
})

describe('where they are when you have found it', () => {
  it('is beside it, for the few who only ever speak of it there', () => {
    // 1. Set up: the pier is open, Kit had something mended yesterday, and you have found the candyfloss drum, or not
    const save = saveWith({ day: 12, minute: 600, place: 'garage', hasTicket: true, open: everywhere.slice(0, 5), fitted: fitted('gate-handle', 'tram-lever', 'crane-switch', 'reel-handle', 'salt-shaker-lid', 'big-wheel-gear'), lastFitted: { Kit: 11 } })

    // 2. Do one thing: look for Kit each time
    const at = [save, takeOn(village, save, 'candyfloss-guard')].map(each => whereIs(village, each, 'Kit')?.room)

    // 3. Check: at the chip shop, and then beside the drum
    expect(at).toEqual(['harbour', 'pier'])
  })

  it('is on the ladder for Wren, who gets up for the sign on the day the digger is mended', () => {
    // 1. Set up: the digger’s wheel went on this morning, and she is asleep with it
    const save = outOfTheGate({ day: 3, minute: 660, fitted: { ...fitted('gate-handle'), 'digger-wheel': { day: 3, plastic: 'PETG', pieces: 1 } } })
    const found = takeOn(village, save, 'missing-f')
    const mended = { ...found, asked: [], found: [], fitted: { ...found.fitted, 'missing-f': { day: 3, plastic: 'ASA' as const, pieces: 1 } } }

    // 2. Do one thing: look for her before you look at the sign, after, and once the F is up
    const at = [save, found, mended].map(each => whereIs(village, each, 'Wren')?.room ?? null)

    // 3. Check: nowhere, and then on the high street both times
    expect(at).toEqual([null, 'street', 'street'])
  })
})
