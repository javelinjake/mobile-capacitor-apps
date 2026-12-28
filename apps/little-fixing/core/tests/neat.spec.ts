import type { Print, Save } from '../src'
import { describe, expect, it } from 'vitest'
import { asksToday, canDoAgain, doAgain, fit, hasCracked, isDoingAgain, isNeatJob, passTime, press, rooms, sleep, stillToPrint, talkTo, village, wantsAnother, whatShows } from '../src'
import { isThere } from '../src/places/looking'
import { everywhere, fitted, saveWith } from './save-with'

/** What there is of these in the flats just now. */
const inTheFlats = (save: Save, ...ids: string[]) => rooms.flats.things.filter(thing => ids.includes(thing.id) && isThere(save, thing))

/** The hatch catch in your hands, however it came out. */
function holding(print: Partial<Print> = {}, more: Partial<Save> = {}): Save {
  const catchIt: Print = { part: 'hatch-catch', plastic: 'ASA', skills: ['fit'], ...print }
  return saveWith({ open: everywhere, hasTicket: true, fitted: fitted('gate-handle', 'tram-lever'), asked: ['hatch-catch'], measured: ['hatch-catch'], carrying: [catchIt], skills: { fit: 2 }, ...more })
}
const fitCatch = (save: Save) => fit(village, save, 'hatch-catch', 0)
const PAYS = village.parts.find(({ id }) => id === 'hatch-catch')!.pays

/** Goes to bed until it is this day. */
function untilDay(save: Save, day: number): Save {
  let after = save
  while (after.day < day)
    after = sleep(village, { ...after, minute: 22 * 60 })
  return after
}

describe('a neat job', () => {
  it('pays a quarter more, and is remembered', () => {
    // 1. Set up: a catch that is right in every way, and one that is only fine
    const [neat, fine] = [holding({ isNeat: true }), holding()]

    // 2. Do one thing: fit each
    const after = [neat, fine].map(fitCatch)

    // 3. Check: £28 and not £22, and only the first hook is brass
    expect(after.map(({ cash }) => cash - neat.cash)).toEqual([28, PAYS])
    expect(after.map(save => isNeatJob(village, save, 'hatch-catch'))).toEqual([true, false])
    expect(after[0]!.today).toEqual([{ what: 'mended', count: 1, money: 28 }])
  })

  it('has to be in the right plastic as well', () => {
    // 1. Set up: everything right at the bench, and the wrong plastic
    const save = holding({ isNeat: true, plastic: 'PLA' })

    // 2. Do one thing: fit it
    const after = fitCatch(save)

    // 3. Check: it pays what it pays, and the hook is as it was
    expect([after.cash - save.cash, isNeatJob(village, after, 'hatch-catch'), after.skills]).toEqual([PAYS, false, { fit: 2 }])
  })

  it('is any quick job in the right plastic, which still pays just what it always did', () => {
    // 1. Set up: Len’s knob in the right plastic and in the wrong one, and one from a save that never heard of brass hooks
    const knob = (plastic: Print['plastic']) => saveWith({ asked: ['radio-knob'], carrying: [{ part: 'radio-knob', plastic }] })
    const old = saveWith({ fitted: fitted('radio-knob') })

    // 2. Do one thing: fit the two
    const after = [knob('ASA'), knob('PETG')].map(save => fit(village, save, 'radio-knob', 0))

    // 3. Check: £8 both times, and brass for the right one and the old one
    expect(after.map(({ cash }) => cash - 22)).toEqual([8, 8])
    expect([...after, old].map(save => isNeatJob(village, save, 'radio-knob'))).toEqual([true, false, true])
  })

  it('takes all eight pieces for the lens gear', () => {
    // 1. Set up: seven pieces in, all of them neat, or all but one
    const piece: Print = { part: 'lens-gear', plastic: 'Nylon' }
    const seven = (isNeat: boolean) => saveWith({ day: 30, open: everywhere, asked: ['lens-gear'], carrying: [piece], fitted: { 'lens-gear': { day: 29, plastic: 'Nylon', pieces: 7, ...(isNeat ? { isNeat } : {}) } } })

    // 2. Do one thing: fit the last one
    const after = [true, false].map(isNeat => fit(village, seven(isNeat), 'lens-gear', 0))

    // 3. Check: one careless piece is enough for a plain hook, and the light comes on either way
    expect(after.map(save => isNeatJob(village, save, 'lens-gear'))).toEqual([true, false])
    expect(after.map(({ fitted: { 'lens-gear': gear } }) => gear!.pieces)).toEqual([8, 8])
  })
})

