import type { Target } from '../src/places/looking'
import type { Save } from '../src/rules/types'
import { describe, expect, it } from 'vitest'
import { ROOM_OF } from '../src/places/people'
import { rooms } from '../src/places/rooms'
import { thingOf } from '../src/play/guide'
import { press } from '../src/play/press'
import { BEDTIME, monthOf } from '../src/rules/calendar'
import { sleep } from '../src/rules/day'
import { find } from '../src/rules/items'
import { asksToday, canFind, fit, measure, pickUp } from '../src/rules/jobs'
import { startPrint } from '../src/rules/printing'
import { decodeSave } from '../src/rules/save'
import { village } from '../src/rules/village'
import { partWords } from '../src/story/parts'
import * as told from '../src/story/told'
import { everywhere, fitted, plenty, saveWith } from './save-with'

const allParts = village.parts.map(({ id }) => id)
const inTime = village.parts.filter(({ from }) => from !== undefined)
/** Everything mended but this one, so all that is ever in its way is the day. */
const onlyThis = (id: string, day: number, changes: Partial<Save> = {}) => saveWith({ day, place: 'works-3', hasTicket: true, open: everywhere, fitted: fitted(...allParts.filter(other => other !== id)), ...changes })
const thingFor = (id: string): Target => ({ thing: rooms[ROOM_OF[id]!].things.find(thing => thing.id === thingOf(id))! })
const wordsOf = (save: Save, id: string) => press(village, save, thingFor(id), 0).says.map(({ words }) => words)

describe('a repair with a day of its own', () => {
  it('cannot be asked for or found the day before, and can on the day', () => {
    // 1. Set up: every repair with a `from`, as the last thing left to mend, on the day before it and on the day
    const days = inTime.map(({ id, from }) => [from! - 1, from!].map(day => onlyThis(id, day)))

    // 2. Do one thing: see who asks for it, and whether you could take it on yourself
    const asked = days.map((saves, index) => saves.map(save => asksToday(village, save).some(({ id }) => id === inTime[index]!.id)))
    const found = days.map((saves, index) => saves.map(save => canFind(village, save, inTime[index]!.id)))

    // 3. Check: never before, and always after, though the big ones are only ever asked for
    expect(inTime.length).toBeGreaterThan(20)
    expect(asked).toEqual(inTime.map(() => [false, true]))
    expect(found).toEqual(inTime.map(({ findAfter }) => [false, findAfter !== undefined]))
  })

  it('says why it can wait when you look at it too early, and stays out of the notebook', () => {
    // 1. Set up: all of them but the tram lever, the day before
    const waiting = inTime.filter(({ id }) => id !== 'tram-lever')

    // 2. Do one thing: look at each
    const looks = waiting.map(({ id, from }) => ({ id, save: onlyThis(id, from! - 1) })).map(({ id, save }) => ({ id, save, after: press(village, save, thingFor(id), 0) }))

    // 3. Check: what is broken, then why it can wait, and nothing else changes
    expect(looks.map(({ after }) => after.says.map(({ words }) => words))).toEqual(looks.map(({ id }) => [partWords[id]!.broken, partWords[id]!.notYet]))
    expect(looks.filter(({ save, after }) => after.save !== save)).toEqual([])
  })

  it('has a line for looking too early, and nothing else has', () => {
    // 1. Set up: every part with words of its own
    const withALine = Object.keys(partWords).filter(id => partWords[id]!.notYet)

    // 2. Do one thing: list the ones that have to wait for a day, less the tram lever
    const waiting = inTime.map(({ id }) => id).filter(id => id !== 'tram-lever')

    // 3. Check: the same ones
    expect(withALine.sort()).toEqual(waiting.sort())
  })

  it('has the tram stop say what it always has, before Len asks', () => {
    // 1. Set up: day five, a day before Len is ready to ask, with the radio mended
    const save = saveWith({ day: 5, open: ['home', 'street'], fitted: fitted('gate-handle', 'radio-knob') })

    // 2. Do one thing: look at the lever
    const words = wordsOf(save, 'tram-lever')

    // 3. Check: the same two lines as before there were months
    expect(words).toEqual([partWords['tram-lever']!.broken, ...told.toBeAsked.map(line => line.words)])
  })
})

