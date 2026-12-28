import type { OnADay } from '../src/play/whats-on'
import type { Save } from '../src/rules/types'
import { describe, expect, it } from 'vitest'
import { daysOnThePage, nextWithSomethingOn, whatsOn, yearSoFar } from '../src/play/whats-on'
import { allHeard } from '../src/rules/house'
import { newSave } from '../src/rules/save'
import { village } from '../src/rules/village'
import { scenes } from '../src/story/scenes'
import { everywhere, fitted, kerbOver, questsOver, saveWith } from './save-with'

/** What is on a day, by kind. */
const kindsOn = (save: Save, day: number) => whatsOn(village, save, day).map(({ kind }) => kind)
/** The one thing of this kind on a day. */
function on<Kind extends OnADay['kind']>(save: Save, day: number, kind: Kind) {
  return whatsOn(village, save, day).find((thing): thing is Extract<OnADay, { kind: Kind }> => thing.kind === kind)
}
/** Out of the gate, with the high street to go to. */
const out = (changes: Partial<Save> = {}) => saveWith({ day: 2, open: ['home', 'street'], fitted: fitted('gate-handle'), seen: ['first-morning'], ...changes })
/** The tram runs, and you have the ticket. */
const everythingSoFar = (changes: Partial<Save> = {}) => out({ day: 8, hasTicket: true, open: ['home', 'street', 'harbour'], fitted: fitted('gate-handle', 'radio-knob', 'tram-lever'), ...changes })

