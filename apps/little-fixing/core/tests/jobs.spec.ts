import type { AreaId, Part, Save } from '../src/rules/types'
import { describe, expect, it } from 'vitest'
import { passTime, sleep } from '../src/rules/day'
import { everyPart, find, isDone } from '../src/rules/items'
import { ask, asksToday, fit, measure, pickUp } from '../src/rules/jobs'
import { startPrint } from '../src/rules/printing'
import { newSave } from '../src/rules/save'
import { village } from '../src/rules/village'
import { afterwards, everywhere, fitted, saveWith } from './save-with'

const ids = (parts: Part[]) => parts.map(part => part.id)
const holdingHandle = (plastic: 'ASA' | 'PLA') => saveWith({ asked: ['gate-handle'], measured: ['gate-handle'], carrying: [{ part: 'gate-handle', plastic }] })

describe('the first morning', () => {
  it('starts with the gate and nothing else', () => {
    // 1. Set up: a brand new game
    const save = newSave(1)

    // 2. Do one thing: see who needs something
    const asking = ids(asksToday(village, save))

    // 3. Check: only the gate handle, with £22 and four prints of everything but Nylon to do it with
    expect(asking).toEqual(['gate-handle'])
    expect([save.cash, save.spools]).toEqual([22, { PLA: 4, PETG: 4, TPU: 4, ASA: 4, Nylon: 0 }])
  })
})

describe('fit', () => {
  it('opens the high street when the gate handle goes on', () => {
    // 1. Set up: day one, holding a finished gate handle
    const save = holdingHandle('ASA')

    // 2. Do one thing: fit it
    const after = fit(village, save, 'gate-handle', 0)

    // 3. Check: the street is open, and Bex has paid
    expect(after.open).toContain('street')
    expect(after.cash).toBe(27)
  })

  it('does nothing when you are not holding the part', () => {
    // 1. Set up: Bex has asked, but your hands are empty
    const save = saveWith({ asked: ['gate-handle'], measured: ['gate-handle'] })

    // 2. Do one thing: try to fit it anyway
    const after = fit(village, save, 'gate-handle', 0)

    // 3. Check: the very same save comes back
    expect(after).toBe(save)
  })

  it('only counts what somebody has asked for', () => {
    // 1. Set up: a handle in your hands, and nobody has asked for anything
    const save = saveWith({ carrying: [{ part: 'gate-handle', plastic: 'ASA' }] })

    // 2. Do one thing: fit it, measure it, and ask for something nobody can want yet
    const after = [fit(village, save, 'gate-handle', 0), measure(save, 'gate-handle'), ask(village, save, 'lens-gear')]

    // 3. Check: the very same save comes back, three times
    expect(after.every(result => result === save)).toBe(true)
  })

  it('still opens the way in the wrong plastic', () => {
    // 1. Set up: a gate handle in PLA, which hates the sun
    const save = holdingHandle('PLA')

    // 2. Do one thing: fit it
    const after = fit(village, save, 'gate-handle', 0)

    // 3. Check: it opens and pays just the same
    expect(after.open).toContain('street')
    expect(after.cash).toBe(27)
  })

  it('pays nothing for mending the same thing twice', () => {
    // 1. Set up: a handle that was fitted, cracked, and is asked for again
    const save = { ...holdingHandle('ASA'), cash: 27, open: ['home', 'street'] as AreaId[], fitted: { 'gate-handle': { day: 1, plastic: 'PLA' as const, pieces: 1 } } }

    // 2. Do one thing: fit the new one
    const after = fit(village, save, 'gate-handle', 0)

    // 3. Check: mended and out of the notebook, for no money
    expect(after.asked).toEqual([])
    expect(after.cash).toBe(27)
  })

  it('needs all eight pieces of the lens gear', () => {
    // 1. Set up: seven pieces in place, holding the eighth
    const save = saveWith({
      open: everywhere,
      asked: ['lens-gear'],
      fitted: { 'lens-gear': { day: 20, plastic: 'Nylon', pieces: 7 } },
      carrying: [{ part: 'lens-gear', plastic: 'Nylon' }],
    })
    const before = isDone(village, save, 'lens-gear')

    // 2. Do one thing: fit the last piece
    const after = fit(village, save, 'lens-gear', 0)

    // 3. Check: seven was not enough, eight is
    expect(before).toBe(false)
    expect(isDone(village, after, 'lens-gear')).toBe(true)
  })
})

