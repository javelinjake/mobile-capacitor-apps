import type { ClubState, FlowContext } from '../src'
import { describe, expect, it } from 'vitest'
import { AD_REWARDS, adOffers, applyAdReward, collectStadium, DEFAULT_CONFIG, energyAt, generateCatalogue, isGameRuleError, newClubState, passSkipsAd } from '../src'

const config = { ...DEFAULT_CONFIG, cabinets: { ...DEFAULT_CONFIG.cabinets, energy: { max: 5, maxWithPass: 6, regenMinutes: 90 } } }
const MINUTE = 60_000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR
const T0 = Date.UTC(2026, 10, 9, 12)
const day0 = Math.floor(T0 / DAY)
const catalogue = generateCatalogue(config)
const byId = new Map(catalogue.map(player => [player.id, player]))

/** A club that has played its first league match (ads are offered only after it), with `patch` on top. */
function context(patch: (state: ClubState) => ClubState = state => state, now = T0): FlowContext {
  const base = newClubState(T0 - DAY, config)
  const played = { ...base, league: { ...base.league, fixtureNo: 1 } }
  return { state: patch(played), cards: [], catalogue, players: id => byId.get(id), config, clubId: 'club-1', now }
}
function code(run: () => unknown) {
  try {
    run()
    return 'accepted'
  }
  catch (error) {
    return isGameRuleError(error) ? error.code : 'other'
  }
}

describe('rewarded ads', () => {
  it('offers nothing before the first league match', () => {
    const fresh = { ...context(), state: newClubState(T0, config) }
    expect(Object.values(adOffers(fresh.state, config, T0)).every(offer => !offer.open && offer.why === 'early')).toBe(true)
    expect(code(() => applyAdReward(fresh, 'pack'))).toBe('ad-early')
  })

  it('pays the stadium collection again for ten minutes, three times a day', () => {
    let ctx = { ...context(), now: T0 + 4 * HOUR }
    ctx = { ...ctx, state: collectStadium(ctx).state }
    const coins = ctx.state.ads.lastStadium!.coins
    expect(coins).toBeGreaterThan(0)
    expect(adOffers(ctx.state, config, ctx.now + 11 * MINUTE).stadium).toMatchObject({ open: false, why: 'nothing' })

    const doubled = applyAdReward({ ...ctx, now: ctx.now + 5 * MINUTE }, 'stadium')
    expect(doubled.state.coins).toBe(ctx.state.coins + coins)
    expect(doubled.ledger).toEqual([{ currency: 'coins', amount: coins, reason: 'ad-stadium' }])
    // Once per collection.
    expect(code(() => applyAdReward({ ...ctx, state: doubled.state }, 'stadium'))).toBe('ad-nothing')

    // Three a day: the fourth collection that day cannot be doubled.
    let state = doubled.state
    for (let time = 1; time <= 3; time++) {
      const now = ctx.now + time * HOUR
      state = collectStadium({ ...ctx, state, now }).state
      if (time < 3)
        state = applyAdReward({ ...ctx, state, now }, 'stadium').state
    }
    expect(adOffers(state, config, ctx.now + 3 * HOUR).stadium).toMatchObject({ open: false, why: 'used', left: 0 })
    // A new day, a new three.
    const tomorrow = collectStadium({ ...ctx, state, now: ctx.now + DAY }).state
    expect(adOffers(tomorrow, config, ctx.now + DAY).stadium).toMatchObject({ open: true, left: 2 })
  })

  it('gives one more arcade play only when the energy is out', () => {
    expect(code(() => applyAdReward(context(), 'arcade'))).toBe('ad-nothing')
    const out = context(state => ({ ...state, energy: { fullAt: T0 + 5 * config.cabinets.energy.regenMinutes * MINUTE } }))
    expect(energyAt(out.state, config, T0)).toBe(0)
    expect(energyAt(applyAdReward(out, 'arcade').state, config, T0)).toBe(1)
  })

  it('still gives a play when the energy was spent under the League Pass, after the Pass has ended', () => {
    const { regenMinutes, maxWithPass } = config.cabinets.energy
    // Every point of the Pass's bigger bar spent, then the Pass over: the bar is further from full than an empty one.
    const spent = context(state => ({ ...state, energy: { fullAt: T0 + maxWithPass * regenMinutes * MINUTE } }))
    expect(energyAt(spent.state, config, T0)).toBe(0)
    expect(energyAt(applyAdReward(spent, 'arcade').state, config, T0)).toBe(1)
  })

  it('puts a pack on the shelf when it has room', () => {
    const room = context(state => ({ ...state, idle: { ...state.idle, shelfPacks: 1 } }))
    expect(applyAdReward(room, 'pack').state.idle.shelfPacks).toBe(2)
    expect(code(() => applyAdReward(context(state => ({ ...state, idle: { ...state.idle, shelfPacks: 3 } })), 'pack'))).toBe('ad-nothing')
  })

  it('keeps a broken streak, once a day', () => {
    const broken = { ...context(state => ({ ...state, calendar: { streak: 3, lastClaimDay: day0, strictFrom: day0 } })), now: T0 + 2 * DAY }
    const kept = applyAdReward(broken, 'streak')
    expect(kept.state.calendar.lastClaimDay).toBe(day0 + 1)
    expect(kept.state.idle.gems).toBe(broken.state.idle.gems)
    expect(adOffers(kept.state, config, broken.now).streak.open).toBe(false)
  })

  it('refuses anything that is not a reward', () => {
    expect(code(() => applyAdReward(context(), 'gems' as never))).toBe('ad-reward')
  })
})

describe('passSkipsAd', () => {
  it('lets a Pass holder skip the ad for everything but the pack, which is random', () => {
    expect(AD_REWARDS.filter(reward => !passSkipsAd(reward))).toEqual(['pack'])
  })
})