describe('doing it again', () => {
  const done = fitCatch(holding({ mistake: 'too-tight' }))

  it('never takes a brass hook away, however the next one comes out, and lets you put that right', () => {
    // 1. Set up: after the ending, somebody wants another of a catch that was neat, and yours is too tight
    const brass = { ...fitted('gate-handle'), 'hatch-catch': { day: 1, plastic: 'ASA', pieces: 1, isNeat: true } } satisfies Save['fitted']
    const save = holding({ mistake: 'too-tight' }, { day: 90, fitted: brass })

    // 2. Do one thing: fit it
    const after = fitCatch(save)

    // 3. Check: still brass, and squeaking, and it can go back in the notebook
    expect(isNeatJob(village, after, 'hatch-catch')).toBe(true)
    expect(whatShows(village, after, 'hatch-catch')).toBe('too-tight')
    expect(canDoAgain(village, after, 'hatch-catch')).toBe(true)
  })

  it('goes in the notebook once, however often you ask', () => {
    // 1. Set up: a squeaking catch that is in the notebook again already
    const save = doAgain(village, done, 'hatch-catch')

    // 2. Do one thing: ask again
    const after = doAgain(village, save, 'hatch-catch')

    // 3. Check: the very same save
    expect(after).toBe(save)
  })

  it('is for anything that was not neat, and nothing that was', () => {
    // 1. Set up: a catch that squeaks, one that was only fine, one that was neat, and nothing fitted at all
    const saves = [done, fitCatch(holding()), fitCatch(holding({ isNeat: true })), holding()]

    // 2. Do one thing: ask whether each can be done again
    const can = saves.map(save => canDoAgain(village, save, 'hatch-catch'))

    // 3. Check: the first two
    expect(can).toEqual([true, true, false, false])
    expect(doAgain(village, saves[2]!, 'hatch-catch')).toBe(saves[2])
  })

  it('goes back in the notebook with the old one still in, and holds nobody up', () => {
    // 1. Set up: a squeaking catch, a few days on
    const save = { ...done, day: 9 }

    // 2. Do one thing: put it back in the notebook
    const after = doAgain(village, save, 'hatch-catch')

    // 3. Check: one to print, not broken, not somebody wanting a second one, and Mags still has something else to ask
    expect(stillToPrint(village, after, 'hatch-catch')).toBe(1)
    expect([isDoingAgain, hasCracked, wantsAnother].map(test => test(village, after, 'hatch-catch'))).toEqual([true, false, false])
    expect(whatShows(village, after, 'hatch-catch')).toBe('too-tight')
    expect(asksToday(village, after).filter(({ who }) => who === 'Mags')).toEqual(asksToday(village, save).filter(({ who }) => who === 'Mags'))
  })

  it('pays nothing, turns the hook brass, and stops the squeak', () => {
    // 1. Set up: a new one in your hands, right this time
    const save = { ...doAgain(village, { ...done, day: 9 }, 'hatch-catch'), carrying: holding({ isNeat: true }).carrying }

    // 2. Do one thing: fit it
    const after = fitCatch(save)

    // 3. Check: the same money, a brass hook, nothing showing, one more neat job, and the day it was first mended
    expect(after.cash).toBe(save.cash)
    expect(after.fitted['hatch-catch']).toEqual({ day: 1, plastic: 'ASA', pieces: 1, isNeat: true })
    expect([after.skills, after.asked, after.found]).toEqual([{ fit: 3 }, [], []])
    expect(canDoAgain(village, after, 'hatch-catch')).toBe(false)
  })

  it('takes a drooping one out before it gives way', () => {
    // 1. Set up: the wrong plastic, noticed the next morning, and one in the right plastic ready to go in
    const drooping = doAgain(village, untilDay(fitCatch(holding({ plastic: 'PLA' })), 2), 'hatch-catch')
    const save = { ...drooping, carrying: holding({ isNeat: true }).carrying }

    // 2. Do one thing: fit it, and let a week go by
    const after = untilDay(fitCatch(save), 9)

    // 3. Check: nothing droops, and nobody asks for another
    expect(whatShows(village, after, 'hatch-catch')).toBeNull()
    expect([after.cracks, after.asked.includes('hatch-catch')]).toEqual([[], false])
  })

  it('can be fitted the same day, even to a digger that Wren has fallen asleep with', () => {
    // 1. Set up: the wheel in this afternoon in the wrong plastic, so Wren is in bed holding the digger. You put it back in the notebook and make another
    const wheel: Print = { part: 'digger-wheel', plastic: 'PETG' }
    const night = saveWith({ day: 6, minute: 900, open: everywhere, fitted: { ...fitted('gate-handle'), 'digger-wheel': { day: 6, plastic: 'PLA', pieces: 1 } } })
    const again = { ...doAgain(village, night, 'digger-wheel'), carrying: [wheel] }

    // 2. Do one thing: fit it where the digger is
    const after = press(village, again, { thing: inTheFlats(again, 'digger-wheel')[0]! }, 0).save

    // 3. Check: it was in bed with her, then back on the mat to be done, and then in bed again with a better wheel on
    expect([after.fitted['digger-wheel']!.plastic, after.asked]).toEqual(['PETG', []])
    const where = [night, again, after].map(save => inTheFlats(save, 'digger-wheel', 'wren-asleep', 'wren-and-digger').map(({ id }) => id))
    expect(where).toEqual([['wren-and-digger'], ['digger-wheel', 'wren-asleep'], ['wren-and-digger']])
  })

  it('is never picked by somebody who wants another, after the ending', () => {
    // 1. Set up: everything mended long ago, and Len’s tram lever only fine, so you are doing it again
    const all = fitted(...village.parts.map(({ id }) => id))
    const save = doAgain(village, saveWith({ day: 90, open: everywhere, hasTicket: true, fitted: all, seen: ['the-light'] }), 'tram-lever')

    // 2. Do one thing: sleep for a month
    const mornings = Array.from({ length: 30 }).reduce<Save[]>(saves => [...saves, untilDay(saves.at(-1)!, saves.at(-1)!.day + 1)], [save])

    // 3. Check: it is only ever in the notebook the once
    expect(save.asked).toEqual(['tram-lever'])
    expect(mornings.every(({ asked }) => new Set(asked).size === asked.length)).toBe(true)
  })
})

