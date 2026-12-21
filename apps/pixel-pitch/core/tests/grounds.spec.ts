import type { ClubState, FlowContext } from '../src'
import { describe, expect, it } from 'vitest'
import { buildGround, DEFAULT_CONFIG, energyAt, energyMax, generateCatalogue, groundLevel, isGameRuleError, newClubState, parseConfig, pendingStadiumCoins, regenMs, spendEnergy, stadiumPile, stadiumRate, syncClub, upgradeStand, upgradeState } from '../src'

const config = DEFAULT_CONFIG
const MIN = 60_000
const HOUR = 60 * MIN
const T0 = Date.UTC(2026, 10, 9, 12)
const catalogue = generateCatalogue(config)
const byId = new Map(catalogue.map(player => [player.id, player]))
const physio = config.grounds.buildings.find(building => building.id === 'physio')!

function context(patch: (state: ClubState) => ClubState = state => state, now = T0): FlowContext {
  return { state: patch({ ...newClubState(T0, config), coins: 1_000_000 }), cards: [], catalogue, players: id => byId.get(id), config, clubId: 'club-g', now }
}
const sync = (state: ClubState, now: number) => syncClub({ state, cards: [], players: id => byId.get(id), clubId: 'club-g', config, now })

function code(run: () => unknown) {
  try {
    run()
    return 'accepted'
  }
  catch (error) {
    return isGameRuleError(error) ? error.code : 'other'
  }
}

describe('the Physio Room', () => {
  it('builds its first level at once, for its price, and the bar is one bigger and still full', () => {
    const ctx = context()
    const max = energyMax(ctx.state, config)
    const built = buildGround(ctx, 'physio')
    expect(built.extra).toEqual({ id: 'physio', level: 1, cost: physio.levels[0].cost, readyAt: T0 })
    expect(built.ledger).toEqual([{ currency: 'coins', amount: -physio.levels[0].cost, reason: 'ground', ref: 'physio:1' }])
    expect(built.state.coins).toBe(ctx.state.coins - physio.levels[0].cost)
    expect(groundLevel(built.state, 'physio')).toBe(1)
    expect(built.state.grounds.build).toBeNull()
    expect(energyMax(built.state, config)).toBe(max + physio.levels[0].energy)
    expect(energyAt(built.state, config, T0)).toBe(max + physio.levels[0].energy)
  })

  it('takes real time at a later level: one build at a time, finished by the sync after its time, as of that time', () => {
    const first = buildGround(context(), 'physio').state
    // Two plays spent: the bar is two short.
    const spent = spendEnergy(spendEnergy(first, config, T0), config, T0)
    const second = buildGround({ ...context(), state: spent }, 'physio')
    const readyAt = T0 + physio.levels[1].buildMinutes * MIN
    expect(second.state.grounds.build).toEqual({ kind: 'ground', id: 'physio', level: 2, readyAt })
    expect(groundLevel(second.state, 'physio')).toBe(1)
    // One slot: no other build meanwhile, a stand included.
    expect(code(() => buildGround({ ...context(), state: second.state, now: T0 + MIN }, 'physio'))).toBe('building')
    expect(code(() => upgradeStand({ ...context(), state: second.state, now: T0 + MIN }, 'north'))).toBe('building')

    expect(sync(second.state, readyAt - 1).state.grounds.build).not.toBeNull()
    const done = sync(second.state, readyAt + HOUR).state
    expect(done.grounds.build).toBeNull()
    expect(groundLevel(done, 'physio')).toBe(2)
    expect(regenMs(done, config)).toBe(physio.levels[1].regenMinutes! * MIN)
    expect(done.news?.built).toEqual([{ kind: 'ground', id: 'physio', level: 2 }])
    // The two missing points came back at the old pace until the level was done, and at the new one after.
    const back = (state: ClubState, at: number) => energyAt(state, config, at)
    expect(back(done, readyAt)).toBe(back(sync(second.state, readyAt).state, readyAt))
  })

  it('refuses without the coins, past the last level, and a building there is not', () => {
    expect(code(() => buildGround(context(state => ({ ...state, coins: 10 })), 'physio'))).toBe('coins')
    expect(code(() => buildGround(context(), 'roof'))).toBe('ground')
    const top = context(state => ({ ...state, grounds: { ...state.grounds, levels: { physio: physio.levels.length } } }))
    expect(code(() => buildGround(top, 'physio'))).toBe('max-level')
  })

  it('is paid with the stadium\'s pile too, collected first, as a stand is', () => {
    const cost = physio.levels[0].cost
    // Not enough in hand, but enough with what has piled up in the stadium since kick-off.
    const at = T0 + 48 * HOUR
    const stands = { ...context(state => ({ ...state, idle: { ...state.idle, stands: [1, 1, 0, 0] } })) }
    const pile = stadiumPile(stands.state, config, at)
    expect(pile).toBeGreaterThan(0)
    const hand = Math.max(0, cost - pile)
    const ctx = { ...stands, state: { ...stands.state, coins: hand }, now: at }
    expect(hand).toBeLessThan(cost)
    const built = buildGround(ctx, 'physio')
    expect(built.ledger).toEqual([{ currency: 'coins', amount: pile, reason: 'stadium' }, { currency: 'coins', amount: -cost, reason: 'ground', ref: 'physio:1' }])
    expect(built.state.coins).toBe(hand + pile - cost)
    expect(built.state.idle.stadiumCollectedAt).toBe(ctx.now)
    expect(stadiumPile(built.state, config, ctx.now)).toBe(0)
  })

  it('waits for its plot to open in the league', () => {
    const later = parseConfig({ ...config, grounds: { buildings: [{ ...physio, unlockTier: 2 }] } })
    const ctx = { ...context(), config: later }
    expect(code(() => buildGround(ctx, 'physio'))).toBe('locked')
    expect(code(() => buildGround({ ...ctx, state: { ...ctx.state, league: { ...ctx.state.league, tier: 2 } } }, 'physio'))).toBe('accepted')
  })
})