describe('what a day holds', () => {
  it('is something true on the very first morning of a new game', () => {
    // 1. Set up: a new game, with nothing done in it
    const save = newSave(1)

    // 2. Do one thing: look at today, and at what is next
    const today = whatsOn(village, save, save.day)
    const next = nextWithSomethingOn(village, save, save.day)

    // 3. Check: Bex is after a word, kerb day is on Wednesday, and Mending Morning is on Saturday
    expect(today).toEqual([{ kind: 'after-a-word', who: ['Bex'] }])
    expect(next).toEqual({ day: 3, first: { kind: 'kerb', youTookIt: false } })
    expect(nextWithSomethingOn(village, save, next!.day)).toMatchObject({ day: 6, first: { kind: 'big-day', big: { id: 'mending-morning' } } })
  })

  it('has every big day on it, this month and next', () => {
    // 1. Set up: every month of the year, from its first morning
    const months = Array.from({ length: 12 }, (_, index) => saveWith({ day: index * 7 + 1 }))

    // 2. Do one thing: read the two rows
    const counts = months.map(save => daysOnThePage(save).filter(day => kindsOn(save, day).includes('big-day')).length)

    // 3. Check: two on each page, and three when December is on it, because dinner is a day of its own
    expect(counts).toEqual([2, 2, 2, 2, 2, 2, 3, 3, 2, 2, 2, 2])
  })

  it('says when there is no way to a big day, and when all it needs is the ticket', () => {
    // 1. Set up: The Long Table is at the harbour. The tram is broken, then mended with no ticket, then you have one
    const lever = { open: ['home', 'street', 'harbour'] as Save['open'], fitted: fitted('gate-handle', 'tram-lever') }
    const saves = [out(), out(lever), out({ ...lever, hasTicket: true })]

    // 2. Do one thing: look at it on each
    const ways = saves.map(save => on(save, 13, 'big-day')!.noWay)

    // 3. Check: broken, then the ticket, then nothing in the way
    expect(ways).toEqual(['broken', 'ticket', null])
  })

  it('knows a big day that is over from one that is still going, and whether you went', () => {
    // 1. Set up: Mending Morning, a minute before noon, at noon, and the day after for somebody who went
    const saturday = [out({ day: 6, minute: 719 }), out({ day: 6, minute: 720 })]
    const sunday = out({ day: 7, bigDays: { 'mending-morning': { year: 1 } } })

    // 2. Do one thing: look at Saturday from each
    const seen = [...saturday, sunday].map(save => on(save, 6, 'big-day')!)

    // 3. Check: over at noon, and only the last one went
    expect(seen.map(({ isOver, youWent }) => [isOver, youWent])).toEqual([[false, false], [true, false], [true, true]])
  })

  it('has the first day a place can open, once you can walk up to the way in, and what it needs once they have asked', () => {
    // 1. Set up: the first morning, with the gate shut, then out on the high street, then with the lever asked for
    const saves = [newSave(1), out(), out({ day: 6, asked: ['tram-lever'] })]

    // 2. Do one thing: look at Saturday, when Len starts to think about his lever
    const places = saves.map(save => on(save, 6, 'place'))

    // 3. Check: nothing, then who to see and no more than that, then the thing itself
    const harbour = { kind: 'place', area: 'harbour', who: 'Len', needsTicket: false }
    expect(places).toEqual([undefined, { ...harbour, needs: null }, { ...harbour, needs: 'tram-lever' }])
  })

  it('says nothing about the small door at the works until there is a note under it', () => {
    // 1. Set up: Thursday in September with the works open, then the Monday in October when the note comes, before and after it is read
    const works = everythingSoFar({ day: 32, open: ['home', 'street', 'harbour', 'pier', 'station', 'works'], seen: scenes.map(({ id }) => id).filter(id => id !== 'the-note' && id !== 'meeting-ida') })
    const saves = [works, { ...works, day: 36 }, { ...works, day: 36, asked: ['telescope-focus-knob'] }]

    // 2. Do one thing: look at that Monday from each
    const places = saves.map(save => on(save, 36, 'place'))

    // 3. Check: not a word, twice, and then only what the note asks for
    expect(places.slice(0, 2)).toEqual([undefined, undefined])
    expect(places[2]).toMatchObject({ area: 'observatory', needs: 'telescope-focus-knob' })
  })

  it('says a place needs the ticket as well, but only once there is a tram to use it on', () => {
    // 1. Set up: the vent clips open the allotments from Monday in June. The tram is broken, then it runs, then you have a ticket
    const runs = { open: ['home', 'street', 'harbour'] as Save['open'], fitted: fitted('gate-handle', 'tram-lever') }
    const saves = [out(), out(runs), out({ ...runs, hasTicket: true })]

    // 2. Do one thing: look at that Monday
    const places = saves.map(save => on(save, 8, 'place')!)

    // 3. Check: the allotments each time, and the ticket only in the middle
    expect(places.map(({ area }) => area)).toEqual(['allotments', 'allotments', 'allotments'])
    expect(places.map(({ needsTicket }) => needsTicket)).toEqual([false, true, false])
  })

  it('has the stall every Saturday once it is up, and the market every Friday once it is lit', () => {
    // 1. Set up: Monday in September, with only Pat’s step and then with both
    const plain = everythingSoFar({ day: 29 })
    const both = everythingSoFar({ day: 29, fitted: fitted('gate-handle', 'tram-lever', 'stall-pegs', 'lantern-clips'), stock: { 'vent-clips': 2, 'cable-clips': 1 } })
    const weekly = (save: Save) => daysOnThePage(save).filter(day => kindsOn(save, day).some(kind => kind === 'stall' || kind === 'market'))

    // 2. Do one thing: read the page of each, and once more on the Sunday, with that week over and no stall opened in it
    const days = [weekly(plain), weekly(both), weekly({ ...both, day: 35 })]

    // 3. Check: two Saturdays, and then two Fridays as well, with what is in the box. Nothing is still down for a day that is over
    expect(days).toEqual([[34, 41], [33, 34, 40, 41], [40, 41]])
    expect([plain, both].map(save => on(save, 34, 'stall')!.pitch.area)).toEqual(['street', 'pier'])
    expect(on(both, 33, 'market')).toBeDefined()
    expect(on(both, 34, 'stall')).toEqual({ kind: 'stall', pitch: { area: 'pier', opens: 1020, closes: 1320 }, isOver: false, inTheBox: 3 })
  })

  it('has one stall a week, and it is over once it has been', () => {
    // 1. Set up: a Saturday evening after the stall, and the day after
    const saturday = everythingSoFar({ day: 34, minute: 1200, lastStall: 34, fitted: fitted('gate-handle', 'stall-pegs') })
    const sunday = { ...saturday, day: 35, minute: 420 }

    // 2. Do one thing: look at that Saturday from both
    const seen = [saturday, sunday].map(save => on(save, 34, 'stall')!.isOver)

    // 3. Check: over both times, and next Saturday’s is still to come
    expect(seen).toEqual([true, true])
    expect(on(sunday, 41, 'stall')!.isOver).toBe(false)
  })

  it('has a parcel on the morning it is due, and on today for as long as it waits on your step', () => {
    // 1. Set up: Wednesday at nine. One came yesterday, one comes at ten today, and two come tomorrow
    const due = (id: string, day: number, minute?: number) => ({ id, day, minute, spools: { PLA: 3 } })
    const save = out({ day: 3, minute: 540, deliveries: [due('one', 2), due('two', 3, 600), due('three', 4), due('four', 4)] })

    // 2. Do one thing: look at the three days
    const parcels = [2, 3, 4].map(day => whatsOn(village, save, day).filter(({ kind }) => kind === 'parcel'))

    // 3. Check: nothing on yesterday, both on today, and two together first thing tomorrow
    expect(parcels).toEqual([
      [],
      [{ kind: 'parcel', count: 1, isHere: true, minute: 420 }, { kind: 'parcel', count: 1, isHere: false, minute: 600 }],
      [{ kind: 'parcel', count: 2, isHere: false, minute: 420 }],
    ])
  })

  it('keeps what you mended, on the day you mended it', () => {
    // 1. Set up: two things on Monday, one on Tuesday, and one piece out of the eight of the lens gear
    const mended = (day: number) => ({ day, plastic: 'PLA' as const, pieces: 1 })
    const save = out({ day: 3, fitted: { 'shelf-pegs': mended(1), 'gate-handle': mended(1), 'radio-knob': mended(2), 'lens-gear': mended(2) } })

    // 2. Do one thing: look back at the two days
    const parts = [1, 2].map(day => on(save, day, 'mended')?.parts)

    // 3. Check: in the order of the pegboard, and nothing that is only part done
    expect(parts).toEqual([['gate-handle', 'shelf-pegs'], ['radio-knob']])
  })

  it('counts your jobs today, or says how long nobody needs you, and never says either of another day', () => {
    // 1. Set up: a day with two jobs, and one with nothing on until Friday, and nothing to hear in the house either
    const busy = out({ asked: ['radio-knob', 'cup-hooks'], apart: kerbOver })
    const empty = out({ open: ['home'], lastFitted: { Bex: 2 }, seed: 7, seen: ['first-morning', ...allHeard(village)], apart: kerbOver })

    // 2. Do one thing: look at today and tomorrow in both
    const [busyToday, busyTomorrow, emptyToday, emptyTomorrow] = [busy, busy, empty, empty].map((save, index) => whatsOn(village, save, save.day + index % 2))

    // 3. Check: only today says anything
    expect(busyToday).toContainEqual({ kind: 'to-mend', count: 2 })
    expect(emptyToday).toContainEqual({ kind: 'quiet', until: 5 })
    expect([busyTomorrow, emptyTomorrow]).toEqual([[], []])
  })

  it('has the side quests you said yes to on today, apart from what is broken', () => {
    // 1. Set up: a knob to mend, the bird to make for Kit’s gull, and Joyce’s owl not looked at yet
    const save = everythingSoFar({ day: 30, asked: ['radio-knob', 'decoy-bird'], quests: { 'the-gull': { step: 3, day: 28, answer: 'owl' }, 'owl-box': { step: 1, day: 30 } } })

    // 2. Do one thing: look at today, and at tomorrow
    const [today, tomorrow] = [30, 31].map(day => whatsOn(village, save, day))

    // 3. Check: one thing to mend, not two, and both quests, the longest first. Tomorrow says nothing about either
    expect(today).toContainEqual({ kind: 'to-mend', count: 1 })
    expect(today).toContainEqual({ kind: 'quests', going: ['the-gull', 'owl-box'] })
    expect(tomorrow!.filter(({ kind }) => kind === 'quests' || kind === 'to-mend')).toEqual([])
  })

  it('keeps what you made for a side quest too, and does not call it mending', () => {
    // 1. Set up: a knob mended and a bird made on the same Sunday
    const wentIn = (day: number) => ({ day, plastic: 'ASA' as const, pieces: 1 })
    const save = everythingSoFar({ day: 30, fitted: { 'gate-handle': wentIn(1), 'radio-knob': wentIn(28), 'decoy-bird': wentIn(28) }, quests: { 'the-gull': { step: 4, day: 27, answer: 'owl' } } })

    // 2. Do one thing: look back at that Sunday
    const sunday = whatsOn(village, save, 28)

    // 3. Check: the knob was mended, and the bird was made, for the gull
    expect(sunday).toContainEqual({ kind: 'mended', parts: ['radio-knob'] })
    expect(sunday).toContainEqual({ kind: 'made', part: 'decoy-bird', quest: 'the-gull' })
  })

  it('never says when a side quest will come, or that somebody you said “Not now” to will ask again', () => {
    // 1. Set up: the last week of December with the sledge to come in January, and Kit told “Not now” this morning. And the same for somebody those two will never ask
    const waiting = everythingSoFar({ day: 53, open: everywhere, quests: { ...questsOver, 'the-sledge': { step: 0, day: 1 }, 'the-gull': { step: 0, day: 53 } } })
    const over = { ...waiting, quests: questsOver }

    // 2. Do one thing: read every day to come, in both
    const pages = [waiting, over].map(save => daysOnThePage(save).filter(day => day > save.day).map(day => whatsOn(village, save, day)))

    // 3. Check: the same page
    expect(pages[0]).toEqual(pages[1])
  })

  it('gives nothing away that nobody could know', () => {
    // 1. Set up: a handle in the wrong plastic that will crack on Thursday, and the same with no crack to come
    const sound = out({ day: 3 })
    const cracking = { ...sound, cracks: [{ part: 'gate-handle', day: 4 }] }

    // 2. Do one thing: read the whole page of each
    const pages = [sound, cracking].map(save => daysOnThePage(save).map(day => whatsOn(village, save, day)))

    // 3. Check: the same page
    expect(pages[1]).toEqual(pages[0])
  })
})