describe('a mistake', () => {
  it('shows from the moment it goes in, and counts as mended all the same', () => {
    // 1. Set up: the big wheel gear, too tight. It opens the pier
    const gear: Print = { part: 'big-wheel-gear', plastic: 'Nylon', skills: ['fit', 'layer'], mistake: 'too-tight' }
    const save = saveWith({ open: ['home', 'street', 'harbour'], hasTicket: true, asked: ['big-wheel-gear'], measured: ['big-wheel-gear'], carrying: [gear] })

    // 2. Do one thing: fit it
    const after = fit(village, save, 'big-wheel-gear', 0)

    // 3. Check: it squeaks, the pier is open, and the money is all there
    expect(whatShows(village, after, 'big-wheel-gear')).toBe('too-tight')
    expect([after.open.includes('pier'), after.cash - save.cash]).toEqual([true, 90])
  })

  it('in one piece of the lens gear still shows when the pieces after it are right', () => {
    // 1. Set up: seven pieces in, one of them too loose, and a neat one in your hands
    const save = saveWith({ day: 30, open: everywhere, asked: ['lens-gear'], carrying: [{ part: 'lens-gear', plastic: 'Nylon' }], fitted: { 'lens-gear': { day: 29, plastic: 'Nylon', pieces: 7, mistake: 'too-loose' } } })

    // 2. Do one thing: fit it
    const after = fit(village, save, 'lens-gear', 0)

    // 3. Check: the light comes on, and it rattles
    expect(after.fitted['lens-gear']!.pieces).toBe(8)
    expect(whatShows(village, after, 'lens-gear')).toBe('too-loose')
  })

  it('is not drawn on something that has given way: broken is broken', () => {
    // 1. Set up: a catch too tight and in the wrong plastic
    const save = fitCatch(holding({ plastic: 'PLA', mistake: 'too-tight' }))

    // 2. Do one thing: wait until it cracks
    const after = untilDay(save, 5)

    // 3. Check: cracked, with nothing else to see
    expect([save, after].map(then => whatShows(village, then, 'hatch-catch'))).toEqual(['too-tight', null])
    expect(hasCracked(village, after, 'hatch-catch')).toBe(true)
  })
})

describe('the wrong plastic', () => {
  it('droops the next morning, and gives way two to four days after it went in', () => {
    // 1. Set up: a PLA catch fitted on the first day, with the lowest and the highest roll of the dice
    const [soonest, latest] = [0, 0.999].map(roll => fit(village, holding({ plastic: 'PLA' }), 'hatch-catch', roll)) as [Save, Save]

    // 2. Do one thing: look at both, day by day
    const looks = [soonest, latest].map(save => [1, 2, 3, 4, 5].map((day) => {
      const then = untilDay(save, day)
      return hasCracked(village, then, 'hatch-catch') ? 'broken' : whatShows(village, then, 'hatch-catch')
    }))

    // 3. Check: nothing that evening, then a droop, then broken on the third day or the fifth
    expect(looks).toEqual([[null, 'droops', 'broken', 'broken', 'broken'], [null, 'droops', 'droops', 'droops', 'broken']])
  })

  it('droops in a save that was made before anything did', () => {
    // 1. Set up: a crack from an older game, which does not say when it went in
    const old = saveWith({ day: 5, fitted: { 'radio-knob': { day: 4, plastic: 'PLA', pieces: 1 } }, cracks: [{ part: 'radio-knob', day: 9 }] })

    // 2. Do one thing: look at it
    const shows = whatShows(village, passTime(village, old, 10), 'radio-knob')

    // 3. Check: it is drooping, and nobody has been told anything they have to do about it
    expect(shows).toBe('droops')
    expect(talkTo(village, old, 'Len').save.asked).not.toContain('radio-knob')
  })
})
