import { describe, expect, it } from 'vitest'
import { BALANCE, buyGear, buyKit, crewOffer, crewShown, fillIn, gearOffer, hire, kitShown, knowHowFor, learn, perkOffer, sitesOpen } from '../src'
import { digWith } from './helpers'

describe('buying', () => {
  it('takes the price it showed and gives the level it showed', () => {
    const state = digWith({ money: 1000 })
    const offer = gearOffer(state, BALANCE, 'tool')
    const result = buyGear(state, BALANCE, 'tool', offer.level)
    expect(result).toMatchObject({ ok: true, state: { money: 1000 - offer.price, gear: { tool: 1 } } })
  })

  it('refuses what cannot be paid for, and a press that was for an older level', () => {
    expect(buyGear(digWith(), BALANCE, 'tool', 0)).toEqual({ ok: false, reason: 'poor' })
    const state = digWith({ money: 1e6, gear: { tool: 3, bucket: 0, grease: 0 } })
    expect(buyGear(state, BALANCE, 'tool', 2)).toEqual({ ok: false, reason: 'changed' })
    expect(hire(state, BALANCE, 'mole', 4)).toEqual({ ok: false, reason: 'changed' })
  })

  it('buys as many as the money stretches to, and never one more', () => {
    for (const money of [60, 999, 12_345, 9.9e9, 3e22]) {
      const state = digWith({ money })
      const offer = crewOffer(state, BALANCE, 'mole', 'max')
      expect(offer.price).toBeLessThanOrEqual(money)
      const result = hire(state, BALANCE, 'mole', 0, 'max')
      if (!result.ok)
        throw new Error(result.reason)
      expect(result.state.crew.mole).toBe(offer.count)
      expect(crewOffer(result.state, BALANCE, 'mole').price).toBeGreaterThan(result.state.money)
    }
  })

  it('costs the same ten at once as one at a time', () => {
    let state = digWith({ money: 1e9 })
    const atOnce = crewOffer(state, BALANCE, 'mole', 10).price
    for (let n = 0; n < 10; n++) {
      const result = hire(state, BALANCE, 'mole', n)
      if (!result.ok)
        throw new Error(result.reason)
      state = result.state
    }
    expect((1e9 - state.money) / atOnce).toBeCloseTo(1, 8)
  })

  it('shows one more of the crew than have been hired, and will not hire the one after', () => {
    expect(crewShown(digWith())).toEqual(['mole'])
    const state = digWith({ money: 1e30, crew: { ...digWith().crew, mole: 1 } })
    expect(crewShown(state)).toEqual(['mole', 'dogs'])
    expect(hire(state, BALANCE, 'nan', 0)).toEqual({ ok: false, reason: 'changed' })
  })

  it('sells each bit of kit once, when it has been earned a look at', () => {
    expect(kitShown(digWith(), BALANCE)).toEqual([])
    const state = digWith({ money: 1e4, crew: { ...digWith().crew, mole: 1 } })
    expect(kitShown(state, BALANCE)).toEqual(['gloves', 'worms'])
    const result = buyKit(state, BALANCE, 'gloves')
    if (!result.ok)
      throw new Error(result.reason)
    expect(buyKit(result.state, BALANCE, 'gloves')).toEqual({ ok: false, reason: 'changed' })
  })
})

describe('filling the hole in', () => {
  const deep = digWith({ course: 130, deepest: 150, money: 5e5, dave: 8, crew: { ...digWith().crew, mole: 30 }, shelf: { teapot: 2 }, kit: ['gloves'] })

  it('teaches nothing until it is deep enough', () => {
    expect(knowHowFor(digWith({ course: 89 }), BALANCE)).toBe(0)
    expect(fillIn(digWith({ course: 89 }), BALANCE, 0)).toEqual({ ok: false, reason: 'shallow' })
  })

  it('starts again with what was learned, the shelf and the perks', () => {
    const expected = knowHowFor(deep, BALANCE)
    const result = fillIn(deep, BALANCE, expected)
    if (!result.ok)
      throw new Error(result.reason)
    expect(result.state).toMatchObject({ holes: 1, course: 0, money: 0, kit: [], deepest: 150, shelf: { teapot: 2 }, knowHow: expected, learned: expected })
    expect(result.state.crew.mole).toBe(0)
  })

  it('will not give less than it showed', () => {
    expect(fillIn(deep, BALANCE, knowHowFor(deep, BALANCE) + 1)).toEqual({ ok: false, reason: 'changed' })
  })

  it('opens the Moon only after the other side', () => {
    expect(sitesOpen(0)).toEqual([0])
    expect(sitesOpen(1)).toEqual([0, 1])
    expect(fillIn(deep, BALANCE, 0, 1)).toEqual({ ok: false, reason: 'changed' })
  })

  it('sells perks for know-how up to their cap', () => {
    const state = digWith({ knowHow: 10, learned: 10 })
    const { price } = perkOffer(state, BALANCE, 'arms')
    expect(learn(state, BALANCE, 'arms', 0)).toMatchObject({ ok: true, state: { knowHow: 10 - price, perks: { arms: 1 } } })
    const full = digWith({ knowHow: 1e9, learned: 1e9, perks: { ...state.perks, hours: BALANCE.perks.hours.cap } })
    expect(learn(full, BALANCE, 'hours', BALANCE.perks.hours.cap)).toEqual({ ok: false, reason: 'full' })
  })
})
