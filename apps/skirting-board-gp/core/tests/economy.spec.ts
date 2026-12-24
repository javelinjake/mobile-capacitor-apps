import type { EconomyState } from '../src'
import { describe, expect, it } from 'vitest'
import { DEFAULT_BALANCE as BALANCE, batteryNow, buildTrack, buy, carRate, catchBattery, creditsPerMs, entryPhase, isShown, lapValue, newEconomy, nextMilestone, nextTrack, offers, parseBalance, ROOM_IDS, settle, tap, tapValue, upgradeCap, upgradePrice } from '../src'

const SEED = 7
const fresh = (patch: Partial<EconomyState> = {}): EconomyState => ({ ...newEconomy(BALANCE, SEED), ...patch })
const rich = (patch: Partial<EconomyState> = {}) => fresh({ coins: 10_000_000, gross: 10_000_000, ...patch })

/** Taps `times` times, with no time passing. */
function tapping(state: EconomyState, times: number) {
  let current = state
  const results = Array.from({ length: times }, () => {
    const result = tap(current, BALANCE)
    current = result.state
    return result
  })
  return { state: current, results }
}

describe('tapping', () => {
  it('pays every tap at once, and a lucky one ten times over', () => {
    const { state, results } = tapping(fresh(), 400)
    const lucky = results.filter(result => result.lucky)
    expect(lucky.length).toBeGreaterThan(8)
    expect(lucky.length).toBeLessThan(40)
    expect(results.find(result => !result.lucky)!.credits).toBe(1)
    expect(lucky[0]!.credits).toBe(10)
    expect(state.coins).toBe(results.reduce((sum, result) => sum + result.credits, 0))
    expect(state).toMatchObject({ taps: 400, gross: state.coins })
  })

  it('is the same every time from the same save', () => {
    expect(tapping(fresh(), 50)).toEqual(tapping(fresh(), 50))
  })

  it('sets the turbo off when the bar fills; taps during it pay but do not charge the next', () => {
    const { state, results } = tapping(fresh(), BALANCE.turbo.taps)
    expect(results.filter(result => result.turbo)).toHaveLength(1)
    expect(results.at(-1)!.turbo).toBe(true)
    expect(state.turbo).toEqual({ charge: 0, leftMs: BALANCE.turbo.ms })
    const during = tapping(state, 5).state
    expect(during.turbo).toEqual(state.turbo)
    expect(during.coins).toBeGreaterThan(state.coins)
  })

  it('is worth more with each level, double at a milestone, and by the circuit', () => {
    const at = (level: number, track = 0) => tapValue(fresh({ track, level: { motor: 0, tap: level, car: 0, sponsor: 0 } }), BALANCE)
    expect([0, 1, 9, 10].map(level => at(level))).toEqual([1, 2, 10, 22])
    expect(at(1, 1)).toBe(4)
    expect(nextMilestone(BALANCE, 'tap', 9)).toBe(10)
    expect(nextMilestone(BALANCE, 'tap', 10)).toBe(25)
    expect(nextMilestone(BALANCE, 'tap', 90)).toBeNull()
    expect(nextMilestone(BALANCE, 'motor', 0)).toBeNull()
  })
})

describe('racing', () => {
  it('pays for each lap of the first car every eight seconds', () => {
    expect(BALANCE.lapWork / carRate(fresh(), BALANCE, 0)).toBe(8000)
    expect(settle(fresh(), BALANCE, 7999)).toMatchObject({ laps: 0, credits: 0 })
    expect(settle(fresh(), BALANCE, 8000)).toMatchObject({ laps: 1, credits: 10 })
  })

  it('gives the same result however an interval is split, through a turbo and batteries', () => {
    const start = rich({ phase: [0, 100, 2_000_000], level: { motor: 3, tap: 1, car: 2, sponsor: 2 }, turbo: { charge: 0, leftMs: 5321 } })
    const whole = settle(start, BALANCE, 400_000).state
    let split = start
    for (const step of [1, 249, 5000, 71, 60_000, 134_679, 200_000])
      split = settle(split, BALANCE, step).state
    expect(split).toEqual(whole)
  })

  it('runs three times as fast in a turbo, for exactly as long as it lasts', () => {
    const boosted = fresh({ turbo: { charge: 0, leftMs: 8000 } })
    expect(settle(boosted, BALANCE, 8000).laps).toBe(3)
    expect(settle(boosted, BALANCE, 16_000).laps).toBe(4)
    expect(settle(boosted, BALANCE, 8000).state.turbo.leftMs).toBe(0)
  })

  it('has the crew tap for the player once a second circuit is up, the same however time is split', () => {
    const crewed = rich({ track: 1, phase: [0], level: { motor: 0, tap: 4, car: 0, sponsor: 0 } })
    expect(settle(crewed, BALANCE, 7000)).toMatchObject({ laps: 0, credits: 7 * tapValue(crewed, BALANCE) })
    expect(creditsPerMs(crewed, BALANCE) * 8000).toBeCloseTo(settle(crewed, BALANCE, 8000).credits)
    expect(settle(fresh(), BALANCE, 7000).credits).toBe(0)
    expect(crewed.taps).toBe(settle(crewed, BALANCE, 7000).state.taps)
  })

  it('changes nothing for no time, and refuses part milliseconds', () => {
    const state = fresh()
    expect(settle(state, BALANCE, 0).state).toBe(state)
    expect(settle(state, BALANCE, -5).state).toBe(state)
    expect(() => settle(state, BALANCE, 1.5)).toThrow(RangeError)
  })
})

