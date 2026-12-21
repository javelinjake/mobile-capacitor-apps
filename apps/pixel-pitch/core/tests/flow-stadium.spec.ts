import type { ClubState, FlowContext } from '../src'
import { describe, expect, it } from 'vitest'
import { collectIdle, collectStadium, DEFAULT_CONFIG, generateCatalogue, isGameRuleError, newClubState, pendingStadiumCoins, stadiumRate, upgradeStadium, upgradeStand } from '../src'
import { stadiumStage } from '../src/flow-stadium'

const config = { ...DEFAULT_CONFIG, cabinets: { ...DEFAULT_CONFIG.cabinets, hotBonus: 0 } }
const HOUR = 60 * 60 * 1000
const DAY = 24 * HOUR
const T0 = Date.UTC(2026, 10, 9, 12)
const catalogue = generateCatalogue(config)
const byId = new Map(catalogue.map(player => [player.id, player]))

function context(patch: (state: ClubState) => ClubState = state => state, now = T0): FlowContext {
  return { state: patch(newClubState(T0, config)), cards: [], catalogue, players: id => byId.get(id), config, clubId: 'club-1', now }
}
const withNow = (ctx: FlowContext, now: number): FlowContext => ({ ...ctx, now })
function code(run: () => unknown) {
  try {
    run()
    return 'accepted'
  }
  catch (error) {
    return isGameRuleError(error) ? error.code : 'other'
  }
}

describe('collecting everything that filled while away', () => {
  it('takes the stadium coins and the tray tokens in one go, with a ledger line for each', () => {
    const ctx = withNow(context(), T0 + 4 * HOUR)
    const { state, ledger, extra } = collectIdle(ctx)
    expect(extra).toEqual({ coins: config.stadium.coinsPerHour[0] * 4, tokens: 96 })
    expect(state.coins).toBe(config.stadium.coinsPerHour[0] * 4)
    expect(state.tokens).toBe(96)
    expect(state.idle.stadiumCollectedAt).toBe(ctx.now)
    expect(state.idle.trayCollectedAt).toBe(ctx.now)
    expect(ledger!.map(entry => entry.reason)).toEqual(['stadium', 'tray'])
  })

  it('takes whichever has something in it, and refuses when both are empty', () => {
    const tray = withNow(context(state => ({ ...state, idle: { ...state.idle, stadiumCollectedAt: T0 + 4 * HOUR } })), T0 + 4 * HOUR)
    expect(collectIdle(tray).extra).toEqual({ coins: 0, tokens: 96 })
    expect(collectIdle(tray).state.idle.stadiumCollectedAt).toBe(T0 + 4 * HOUR)
    const stadium = withNow(context(state => ({ ...state, idle: { ...state.idle, trayCollectedAt: T0 + 4 * HOUR } })), T0 + 4 * HOUR)
    expect(collectIdle(stadium).extra).toEqual({ coins: config.stadium.coinsPerHour[0] * 4, tokens: 0 })
    expect(code(() => collectIdle(context()))).toBe('empty')
  })
})

describe('the stadium', () => {
  it('fills at the level\'s rate, holds 8 hours, and is collected into the wallet', () => {
    const ctx = withNow(context(), T0 + 2 * HOUR)
    expect(pendingStadiumCoins(ctx.state.idle, config, ctx.now)).toBe(config.stadium.coinsPerHour[0] * 2)
    const done = collectStadium(ctx)
    expect(done.extra!.coins).toBe(config.stadium.coinsPerHour[0] * 2)
    expect(done.state.coins).toBe(config.stadium.coinsPerHour[0] * 2)
    expect(done.state.idle.stadiumCollectedAt).toBe(ctx.now)
    expect(collectStadium(withNow(context(), T0 + 3 * DAY)).extra!.coins).toBe(config.stadium.coinsPerHour[0] * 8)
    expect(code(() => collectStadium(context()))).toBe('empty')
  })

  it('counts towards the stadium goal', () => {
    const ctx = withNow(context(state => ({ ...state, daily: { day: 0, goals: [{ id: 'stadium', kind: 'collectStadium', target: 1, progress: 0, claimed: false }], freePackClaimed: false } })), T0 + HOUR)
    expect(collectStadium(ctx).state.daily.goals[0].progress).toBe(1)
  })

  it('builds the cheapest stand level when none is named, for its price, collecting the pile first', () => {
    const rich = withNow(context(state => ({ ...state, coins: config.stadium.stands[0].cost[0] })), T0 + 2 * HOUR)
    const done = upgradeStadium(rich)
    expect(done.state.idle.stadiumLevel).toBe(2)
    expect(done.state.idle.stands).toEqual([1, 0, 0, 0])
    expect(done.extra).toEqual({ stand: 'north', level: 1, cost: config.stadium.stands[0].cost[0], readyAt: rich.now })
    // The pile of 120 coins was collected, then the price paid.
    expect(done.state.coins).toBe(config.stadium.coinsPerHour[0] * 2)
    expect(done.state.idle.stadiumCollectedAt).toBe(rich.now)
    expect(done.ledger).toHaveLength(2)
  })

  it('can be paid for with the pile it has collected', () => {
    const exact = withNow(context(state => ({ ...state, coins: config.stadium.stands[0].cost[0] - 100 })), T0 + 2 * HOUR)
    expect(code(() => upgradeStadium(exact))).toBe('accepted')
    expect(code(() => upgradeStadium(withNow(context(state => ({ ...state, coins: 10 })), T0 + HOUR)))).toBe('coins')
  })

  it('builds any stand, a level at a time, until each is built in full', () => {
    const rich = withNow(context(state => ({ ...state, coins: 100_000_000 })), T0)
    const west = upgradeStand(rich, 'west')
    expect(west.state.idle.stands).toEqual([0, 0, 0, 1])
    expect(west.state.coins).toBe(100_000_000 - config.stadium.stands[3].cost[0])
    expect(code(() => upgradeStand(rich, 'roof'))).toBe('stand')
    const full = context(state => ({ ...state, coins: 100_000_000, idle: { ...state.idle, stands: config.stadium.stands.map(stand => stand.cost.length) } }))
    expect(code(() => upgradeStand(full, 'north'))).toBe('max-level')
    expect(code(() => upgradeStadium(full))).toBe('max-level')
    // The first nine levels, cheapest first, cost what the old stadium's nine did, and pay what it paid.
    let ctx = rich
    for (let built = 0; built < 7; built++)
      ctx = { ...ctx, state: upgradeStadium(ctx).state }
    expect(stadiumRate(ctx.state.idle, config)).toBe(config.stadium.coinsPerHour[7])
  })

  it('shows a bigger stadium at levels 4 and 8', () => {
    expect([1, 3, 4, 7, 8, 10].map(stadiumStage)).toEqual([1, 1, 2, 2, 3, 3])
  })
})