describe('plastic', () => {
  /** The day the handle is back in the notebook, or null if it never is. */
  function crackDay(start: Save): number | null {
    let save = start
    for (let night = 0; night < 30; night++) {
      save = passTime(village, save, 24 * 60)
      if (save.asked.includes('gate-handle'))
        return save.day
    }
    return null
  }

  it('cracks 2 to 4 days later when it was the wrong one', () => {
    // 1. Set up: a PLA handle, fitted on day one with the lowest and the highest roll of the dice
    const soonest = fit(village, holdingHandle('PLA'), 'gate-handle', 0)
    const latest = fit(village, holdingHandle('PLA'), 'gate-handle', 0.999)

    // 2. Do one thing: let the days go by
    const days = [crackDay(soonest), crackDay(latest)]

    // 3. Check: two days after day one is day 3, four days after is day 5
    expect(days).toEqual([3, 5])
  })

  it('never cracks when it was the right one', () => {
    // 1. Set up: an ASA handle, fitted on day one
    const save = fit(village, holdingHandle('ASA'), 'gate-handle', 0)

    // 2. Do one thing: let a month go by
    const day = crackDay(save)

    // 3. Check: Bex never asks again
    expect(day).toBeNull()
  })

  it('waits to crack while the same person already wants something else', () => {
    // 1. Set up: the handle is due to crack tomorrow, and Bex is waiting for feet for the printer
    const save = saveWith({ day: 5, open: ['home', 'street'], asked: ['printer-feet'], fitted: { 'gate-handle': { day: 1, plastic: 'PLA', pieces: 1 } }, cracks: [{ part: 'gate-handle', day: 6 }] })

    // 2. Do one thing: let two nights go by, and give her the feet in between
    const busy = passTime(village, save, 24 * 60)
    const free = passTime(village, { ...busy, asked: [] }, 24 * 60)

    // 3. Check: still only the feet on day 6, and the handle on day 7
    expect([busy.day, busy.asked, busy.cracks.length]).toEqual([6, ['printer-feet'], 1])
    expect([free.day, free.asked, free.cracks.length]).toEqual([7, ['gate-handle'], 0])
  })
})

