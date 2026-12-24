import type { EconomyState, PerkKind } from '../src'
import { describe, expect, it } from 'vitest'
import { HABITS, HOUR, playSeason } from '../scripts/season'
import { DEFAULT_BALANCE as BALANCE, blueprintsFor, crewBuy, crewTaps, economyProblems, lapsForBlueprint, lapValue, MAX_COINS, moveHouse, movingOffer, newEconomy, PERK_KINDS, perkOf, ROOM_IDS, rulesFor, settle, tap, tapValue } from '../src'

const state = (patch: Partial<EconomyState> = {}): EconomyState => ({ ...newEconomy(BALANCE, 7), track: 4, coins: 1_000_000, gross: 1_000_000, ...patch })
const withPerk = (kind: PerkKind, patch: Partial<EconomyState> = {}) => state({ medals: { [`${BALANCE.perks[kind].room}-1`]: 1 } as EconomyState['medals'], ...patch })

describe('the season', () => {
  it('keeps new rooms coming for someone who will not put it down', () => {
    const { built } = playSeason({ name: 'evening', minutes: 180, everyHours: 24, tapsPerSecond: 4, moves: false }, 1)
    expect(built.landing).toBeGreaterThan(8 * 60_000)
    expect(built.landing).toBeLessThan(20 * 60_000)
    expect(built.kitchen).toBeLessThan(HOUR)
    expect(built.hall).toBeLessThan(3 * HOUR)
  })

  it('ends in two or three weeks for someone who looks in three times a day', () => {
    const { won, moves, state: end } = playSeason(HABITS[1]!, 30)
    expect(won.garden).toBeLessThan(3 * 24 * HOUR)
    expect(won.cup).toBeGreaterThan(8 * 24 * HOUR)
    expect(won.cup).toBeLessThan(21 * 24 * HOUR)
    expect(moves.length).toBeGreaterThan(1)
    expect(economyProblems(end, BALANCE)).toEqual([])
  })

  it('can be finished without ever moving house, only later', () => {
    const { won } = playSeason(HABITS[2]!, 40)
    expect(won.cup).toBeLessThan(35 * 24 * HOUR)
  })
})

describe('perks', () => {
  it('are one for each room, given by its first race', () => {
    expect(ROOM_IDS.map(room => perkOf(BALANCE, room)).sort()).toEqual([...PERK_KINDS].sort())
    expect(rulesFor(state({ medals: { 'bedroom-2': 3, 'bedroom-3': 3 } }), BALANCE)).toEqual(rulesFor(state(), BALANCE))
  })

  it('do what they say', () => {
    const plain = state()
    expect(rulesFor(withPerk('turbo-taps'), BALANCE).turbo.taps).toBeLessThan(BALANCE.turbo.taps)
    expect(rulesFor(withPerk('turbo-ms'), BALANCE).turbo.ms).toBeGreaterThan(BALANCE.turbo.ms)
    expect(rulesFor(withPerk('away'), BALANCE).awayCapMs).toBe(2 * BALANCE.awayCapMs)
    expect(crewTaps(withPerk('crew-taps'), BALANCE)).toBe(crewTaps(plain, BALANCE) + 4)
    expect(lapValue(withPerk('laps'), BALANCE)).toBe(lapValue(plain, BALANCE) * 1.5)
    expect(tapValue(withPerk('laps'), BALANCE)).toBe(tapValue(plain, BALANCE))
    expect(lapValue(withPerk('champions'), BALANCE)).toBe(lapValue(plain, BALANCE) * 2)
    expect(tapValue(withPerk('champions'), BALANCE)).toBe(tapValue(plain, BALANCE) * 2)
    const lucky = (start: EconomyState) => {
      let current = start
      return Array.from({ length: 2000 }, () => {
        const result = tap(current, BALANCE)
        current = result.state
        return result.lucky
      }).filter(Boolean).length
    }
    expect(lucky(withPerk('lucky'))).toBeGreaterThan(lucky(plain) * 1.5)
  })

  it('run a quicker turbo for exactly as long as it lasts, however time is split', () => {
    const turbo = { charge: 0, leftMs: 8000 }
    const quick = withPerk('turbo-speed', { track: 0, turbo })
    expect(settle(quick, BALANCE, 8000).laps).toBe(4)
    expect(settle(settle(quick, BALANCE, 3001).state, BALANCE, 20_000).state).toEqual(settle(quick, BALANCE, 23_001).state)
  })
})

