import type { EconomyState } from '../../src/baseline'
import { describe, expect, it } from 'vitest'
import { buy, creditsPerMs, newEconomy, parseBalance, quote, recommend, settle, waitMs } from '../../src/baseline'
import { balance } from './helpers'

function withCoins(state: EconomyState, coins: number, laps = state.run.laps): EconomyState {
  return { ...state, run: { ...state.run, coins, gross: Math.max(state.run.gross, coins), laps } }
}

describe('quote and buy', () => {
  it('quotes the affordable prefix with each level at its own price', () => {
    const state = withCoins(newEconomy(balance), 30)
    expect(quote(state, balance, 'motor', 10)).toMatchObject({ fromLevel: 0, count: 3, total: 28, nextPrice: 19, locked: false, capped: false })
    expect(quote(state, balance, 'motor', 'max')).toMatchObject({ count: 3, total: 28 })
    expect(quote(state, balance, 'motor', 1)).toMatchObject({ count: 1, total: 6, nextPrice: 9 })
  })

  it('refuses a purchase whose quote has moved since it was shown', () => {
    const state = withCoins(newEconomy(balance), 30)
    const shown = quote(state, balance, 'motor', 'max')
    const bought = buy(state, balance, { id: 'motor', quantity: 1 })
    expect(bought.ok).toBe(true)
    if (!bought.ok)
      return
    const again = buy(bought.state, balance, { id: 'motor', quantity: 'max', expect: { fromLevel: shown.fromLevel, total: shown.total } })
    expect(again).toMatchObject({ ok: false, reason: 'stale' })
    const fresh = quote(bought.state, balance, 'motor', 'max')
    expect(buy(bought.state, balance, { id: 'motor', quantity: 'max', expect: fresh })).toMatchObject({ ok: true, count: 2, total: 22 })
  })

  it('says why a purchase cannot be made', () => {
    const state = newEconomy(balance)
    expect(buy(state, balance, { id: 'track', quantity: 1 })).toMatchObject({ ok: false, reason: 'locked' })
    expect(buy(state, balance, { id: 'motor', quantity: 1 })).toMatchObject({ ok: false, reason: 'insufficient' })
    expect(buy(state, balance, { id: 'motor', quantity: 3 as 1 })).toEqual({ ok: false, reason: 'unknown' })
    const capped = { ...state, run: { ...state.run, level: { ...state.run.level, motor: 20 } } }
    expect(buy(withCoins(capped, 1e12), balance, { id: 'motor', quantity: 1 })).toMatchObject({ ok: false, reason: 'capped' })
    expect(quote(capped, balance, 'motor', 1).nextPrice).toBeNull()
  })

  it('charges and levels in the one new state, leaving the old one untouched', () => {
    const state = withCoins(newEconomy(balance), 6)
    const result = buy(state, balance, { id: 'motor', quantity: 1 })
    expect(result).toMatchObject({ ok: true, count: 1, total: 6 })
    expect(state.run.coins).toBe(6)
    expect(state.run.level.motor).toBe(0)
  })
})

describe('recommend', () => {
  it('offers Motor I first, with the wait until it is affordable', () => {
    const state = newEconomy(balance)
    expect(recommend(state, balance, false)).toEqual({ kind: 'wait', id: 'motor', price: 6, etaMs: 24_000 })
    expect(recommend(withCoins(state, 6), balance, false)).toEqual({ kind: 'buy', id: 'motor', price: 6 })
  })

  it('offers Track I as soon as it is open and affordable', () => {
    const state = withCoins({ ...newEconomy(balance), run: { ...newEconomy(balance).run, level: { motor: 1, sponsor: 0, track: 0 } } }, 45, 10)
    expect(recommend(state, balance, false)).toEqual({ kind: 'buy', id: 'track', price: 45 })
  })

  it('then offers the affordable upgrade that pays back soonest', () => {
    const base = newEconomy(balance)
    const state = withCoins({ ...base, run: { ...base.run, level: { motor: 3, sponsor: 0, track: 1 } } }, 20, 20)
    const pick = recommend(state, balance, false)
    expect(pick).toMatchObject({ kind: 'buy' })
    expect(['motor', 'sponsor']).toContain(pick.kind === 'buy' ? pick.id : '')
  })

  it('points at the next room, or Moving Day, once every open upgrade is capped', () => {
    const base = newEconomy(balance)
    const state = { ...base, run: { ...base.run, laps: 20, level: { motor: 20, sponsor: 20, track: 12 } } }
    expect(recommend(state, balance, false)).toEqual({ kind: 'focus', target: 'next-room' })
    expect(recommend(state, balance, true)).toEqual({ kind: 'focus', target: 'moving-day' })
  })

  it('estimates the wait from the current pace', () => {
    const state = newEconomy(balance)
    expect(creditsPerMs(state, balance)).toBe(0.00025)
    expect(waitMs(state, balance, 6)).toBe(24_000)
    expect(waitMs(withCoins(state, 10), balance, 6)).toBe(0)
  })
})

describe('per-car laps', () => {
  it('counts each car and adds up to the team', () => {
    const { state } = settle(newEconomy(balance), balance, 3_600_000, 'away')
    expect(state.run.slotLaps.reduce((sum, laps) => sum + laps, 0)).toBe(state.run.laps)
    expect(state.run.slotLaps[0]).toBe(300)
    expect(state.run.slotLaps[0]).toBeGreaterThan(state.run.slotLaps.at(-1)!)
    expect(state.lifetime).toEqual({ laps: state.run.laps, credits: state.run.gross })
  })
})

describe('balance', () => {
  it('refuses gates that go backwards or take cars away', () => {
    expect(() => parseBalance({ ...balance, gates: [balance.gates[0], { laps: 5, field: 1, id: 'a' }, { laps: 4, field: 2, id: 'b' }] })).toThrow()
    expect(() => parseBalance({ ...balance, gates: [balance.gates[0], { laps: 5, field: 4, id: 'a' }, { laps: 6, field: 2, id: 'b' }] })).toThrow()
    expect(() => parseBalance({ ...balance, gates: [{ laps: 1, field: 1, id: 'a' }, { laps: 5, field: 4, id: 'b' }] })).toThrow()
  })
})