describe('buying', () => {
  it('shows nothing to buy at first, then each upgrade as the player gets near it', () => {
    expect(offers(fresh(), BALANCE)).toEqual([])
    expect(nextTrack(fresh(), BALANCE)).toBeNull()
    expect(offers(fresh({ gross: 5 }), BALANCE).map(offer => offer.id)).toEqual(['motor'])
    expect(offers(fresh({ gross: 150 }), BALANCE).map(offer => offer.id)).toEqual(['motor', 'tap', 'car', 'sponsor'])
    expect(nextTrack(fresh({ gross: BALANCE.tracksShownAt }), BALANCE)?.id).toBe('flyover')
    // Something to spend coins on is never shown long before it can be bought.
    for (const id of ['motor', 'tap', 'car', 'sponsor'] as const)
      expect(BALANCE.upgrades[id].shownAt).toBeGreaterThan(BALANCE.upgrades[id].base / 4)
  })

  it('charges the price shown and nothing when the level has moved on', () => {
    const state = fresh({ coins: 20, gross: 20 })
    const bought = buy(state, BALANCE, 'motor', 0)
    expect(bought).toMatchObject({ ok: true, price: 15, state: { coins: 5, level: { motor: 1 } } })
    expect(buy(state, BALANCE, 'motor', 1)).toEqual({ ok: false, reason: 'stale' })
    expect(buy(state, BALANCE, 'sponsor', 0)).toEqual({ ok: false, reason: 'hidden' })
    expect(buy(fresh({ coins: 5, gross: 20 }), BALANCE, 'motor', 0)).toEqual({ ok: false, reason: 'insufficient' })
    expect(buy(rich({ level: { motor: BALANCE.upgrades.motor.cap, tap: 0, car: 0, sponsor: 0 } }), BALANCE, 'motor', BALANCE.upgrades.motor.cap)).toEqual({ ok: false, reason: 'capped' })
    expect(upgradePrice(BALANCE, 'motor', 1)).toBe(21)
  })

  it('puts a new car straight on the track, clear of the others in its lane, up to what the circuit holds', () => {
    let state = rich({ track: 3, coins: 1_000_000_000_000, gross: 1_000_000_000_000 })
    for (let level = 0; level < upgradeCap(state, BALANCE, 'car'); level++) {
      const bought = buy(state, BALANCE, 'car', level)
      if (!bought.ok)
        throw new Error(bought.reason)
      state = { ...bought.state, coins: 1_000_000_000_000 }
      for (const lane of [0, 1]) {
        const cars = state.phase.filter((_, slot) => slot % 2 === lane).sort((a, b) => a - b)
        // Hallway circuit 17.7 m, a car 0.24 m: never closer than four cars' length.
        cars.forEach((car, index) => expect((index > 0 ? car - cars[index - 1]! : car + BALANCE.lapWork - cars.at(-1)!) / BALANCE.lapWork * 17.7).toBeGreaterThan(0.96))
      }
    }
    expect(state.phase).toHaveLength(16)
    expect(buy(state, BALANCE, 'car', 15)).toEqual({ ok: false, reason: 'capped' })
    expect(entryPhase([0, 5], 100)).toBe(50)
    expect(entryPhase([0], 100)).toBe(0)
  })

  it('builds the circuits in order, each lifting what laps and taps pay and how many cars fit', () => {
    let state = rich()
    for (const track of BALANCE.tracks.slice(1, 4)) {
      const before = { lap: lapValue(state, BALANCE), tap: tapValue(state, BALANCE), cars: upgradeCap(state, BALANCE, 'car') }
      expect(buildTrack(state, BALANCE, 'bedroom')).toEqual({ ok: false, reason: 'stale' })
      const built = buildTrack(state, BALANCE, track.id)
      if (!built.ok)
        throw new Error(built.reason)
      expect(built.price).toBe(track.price)
      expect(built.state.phase).toEqual(state.phase)
      state = built.state
      expect(lapValue(state, BALANCE)).toBe(before.lap * 2)
      expect(tapValue(state, BALANCE)).toBe(before.tap * 2)
      expect(upgradeCap(state, BALANCE, 'car')).toBeGreaterThan(before.cars)
    }
    expect(buildTrack(fresh({ coins: 1999, gross: 5000 }), BALANCE, 'flyover')).toEqual({ ok: false, reason: 'insufficient' })
  })

  it('opens each new room with a medal in the first race of the one before, never with coins alone', () => {
    let state = rich({ track: 3, coins: 9_000_000_000_000_000, gross: 9_000_000_000_000_000 })
    for (const [index, room] of ROOM_IDS.entries()) {
      expect(nextTrack(state, BALANCE)).toBeNull()
      state = { ...state, medals: { ...state.medals, [`${room}-2`]: 3 } }
      expect(nextTrack(state, BALANCE)).toBeNull()
      state = { ...state, medals: { ...state.medals, [`${room}-1`]: 1 } }
      const next = ROOM_IDS[index + 1]
      expect(nextTrack(state, BALANCE)?.id).toBe(next)
      if (!next)
        continue
      const before = lapValue({ ...state, medals: {} }, BALANCE)
      const built = buildTrack(state, BALANCE, next)
      if (!built.ok)
        throw new Error(built.reason)
      state = built.state
      expect(lapValue({ ...state, medals: {} }, BALANCE)).toBe(before * 2)
    }
  })

  it('never offers an upgrade that changes nothing', () => {
    for (const id of ['motor', 'sponsor', 'car'] as const) {
      const state = rich()
      const bought = buy(state, BALANCE, id, 0)
      expect(bought.ok && creditsPerMs(bought.state, BALANCE)).toBeGreaterThan(creditsPerMs(state, BALANCE))
    }
    expect(isShown(fresh({ level: { motor: 0, tap: 1, car: 0, sponsor: 0 } }), BALANCE, 'tap')).toBe(true)
  })
})