describe('timed stand levels', () => {
  it('build in the slot, and the stadium\'s pile carries on without a coin lost when the new level lands', () => {
    const ctx = context(state => ({ ...state, idle: { ...state.idle, stands: [3, 0, 0, 0], stadiumLevel: 4 } }))
    const minutes = config.stadium.stands[0].buildMinutes[3]
    expect(minutes).toBeGreaterThan(0)
    const started = upgradeStand(ctx, 'north')
    const readyAt = T0 + minutes * MIN
    expect(started.state.grounds.build).toEqual({ kind: 'stand', id: 'north', level: 4, readyAt })
    expect(started.state.idle.stands).toEqual([3, 0, 0, 0])
    const before = stadiumRate(started.state.idle, config)
    const done = sync(started.state, readyAt + HOUR).state
    expect(done.idle.stands).toEqual([4, 0, 0, 0])
    const after = stadiumRate(done.idle, config)
    const expected = Math.floor(before * minutes / 60 + after)
    expect(Math.abs(pendingStadiumCoins(done.idle, config, readyAt + HOUR) - expected)).toBeLessThanOrEqual(1)
  })

  it('give the same club whether the sync comes at once or in pieces', () => {
    const ctx = context(state => ({ ...state, idle: { ...state.idle, stands: [3, 0, 0, 0], stadiumLevel: 4 } }))
    const started = upgradeStand(ctx, 'north').state
    const end = T0 + 10 * HOUR
    let pieces = started
    for (const at of [T0 + 5 * MIN, T0 + 31 * MIN, T0 + 2 * HOUR, end])
      pieces = sync(pieces, at).state
    const once = sync(started, end).state
    // Daily gems, the streak's start, cups and news depend on the visits (see `club.spec`), so they are left out.
    const strip = (state: ClubState) => ({ ...state, idle: { ...state.idle, gems: 0, gemsGrantedForDay: 0 }, calendar: { ...state.calendar, strictFrom: 0 }, cups: null, news: null })
    expect(strip(pieces)).toEqual(strip(once))
  })
})

describe('an older club', () => {
  it('has no buildings, an empty slot, no one training and no intake taken', () => {
    const { grounds: _grounds, ...old } = newClubState(T0, config)
    expect(upgradeState(old, config).grounds).toEqual({ levels: {}, build: null, training: [], academy: { picks: 0, nextAt: 0 } })
  })
})