describe('who asks', () => {
  it('lets each person want one thing at a time', () => {
    // 1. Set up: the gate and the radio are mended, so Bex has two things she could ask for
    const save = saveWith({ day: 9, open: ['home', 'street'], fitted: fitted('gate-handle', 'radio-knob') })

    // 2. Do one thing: she asks for the first
    const after = ask(village, save, 'printer-feet')

    // 3. Check: she could have asked for three things, and now asks for no more
    const bex = (from: Save) => ids(asksToday(village, from).filter(part => part.who === 'Bex'))
    expect(bex(save)).toEqual(['printer-feet', 'shelf-pegs', 'shower-bracket'])
    expect(bex(after)).toEqual([])
  })

  it('leaves one, two or three mornings between one person’s requests, and never none', () => {
    // 1. Set up: you fit the gate handle for Bex on day 1, in thirty villages
    const saves = Array.from({ length: 30 }, (_, seed) => fit(village, { ...holdingHandle('ASA'), seed }, 'gate-handle', 0))

    // 2. Do one thing: find the first day she asks for something in each
    const first = saves.map(save => [1, 2, 3, 4, 5].find(day => asksToday(village, { ...save, day }).some(part => part.who === 'Bex')))

    // 3. Check: the next morning in some, the third in others, and never the same day or later than that
    expect([...new Set(first)].sort()).toEqual([2, 3, 4])
  })

  it('does not always have two people back on the same morning', () => {
    // 1. Set up: Bex, Len and Pat all seen to on day 3, in thirty villages
    const everybody = { Bex: 3, Len: 3, Pat: 3 }
    const saves = Array.from({ length: 30 }, (_, seed) => saveWith({ seed, open: ['home', 'street'], fitted: fitted('gate-handle'), lastFitted: everybody }))
    const backOn = (save: Save, who: string) => [4, 5, 6].find(day => asksToday(village, { ...save, day }).some(part => part.who === who))

    // 2. Do one thing: find the morning each of them is back
    const mornings = saves.map(save => Object.keys(everybody).map(who => backOn(save, who)))

    // 3. Check: in most villages they are not all back at once, and everybody is back by the third
    expect(mornings.filter(days => new Set(days).size > 1).length).toBeGreaterThan(15)
    expect(mornings.flat()).not.toContain(undefined)
  })

  it('makes up its mind once, however often the village is opened again', () => {
    // 1. Set up: a village with the handle just fitted, and the same one read back from the phone
    const save = fit(village, holdingHandle('ASA'), 'gate-handle', 0)
    const opened = JSON.parse(JSON.stringify(save)) as Save

    // 2. Do one thing: see who asks on each of the next three days, twice over
    const [before, after] = [save, opened].map(one => [2, 3, 4].map(day => ids(asksToday(village, { ...one, day }))))

    // 3. Check: the same people, on the same days
    expect(after).toEqual(before)
  })

  it('keeps the big wheel waiting until you have the garage', () => {
    // 1. Set up: everything the wheel needs is fitted
    const ready = { day: 20, open: everywhere, hasTicket: true, fitted: fitted('crane-switch', 'reel-handle') }

    // 2. Do one thing: ask from the box room, then from the garage
    const asks = (['box-room', 'garage'] as const).map(place => ids(asksToday(village, saveWith({ ...ready, place }))).includes('big-wheel-gear'))

    // 3. Check: only from the garage
    expect(asks).toEqual([false, true])
  })

  it('never asks for Nylon before Dov can sell it', () => {
    // 1. Set up: all nine places open and nearly everything mended, but not Dov’s reel
    const all = village.parts.filter(part => part.plastic !== 'Nylon' && part.id !== 'reel-handle').map(part => part.id)
    const save = saveWith({ day: 50, open: everywhere, hasTicket: true, place: 'works-3', fitted: fitted(...all) })

    // 2. Do one thing: see who needs something
    const asking = asksToday(village, save)

    // 3. Check: Dov asks for his reel handle, and nobody asks for Nylon
    expect(ids(asking)).toEqual(['reel-handle'])
  })
})

describe('the whole village', () => {
  it('can be finished, all 60 parts of it, and every village down the line', () => {
    // 1. Set up: a new game with money no object: every printer, and plenty of plastic. What a side quest makes, and the rest of your own house, are not asked for, a chapter waits to be talked to, and a letter has to come, so they are left out
    const askedFor = everyPart(village).filter(({ id, comesFrom }) => comesFrom !== 'quest' && comesFrom !== 'you' && comesFrom !== 'letter' && !afterwards.includes(id))
    let save: Save = saveWith({
      place: 'works-2',
      printers: [{ id: 'big', kind: 'large', job: null }],
      spools: { PLA: 999, PETG: 999, TPU: 999, ASA: 999, Nylon: 999 },
      hasTicket: true,
    })

    // 2. Do one thing: every day, make whatever anyone asks for, then go to bed
    const order: string[] = []
    while (order.length < askedFor.length && save.day < 200) {
      for (const part of asksToday(village, save))
        save = measure(ask(village, save, part.id), part.id)
      for (const id of save.asked) {
        for (let piece = 0; piece < (find(village, id).pieces ?? 1); piece++) {
          save = startPrint(village, { ...save, minute: 7 * 60 }, 'big', id, find(village, id).plastic)
          save = passTime(village, save, find(village, id).minutes)
          save = fit(village, pickUp(save, id), id, 0)
        }
        // Once the light is on people want another of things, which is not a new part.
        if (!order.includes(id))
          order.push(id)
      }
      save = sleep(village, { ...save, minute: 22 * 60 })
    }

    // 3. Check: everything is fitted, all nine places are open, and part 60 came last of the sixty
    expect(askedFor.every(part => isDone(village, save, part.id))).toBe(true)
    expect([...save.open].sort()).toEqual([...everywhere].sort())
    expect(order.filter(id => village.parts.some(part => part.id === id)).at(-1)).toBe(village.parts.at(-1)!.id)
  })
})
