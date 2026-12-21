import type { EconomyState, UpgradeId } from '../../src/baseline'
import { describe, expect, it } from 'vitest'
import { award, carRate, freshRun, gateLaps, lapValue, moveHouse, newEconomy, research, settle, withField } from '../../src/baseline'
import { balance, Harness } from './helpers'

/** The supplied tests (`tests/check.mjs` and `baseline/godot/tests/check.gd`), against the pure rules. */
describe('the supplied economy', () => {
  const ids: UpgradeId[] = ['motor', 'sponsor', 'track']

  it('opens every gate on an untouched day at the supplied times', () => {
    const day = new Harness()
    const events = day.advance(86_400_000, 'away')
    expect(events.map(event => event[1])).toEqual([24000, 84000, 230550, 356550, 540000, 757134, 916534, 1144484, 1344468, 1705551])
    expect(events.map(event => event[0])).toEqual(balance.gates.slice(1).map(gate => gate.id))
    expect(day.state.run.laps).toBe(119_128)
    expect(day.state.run.coins).toBe(357_384)
  })

  it('pays a day in one-second steps exactly as in one step', () => {
    const day = new Harness()
    const seconds = new Harness()
    day.advance(86_400_000, 'away')
    for (let index = 0; index < 86_400; index++)
      seconds.advance(1000)
    expect(seconds.state).toEqual(day.state)
  })

  it('pays at most a day away', () => {
    const day = new Harness()
    const capped = new Harness()
    day.advance(86_400_000, 'away')
    capped.advance(999_999_999, 'away')
    expect(capped.state).toEqual(day.state)
  })

  it('moves house once, banks the award and spends it on research', () => {
    const day = new Harness()
    day.advance(86_400_000, 'away')
    expect(award(day.state, balance)).toBe(5)
    const moved = moveHouse(day.state, balance, 0)
    expect(moved.ok).toBe(true)
    if (!moved.ok)
      return
    expect(moveHouse(moved.state, balance, 0)).toEqual({ ok: false, reason: 'stale' })
    const launched = research(moved.state, balance, 'launch')
    expect(launched.ok).toBe(true)
    if (!launched.ok)
      return
    expect(launched.state.bank).toBe(4)
    expect(launched.state.earned).toBe(5)
    expect(launched.state.run.phase).toHaveLength(3)
  })

  it('moves house at 1,031 seconds for a player buying MAX of everything each second', () => {
    const active = new Harness()
    for (let second = 0; second < 2000 && award(active.state, balance) === 0; second++) {
      active.advance(1000)
      for (const id of ids)
        active.buy(id, 'max')
    }
    expect(active.state.run.elapsed).toBe(1_031_000)
    expect(active.state.run.gross).toBeGreaterThanOrEqual(active.state.run.coins)
  })

  it('pays the first lap at 12 seconds and the second car at 24', () => {
    const start = new Harness()
    start.advance(-1)
    start.advance(11_999)
    expect(start.state.run.laps).toBe(0)
    start.advance(12_001)
    expect(start.state.run.phase).toHaveLength(2)
    expect(start.state.run.coins).toBe(6)
    expect(start.buy('motor')).toBe(1)
    expect(carRate(start.state, balance, 0)).toBe(315)
    expect(start.state.run.coins).toBe(0)
    expect(start.buy('track')).toBe(0)
    expect(start.buy('bad' as UpgradeId)).toBe(0)
  })

  it('ignores zero and negative time, returning the same state', () => {
    const state = newEconomy(balance)
    expect(settle(state, balance, 0).state).toBe(state)
    expect(settle(state, balance, -2000).state).toBe(state)
    expect(() => settle(state, balance, 1.5)).toThrow(RangeError)
  })

  it('gives the same result for a buy of 10 as ten buys of 1, over any split of time', () => {
    const a = new Harness()
    const b = new Harness()
    for (let index = 0; index < 150; index++) {
      const dt = 137 + (index * 10_991) % 73_001
      a.advance(dt)
      for (let left = dt; left > 0; left -= 347)
        b.advance(Math.min(347, left))
      const id = ids[index % 3]!
      a.buy(id, 10)
      for (let count = 0; count < 10; count++)
        b.buy(id)
      expect(b.state).toEqual(a.state)
    }
  })

  it('gives the same result over seeded random splits with purchases between', () => {
    let seed = 1234
    const next = (low: number, high: number) => {
      seed = (seed * 1_103_515_245 + 12_345) % 2_147_483_648
      return low + seed % (high - low + 1)
    }
    const one = new Harness()
    const many = new Harness()
    for (let index = 0; index < 75; index++) {
      let left = next(5000, 85_000)
      one.advance(left)
      while (left > 0) {
        const dt = Math.min(left, next(10, 2600))
        many.advance(dt)
        left -= dt
      }
      const id = ids[next(0, 2)]!
      one.buy(id, 10)
      many.buy(id, 10)
      expect(many.state).toEqual(one.state)
    }
  })

  it('awards nothing a millisecond before Moving Day and one blueprint at it', () => {
    const m = new Harness()
    m.advance(1_705_550)
    expect(award(m.state, balance)).toBe(0)
    m.advance(1)
    expect(award(m.state, balance)).toBe(1)
    const moved = moveHouse(m.state, balance, 0)
    expect(moved.ok).toBe(true)
    if (!moved.ok)
      return
    expect(lapValue(moved.state, balance)).toBe(4)
    expect(gateLaps(moved.state, balance, 10)).toBe(3000)
  })

  it('always gains from a track level', () => {
    const q = new Harness()
    q.advance(1_000_000)
    const before = lapValue(q.state, balance)
    expect(q.buy('track')).toBe(1)
    expect(lapValue(q.state, balance)).toBeGreaterThan(before)
  })

  it('buys sponsor MAX exactly as twenty single buys', () => {
    const q = new Harness()
    q.advance(1_000_000)
    const z = new Harness(structuredClone(q.state))
    q.buy('sponsor', 'max')
    for (let count = 0; count < 20; count++)
      z.buy('sponsor')
    expect(z.state).toEqual(q.state)
  })

  it('reaches Moving Day in each house at the supplied times without spending', () => {
    const times = [1705551, 3333067, 4967050, 6601984, 8238650, 9871034, 11508000, 13143400, 14778850, 16413584]
    for (let house = 0; house < 10; house++) {
      const start: EconomyState = withField({ ...newEconomy(balance), moves: house, earned: house, run: freshRun() }, balance)
      const run = new Harness(start)
      const events = run.advance(86_400_000, 'away')
      expect(events.at(-1)).toEqual(['moving_day', times[house]])
    }
  })

  it('awards n blueprints from exactly n² × 1,500 laps', () => {
    for (let n = 1; n <= 5; n++) {
      const state = newEconomy(balance)
      state.run.laps = 1500 * n * n - 1
      expect(award(state, balance)).toBe(n - 1)
      state.run.laps += 1
      expect(award(state, balance)).toBe(n)
    }
  })

  it('refuses everything that is not yet earned', () => {
    const guard = new Harness()
    guard.advance(12_000)
    expect(guard.buy('bad' as UpgradeId)).toBe(0)
    expect(guard.buy('motor')).toBe(0)
    expect(guard.buy('track')).toBe(0)
    expect(research(guard.state, balance, 'launch')).toEqual({ ok: false, reason: 'insufficient' })
    expect(moveHouse(guard.state, balance, 0)).toEqual({ ok: false, reason: 'too-early' })
  })

  it('prices each level from the last, rounding half up', () => {
    const prices = (id: UpgradeId) => {
      const harness = new Harness()
      harness.state.run.laps = 100
      harness.state.run.coins = 10_000
      harness.state.run.gross = 10_000
      const seen: number[] = []
      for (let level = 0; level < 5; level++) {
        const before = harness.state.run.coins
        harness.buy(id)
        seen.push(before - harness.state.run.coins)
      }
      return seen
    }
    expect(prices('motor')).toEqual([6, 9, 13, 19, 28])
    expect(prices('sponsor')).toEqual([12, 18, 27, 41, 62])
    expect(prices('track')).toEqual([45, 74, 122, 201, 332])
  })
})