describe('batteries', () => {
  const due = () => settle(fresh(), BALANCE, newEconomy(BALANCE, SEED).battery.at).state

  it('rolls in after a while, waits, and goes if nobody catches it', () => {
    expect(batteryNow(fresh(), BALANCE)).toBeNull()
    const state = due()
    expect(batteryNow(state, BALANCE)).toMatchObject({ serial: 0, leftMs: BALANCE.battery.staysMs })
    expect(batteryNow(settle(state, BALANCE, BALANCE.battery.staysMs).state, BALANCE)).toBeNull()
    expect(settle(state, BALANCE, 3_600_000).state.battery.serial).toBeGreaterThan(30)
  })

  it('pays once, and only for the one on the floor', () => {
    const state = due()
    const caught = catchBattery(state, BALANCE, 0)
    if (!caught.ok)
      throw new Error('not caught')
    expect(caught.credits).toBe(Math.round(creditsPerMs(state, BALANCE) * 20_000) + 30)
    expect(caught.state.coins).toBe(state.coins + caught.credits)
    expect(catchBattery(caught.state, BALANCE, 0).ok).toBe(false)
    expect(catchBattery(fresh(), BALANCE, 0).ok).toBe(false)
    expect(caught.state.battery.at).toBeGreaterThanOrEqual(state.elapsed + BALANCE.battery.minGapMs)
  })
})

describe('balance data', () => {
  it('refuses tracks that cost less or hold fewer cars than the one before', () => {
    const [first, second] = BALANCE.tracks
    expect(() => parseBalance({ ...BALANCE, tracks: [first, { ...second, price: 0 }] })).toThrow()
    expect(() => parseBalance({ ...BALANCE, tracks: [first, { ...second, cars: 2 }] })).toThrow()
    expect(() => parseBalance({ ...BALANCE, battery: { ...BALANCE.battery, maxGapMs: 1 } })).toThrow()
  })
})