describe('the crew buying parts', () => {
  it('spend no more than their share on the cheapest part, and only once allowed to', () => {
    expect(crewBuy(state({ crewShare: 50 }), BALANCE).level).toEqual(state().level)
    const off = withPerk('crew-buy')
    expect(crewBuy(off, BALANCE)).toBe(off)
    const on = withPerk('crew-buy', { crewShare: 10, coins: 160 })
    expect(crewBuy(on, BALANCE)).toMatchObject({ coins: 145, level: { motor: 1 } })
    const poor = withPerk('crew-buy', { crewShare: 10, coins: 140 })
    expect(crewBuy(poor, BALANCE)).toBe(poor)
  })
})

describe('moving house', () => {
  const ready = (laps: number, patch: Partial<EconomyState> = {}) => withPerk('moving', { laps, level: { motor: 9, tap: 9, car: 1, sponsor: 9 }, phase: [0, 5], ...patch })

  it('is worth more blueprints the more laps have ever been run, each harder than the last', () => {
    expect([0, 9999, 10_000, 29_999, 30_000, 60_000].map(laps => blueprintsFor(BALANCE, laps))).toEqual([0, 0, 1, 1, 2, 3])
    for (let count = 1; count < 400; count++) {
      expect(blueprintsFor(BALANCE, lapsForBlueprint(BALANCE, count))).toBe(count)
      expect(blueprintsFor(BALANCE, lapsForBlueprint(BALANCE, count) - 1)).toBe(count - 1)
    }
  })

  it('takes the coins and the parts, keeps the rooms and medals, and pays more from then on', () => {
    const before = ready(30_000)
    expect(movingOffer(before, BALANCE)).toEqual({ earned: 2, percentNow: 0, percentAfter: 20, lapsToNext: 30_000 })
    const moved = moveHouse(before, BALANCE, 2)
    if (!moved.ok)
      throw new Error(moved.reason)
    expect(moved.state).toMatchObject({ coins: 0, gross: 0, track: before.track, medals: before.medals, laps: 30_000, blueprints: 2, moves: 1, phase: [0], level: { motor: 0, tap: 0, car: 0, sponsor: 0 } })
    expect(economyProblems(moved.state, BALANCE)).toEqual([])
    expect(lapValue(moved.state, BALANCE)).toBe(BALANCE.pay.lap * 16 * 1.2)
  })

  it('gives nothing for moving again without racing', () => {
    let current = ready(65_000)
    const first = moveHouse(current, BALANCE, 3)
    current = first.ok ? first.state : current
    for (let again = 0; again < 10; again++)
      expect(moveHouse(current, BALANCE, 0)).toEqual({ ok: false, reason: 'nothing' })
    expect(current.blueprints).toBe(3)
  })

  it('is not there before the study is won, and never gives less than was shown', () => {
    expect(movingOffer(state({ laps: 90_000 }), BALANCE)).toBeNull()
    expect(moveHouse(state({ laps: 90_000 }), BALANCE, 3)).toEqual({ ok: false, reason: 'hidden' })
    expect(moveHouse(ready(30_000), BALANCE, 3)).toEqual({ ok: false, reason: 'stale' })
    expect(moveHouse(ready(60_000), BALANCE, 2)).toMatchObject({ ok: true, state: { blueprints: 3 } })
  })
})

describe('very large numbers', () => {
  it('stop at the most a save can hold, and stay consistent', () => {
    const full = state({ coins: MAX_COINS - 5, gross: MAX_COINS - 5, track: 14, laps: 10_000 * 500 * 501 / 2, blueprints: 500, level: { motor: 40, tap: 90, car: 19, sponsor: 90 }, phase: Array.from({ length: 20 }, () => 0), medals: Object.fromEntries(ROOM_IDS.map(room => [`${room}-1`, 3])) })
    const after = settle(full, BALANCE, 48 * HOUR)
    expect(after.state.coins).toBe(MAX_COINS)
    expect(after.state.gross).toBe(MAX_COINS)
    expect(Number.isSafeInteger(after.credits)).toBe(true)
    expect(Number.isSafeInteger(after.state.laps)).toBe(true)
    expect(economyProblems(after.state, BALANCE)).toEqual([])
  })
})
