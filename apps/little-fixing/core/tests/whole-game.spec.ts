import type { Save } from '../src/rules/types'
import { describe, expect, it } from 'vitest'
import { monthOf } from '../src/rules/calendar'
import { countFitted } from '../src/rules/items'
import { canGo } from '../src/rules/jobs'
import { newSave } from '../src/rules/save'
import { village } from '../src/rules/village'
import { play, SENSIBLE } from './player'
import { fitted, saveWith } from './save-with'

const isAllFitted = (save: Save) => countFitted(village, save) === village.parts.length

describe('the whole game', () => {
  it('can be finished with nothing but the £22 you start with, by November', () => {
    // 1. Set up: three new villages, played by somebody sensible
    const seeds = [1, 2, 3]
    let leastCash = Number.POSITIVE_INFINITY

    // 2. Do one thing: play each one until all 60 parts are fitted, buying everything with money it has earned
    const ends = seeds.map(seed => play(newSave(seed), isAllFitted, 60, SENSIBLE, save => leastCash = Math.min(leastCash, save.cash)))

    // 3. Check: all three finish, in November as the plan has it, in the second bay, and never a penny in debt
    expect(ends.every(isAllFitted)).toBe(true)
    expect(ends.map(({ day }) => monthOf(day))).toEqual(['November', 'November', 'November'])
    expect(ends.map(({ place }) => place)).toEqual(['works-2', 'works-2', 'works-2'])
    expect(leastCash).toBeGreaterThanOrEqual(0)
  })

  it('can be finished from a village that had got well ahead before there were months', () => {
    // 1. Set up: day 17 in the old game, with the works open already and two jobs in the notebook that nobody would have yet
    const early = village.parts.filter(({ number }) => number <= 50).map(({ id }) => id)
    const save = saveWith({ day: 17, cash: 300, hasTicket: true, open: village.areas.map(({ id }) => id), place: 'shop', canCarry: 4, gear: ['backpack'], fitted: fitted(...early), asked: ['skylight-catch', 'canteen-urn-tap'], measured: ['skylight-catch', 'canteen-urn-tap'] })

    // 2. Do one thing: carry on to the end
    const end = play(save, isAllFitted, 60)

    // 3. Check: what they had is done straight away, everything else waits for its day, and it still ends in November
    expect(end.fitted['skylight-catch']!.day).toBeLessThan(21)
    expect(end.fitted['telescope-focus-knob']!.day).toBeGreaterThanOrEqual(36)
    expect([isAllFitted(end), monthOf(end.day)]).toEqual([true, 'November'])
  })

  it('can still be finished by somebody who only ever wants more small printers', () => {
    // 1. Set up: a player who fills every space with small printers the moment they can
    const habits = { ...SENSIBLE, wants: ['small-printer' as const, 'large-printer' as const] }

    // 2. Do one thing: play until it is finished
    const end = play(newSave(4), isAllFitted, 90, habits)

    // 3. Check: the last space was kept for the large printer, or the works would never have opened
    expect(isAllFitted(end)).toBe(true)
  })

  it('goes on for as long as you like without the ticket', () => {
    // 1. Set up: somebody who says no to Len, and has done all there is to do on the high street
    const home = village.parts.filter(({ area }) => area === 'home' || area === 'street')

    // 2. Do one thing: play for forty days
    const end = play(newSave(5), () => false, 40, { ...SENSIBLE, buysTicket: false })

    // 3. Check: those fifteen parts are fitted, the harbour is still shut, and orders still come and get paid
    expect([countFitted(village, end), canGo(end, 'harbour')]).toEqual([home.length, false])
    expect(end.nextOrder).toBeGreaterThan(80)
    expect(end.place).toBe('shop')
  })

  it('can be picked up again from no money and no plastic at all', () => {
    // 1. Set up: day three with the gate open and nothing to your name
    const save = saveWith({ day: 3, cash: 0, open: ['home', 'street'], fitted: { 'gate-handle': { day: 1, plastic: 'ASA', pieces: 1 } }, spools: { PLA: 0, PETG: 0, TPU: 0, ASA: 0, Nylon: 0 } })

    // 2. Do one thing: play for ten days
    const end = play(save, () => false, 13)

    // 3. Check: Pat's spare spool was enough to get going
    expect(countFitted(village, end)).toBeGreaterThan(8)
  })
})