describe('a village from before the months', () => {
  it('is in the month its day says, and can finish what is in its notebook, however early', () => {
    // 1. Set up: day 20 in the old game, with the works door already asked for, stored as text
    const before = onlyThis('works-door-crank', 20, { asked: ['works-door-crank'], spools: plenty, printers: [{ id: 'printer-1', kind: 'large', job: null }] })
    const opened = decodeSave(village, JSON.stringify(before))
    if (!opened.ok)
      throw new Error('It did not open')

    // 2. Do one thing: measure it, print it and fit it
    const printed = startPrint(village, measure(opened.value, 'works-door-crank'), 'printer-1', 'works-door-crank', find(village, 'works-door-crank').plastic)
    const { part, plastic } = printed.printers[0]!.job!
    const holding = pickUp({ ...printed, printers: opened.value.printers, shelf: [{ part, plastic }] }, part)
    const after = fit(village, holding, 'works-door-crank', 0)

    // 3. Check: July, with everything it had, and the works open
    expect([monthOf(opened.value.day), opened.value]).toEqual(['July', before])
    expect(after.fitted['works-door-crank']?.day).toBe(20)
  })

  it('carries on from day nine with the harbour open and nothing undone, on the first version of the save', () => {
    // 1. Set up: a real village from the old game, with some of it mended months early, and three early jobs half way: one on the
    // printer, one in your hand and one only just asked for. None of what has been added to a save since is in it
    const mended = [['gate-handle', 1], ['radio-knob', 1], ['digger-wheel', 1], ['cup-hooks', 1], ['letterbox-flap', 2], ['missing-f', 2], ['printer-feet', 4], ['steam-tap-knob', 4], ['tram-lever', 4], ['hatch-catch', 4], ['crane-switch', 4], ['reel-handle', 5], ['salt-shaker-lid', 5], ['shelf-pegs', 7], ['fender-plugs', 7], ['vent-clips', 8], ['queue-post-tops', 8], ['hive-spacers', 8], ['scarecrow-hand', 8]] as const
    const early = ['tide-clock-hand', 'hive-roof-catch', 'fog-bell-pad']
    const fittedThen = Object.fromEntries(mended.map(([id, day]) => [id, { day, plastic: find(village, id).plastic, pieces: 1 }]))
    const stored = {
      version: 1,
      seed: 4,
      day: 9,
      minute: 640,
      cash: 344,
      open: ['home', 'street', 'harbour', 'allotments'],
      hasTicket: true,
      place: 'garage',
      asked: early,
      measured: [...mended.map(([id]) => id), 'tide-clock-hand', 'hive-roof-catch'],
      found: [],
      fitted: fittedThen,
      lastFitted: { Bex: 7, Len: 4, Marta: 1, Sunita: 4, Pat: 8, Wren: 8, Mags: 4, Noor: 7, Dov: 5, Kit: 8, Joyce: 8 },
      cracks: [{ part: 'fender-plugs', day: 11 }],
      printers: [{ id: 'printer-1', kind: 'small', job: { part: 'tide-clock-hand', plastic: 'ASA', left: 30, takes: 60 } }],
      spools: { PLA: 4, PETG: 3, TPU: 6, ASA: 1, Nylon: 9 },
      shelf: [],
      carrying: [{ part: 'hive-roof-catch', plastic: 'ASA' }],
      canCarry: 2,
      gear: [],
      orders: [],
      nextOrder: 32,
      stock: { 'cable-clips': 1 },
      friends: [],
      lastStall: 0,
      today: [],
      seen: ['first-morning', 'len-ticket', 'len-aboard'],
    }

    // 2. Do one thing: open it, fit the catch, and go to bed twice
    const opened = decodeSave(village, JSON.stringify(stored))
    if (!opened.ok)
      throw new Error(opened.detail)
    const evening = fit(village, opened.value, 'hive-roof-catch', 0)
    const later = [1, 2].reduce(save => sleep(village, { ...save, minute: BEDTIME }), evening)

    // 3. Check: June, every field as it was but the order book, which is boxes now, the catch in with its hook brass and the clock hand made. The plugs have cracked, and wait their turn behind it, and all the rest is still mended
    expect(monthOf(opened.value.day)).toBe('June')
    const { version: _version, orders: _orders, nextOrder: _nextOrder, ...same } = stored
    expect(opened.value).toMatchObject({ ...same, boxes: [] })
    expect(later.fitted).toEqual({ ...fittedThen, 'hive-roof-catch': { day: 9, plastic: 'ASA', pieces: 1, isNeat: true } })
    expect(later.shelf.map(({ part }) => part)).toEqual(['tide-clock-hand'])
    expect([later.day, later.open, later.hasTicket]).toEqual([11, stored.open, true])
    expect([later.asked, later.cracks]).toEqual([['tide-clock-hand', 'fog-bell-pad'], stored.cracks])
  })
})