describe('the next thing on the calendar', () => {
  it('is never one that is over', () => {
    // 1. Set up: Sunday in May, the day after Mending Morning, with the harbour open
    const save = everythingSoFar({ day: 7, open: ['home', 'street', 'harbour', 'allotments'], apart: kerbOver })

    // 2. Do one thing: ask from last Monday, and from today
    const next = [1, 7].map(day => nextWithSomethingOn(village, save, day)?.day)

    // 3. Check: the Thursday Kit’s queue starts is nobody’s to say, so The Long Table
    expect(next).toEqual([13, 13])
  })

  it('looks past the end of the page, so that there is one for the last day on it, whatever month it is', () => {
    // 1. Set up: the first morning of every month, by somebody with nowhere to go but the high street
    const months = Array.from({ length: 12 }, (_, index) => out({ day: index * 7 + 1, apart: kerbOver }))

    // 2. Do one thing: ask from the last day of next month
    const next = months.map((save) => {
      const last = daysOnThePage(save).at(-1)!
      return { ...nextWithSomethingOn(village, save, last)!, last }
    })

    // 3. Check: something, always in the seven days after it, and never the day itself
    expect(next.every(({ day, last }) => day > last && day <= last + 7)).toBe(true)
    expect(next.every(({ first }) => first.kind === 'big-day' || first.kind === 'stall')).toBe(true)
  })
})

describe('the row of twelve months', () => {
  it('starts in May, and keeps the big days you went to this year', () => {
    // 1. Set up: August in the second year. You went to the fete this year, and to The Long Table only last year
    const save = saveWith({ day: 84 + 22, bigDays: { 'fete': { year: 2 }, 'long-table': { year: 1 } } })

    // 2. Do one thing: read the year
    const year = yearSoFar(save)

    // 3. Check: three months over, one now, and one picture
    expect(year.map(({ month }) => month).slice(0, 4)).toEqual(['May', 'June', 'July', 'August'])
    expect(year.filter(({ isOver }) => isOver)).toHaveLength(3)
    expect(year.filter(({ isNow }) => isNow).map(({ month }) => month)).toEqual(['August'])
    expect(year.flatMap(({ month, youWentTo }) => youWentTo.map(({ id }) => [month, id]))).toEqual([['July', 'fete']])
  })
})
