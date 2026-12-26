import type { FitKind, FitState } from '../src'
import { describe, expect, it } from 'vitest'
import { find, FIT_STOPS, fitAt, fitMistakes, fitSkill, newSave, printRing, rightStop, settle, teaches, village, whyNotRing } from '../src'
import { everywhere, saveWith } from './save-with'

/** The hatch catch, which swings round on its pin, measured and with nothing decided about it. */
const atTheHatch = saveWith({ open: everywhere, hasTicket: true, asked: ['hatch-catch'], measured: ['hatch-catch'], skills: { fit: 0 } })
const hatch = find(village, 'hatch-catch')
const KINDS: FitKind[] = ['stays', 'slides', 'turns']

describe('how much room a part should have', () => {
  it('is a tenth for one that stays put, two for one that comes off, and three for one that turns', () => {
    // 1. Set up: the three kinds
    // 2. Do one thing: ask what is right for each
    const right = KINDS.map(kind => FIT_STOPS[rightStop(kind)])

    // 3. Check: in millimetres
    expect(right).toEqual([0.1, 0.2, 0.3])
  })

  it('is what Dov tells you: more for one that comes off than one that stays, more again for one that turns, and never the most there is', () => {
    // 1. Set up: his three lines, in one piece
    const words = teaches.fit.map(line => line.words).join(' ')

    // 2. Do one thing: put the three in the order he does
    const [stays, slides, turns] = KINDS.map(rightStop) as [number, number, number]

    // 3. Check: he does not send anybody to the widest stop, which is right for nothing
    expect(words).toMatch(/A bit if it stays on, more if it comes off, and more again if it turns/)
    expect(stays > 0 && slides > stays && turns > slides && turns < FIT_STOPS.length - 1).toBe(true)
  })

  it('is neat when it is right, fine one stop out, and a mistake you can see any further than that', () => {
    // 1. Set up: all five stops, from none at all to 0.4
    const stops = FIT_STOPS.map((_, stop) => stop)

    // 2. Do one thing: fit each kind with each of them
    const all = KINDS.map(kind => stops.map(stop => fitAt(kind, stop)))

    // 3. Check: too little is too tight, and too much is too loose
    expect(all).toEqual([
      ['fine', 'neat', 'fine', 'too-loose', 'too-loose'],
      ['too-tight', 'fine', 'neat', 'fine', 'too-loose'],
      ['too-tight', 'too-tight', 'fine', 'neat', 'fine'],
    ])
    expect(KINDS.map(fitMistakes)).toEqual([['too-loose'], ['too-tight', 'too-loose'], ['too-tight']])
  })

  it('opens on the right answer the first time, on no room at all after that, and shows you where to look at four neat jobs', () => {
    // 1. Set up: somebody who has never met it, somebody who has, and somebody with four neat ones behind them
    const saves = [{}, { fit: 0 }, { fit: 4 }].map(skills => ({ ...newSave(1), skills }))

    // 2. Do one thing: open the page for the hatch catch, which is right at the fourth stop
    const [first, later, practised] = saves.map(save => fitSkill.begin({ village, save, part: hatch })) as [FitState, FitState, FitState]

    // 3. Check: what is chosen, and what is lit
    expect([first.stop, first.lit]).toEqual([3, [3]])
    expect([later.stop, later.lit]).toEqual([0, []])
    expect([practised.stop, practised.lit]).toEqual([0, [2, 3, 4]])
  })

  it('says nothing until you have settled it, and does not move after that', () => {
    // 1. Set up: the page, with the right stop chosen
    const open = fitSkill.move(fitSkill.begin({ village, save: atTheHatch, part: hatch }), { do: 'choose', stop: 3 })

    // 2. Do one thing: settle it, and then try to change it
    const settled = fitSkill.move(open, { do: 'settle' })

    // 3. Check: neat, for good. A move that changes nothing gives back the very same page
    expect([open, settled].map(fitSkill.result)).toEqual([null, 'neat'])
    expect(fitSkill.move(settled, { do: 'choose', stop: 0 })).toBe(settled)
    expect(fitSkill.move(open, { do: 'choose', stop: 3 })).toBe(open)
    expect(fitSkill.move(open, { do: 'choose', stop: 9 })).toBe(open)
  })
})

describe('a test ring', () => {
  it('costs one print and a quarter of an hour, out of the cheapest plastic you have any of', () => {
    // 1. Set up: no PLA, a little PETG, and more nylon than anything, which costs twice as much
    const save = { ...atTheHatch, spools: { PLA: 0, PETG: 2, TPU: 3, ASA: 3, Nylon: 7 } }

    // 2. Do one thing: print one
    const after = printRing(village, save, 'hatch-catch')

    // 3. Check: one print less, fifteen minutes later, and no more to be had for this one
    expect(after.spools).toEqual({ ...save.spools, PETG: 1 })
    expect(after.minute - save.minute).toBe(15)
    expect(printRing(village, after, 'hatch-catch')).toBe(after)
  })

  it('crosses off every stop that is a long way out, and never the right one', () => {
    // 1. Set up: the page for each kind, on the first stop
    const pages = KINDS.map(fit => fitSkill.begin({ village, save: atTheHatch, part: { ...hatch, fit } }))

    // 2. Do one thing: try a ring on each
    const after = pages.map(page => fitSkill.move(page, { do: 'ring' }))

    // 3. Check: what is left is neat or fine, you are not standing on a crossed one, and it has not walked you to the answer
    expect(after.map(({ crossed }) => crossed)).toEqual([[3, 4], [0, 4], [0, 1]])
    expect(after.every(({ kind, crossed }) => !crossed.includes(rightStop(kind)))).toBe(true)
    expect(after.map(({ stop }) => stop)).toEqual([0, 1, 2])
  })

  it('cannot be argued with: a stop it crossed off is not to be chosen', () => {
    // 1. Set up: the catch, which turns, with a ring printed for it
    const page = fitSkill.begin({ village, save: printRing(village, atTheHatch, 'hatch-catch'), part: hatch })

    // 2. Do one thing: choose each stop it crossed off
    const after = page.crossed.map(stop => fitSkill.move(page, { do: 'choose', stop }))

    // 3. Check: there were some, and the page is the very same each time
    expect(after.length).toBeGreaterThan(0)
    expect(after.every(state => state === page)).toBe(true)
  })

  it('is remembered when you leave the page and come back tomorrow', () => {
    // 1. Set up: a ring printed, and the page left there
    const after = printRing(village, atTheHatch, 'hatch-catch')

    // 2. Do one thing: open the page again another day
    const { crossed } = fitSkill.begin({ village, save: { ...after, day: 9 }, part: hatch })

    // 3. Check: the same two are crossed off
    expect(crossed).toEqual([0, 1])
  })

  it('is not to be had without plastic, at one in the morning, or once it is settled', () => {
    // 1. Set up: no plastic at all, ten to one, and a catch that is decided
    const none = { PLA: 0, PETG: 0, TPU: 0, ASA: 0, Nylon: 0 }
    const saves = [{ ...atTheHatch, spools: none }, { ...atTheHatch, minute: 24 * 60 + 50 }, settle(village, atTheHatch, 'hatch-catch', 'fit', 'fine')]

    // 2. Do one thing: ask for one
    const why = saves.map(save => whyNotRing(village, save, 'hatch-catch'))

    // 3. Check: a reason each, and nothing is taken
    expect(why).toEqual(['no-plastic', 'late', 'known'])
    expect(saves.map(save => printRing(village, save, 'hatch-catch') === save)).toEqual([true, true, true])
  })
})
