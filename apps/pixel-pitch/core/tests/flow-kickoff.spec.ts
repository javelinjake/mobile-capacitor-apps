import type { ClubState, FlowContext, OwnedCard } from '../src'
import { describe, expect, it } from 'vitest'
import { autoPick, DEFAULT_CONFIG, generateCatalogue, isGameRuleError, kickOffNow, kickoffPrice, newClubState, promotionGate, rampStart, toFielded } from '../src'

const config = DEFAULT_CONFIG
const MIN = 60_000
const T0 = Date.UTC(2026, 10, 9, 12)
const catalogue = generateCatalogue(config)
const byId = new Map(catalogue.map(player => [player.id, player]))
const cards: OwnedCard[] = catalogue.filter(player => player.rarity === 'legend').slice(0, 5).map((player, index) => ({ id: `c${index}`, playerId: player.id, stars: 1, trained: 0, copies: 0 }))

/** A club with five strong players picked into the lineup, the next match far off. */
function context(now = T0, edit: (state: ClubState) => ClubState = state => state): FlowContext {
  const base = newClubState(T0, config)
  const ids = autoPick(base.formation, cards.map(card => ({ id: card.id, ...toFielded(card, byId.get(card.playerId)!, config) })), config).ids
  return { state: edit({ ...base, lineup: ids, league: { ...base.league, nextKickoffAt: now + 3 * 60 * MIN } }), cards, catalogue, players: id => byId.get(id), config, clubId: 'club-1', now }
}

function refusal(run: () => unknown) {
  try {
    run()
  }
  catch (error) {
    return isGameRuleError(error) ? error.code : 'other'
  }
  return 'accepted'
}

describe('kickOffNow', () => {
  it('plays the next league match now, free in the opening run, pays it, and starts the timer again from it', () => {
    const ctx = context()
    const result = kickOffNow(ctx)
    const fixture = result.extra!.fixture
    expect(fixture).toMatchObject({ no: 0, kickoffAt: T0, tier: 1 })
    expect(result.extra!.gems).toBe(0)
    expect(result.state.idle.gems).toBe(ctx.state.idle.gems)
    expect(result.state.coins - ctx.state.coins).toBe(fixture.coins)
    expect(result.ledger).toContainEqual({ currency: 'coins', amount: fixture.coins, reason: 'matches', ref: 'fixtures 0-0' })
    expect(result.state.league.fixtureNo).toBe(1)
    expect(result.state.league.points).toBe(fixture.points)
    expect(result.state.league.nextKickoffAt).toBe(T0 + config.league.openingGapsMinutes[1] * MIN)
    // The player is there for it: its moment is live, not news.
    expect(result.state.live?.fixtureNo).toBe(0)
    expect(result.state.news).toBeNull()
  })

  it('refuses a club with nobody in the line-up', () => {
    const ctx = context(T0, state => ({ ...state, lineup: state.lineup.map(() => null) }))
    expect(refusal(() => kickOffNow(ctx))).toBe('no-lineup')
  })

  it('costs gems after the opening run, a few a day', () => {
    const past = (state: ClubState) => ({ ...state, idle: { ...state.idle, gems: 100 }, league: { ...state.league, fixtureNo: rampStart(state.league, config) } })
    let ctx = context(T0, past)
    expect(kickoffPrice(ctx.state, config, T0)).toEqual({ free: false, gems: config.shop.gems.kickoffNow, left: config.league.kickoffsPerDay })
    for (let match = 0; match < config.league.kickoffsPerDay; match++) {
      const result = kickOffNow(ctx)
      expect(result.state.idle.gems).toBe(ctx.state.idle.gems - config.shop.gems.kickoffNow)
      expect(result.ledger).toContainEqual({ currency: 'gems', amount: -config.shop.gems.kickoffNow, reason: 'kickoff-now', ref: String(ctx.state.league.fixtureNo) })
      ctx = { ...ctx, now: ctx.now + MIN, state: result.state }
    }
    expect(refusal(() => kickOffNow(ctx))).toBe('daily-limit')
    // A new day allows more.
    expect(refusal(() => kickOffNow({ ...ctx, now: ctx.now + 24 * 60 * MIN, state: { ...ctx.state, league: { ...ctx.state.league, nextKickoffAt: ctx.now + 48 * 60 * MIN } } }))).toBe('accepted')
    expect(refusal(() => kickOffNow({ ...ctx, now: ctx.now + 24 * 60 * MIN, state: { ...ctx.state, idle: { ...ctx.state.idle, gems: 0 } } }))).toBe('gems')
  })

  it('refuses a match or a price the player was not shown', () => {
    const past = (state: ClubState) => ({ ...state, idle: { ...state.idle, gems: 100 }, league: { ...state.league, fixtureNo: rampStart(state.league, config) } })
    const ctx = context(T0, past)
    const no = ctx.state.league.fixtureNo
    const gems = config.shop.gems.kickoffNow
    expect(refusal(() => kickOffNow(ctx, { fixtureNo: no, gems }))).toBe('accepted')
    // The timer played the match on screen: the next one is not what was shown.
    expect(refusal(() => kickOffNow(ctx, { fixtureNo: no - 1, gems }))).toBe('kickoff-changed')
    // The price went up since it was shown; a lower price is fine.
    expect(refusal(() => kickOffNow(ctx, { fixtureNo: no, gems: gems - 1 }))).toBe('kickoff-price-changed')
    expect(refusal(() => kickOffNow(ctx, { fixtureNo: no, gems: gems + 10 }))).toBe('accepted')
  })

  it('ends the run with the first promotion: the ramp starts and the next kick-off costs gems', () => {
    const ctx = context(T0, state => ({ ...state, league: { ...state.league, points: promotionGate(1, config) - 3, fixtureNo: 8 } }))
    const result = kickOffNow(ctx)
    expect(result.extra!.fixture.promotedTo).toBe(2)
    expect(result.state.league.rampFrom).toBe(9)
    expect(result.state.league.nextKickoffAt).toBe(T0 + config.league.rampGapsMinutes[0] * MIN)
    expect(kickoffPrice(result.state, config, T0).free).toBe(false)
  })

  it('banks the live moment of the match before when it could still change the result', () => {
    const first = kickOffNow(context())
    const live = first.state.live!
    const level = { ...live, result: 'draw' as const, goalsFor: 1, goalsAgainst: 1 }
    const second = kickOffNow({ ...context(), now: T0 + MIN, state: { ...first.state, live: level } })
    expect(second.state.live?.fixtureNo).toBe(1)
    expect(second.state.chances).toContainEqual({ ...level, live: false, expiresAt: null })
  })

  it('lets an unfinished warm-up go', () => {
    const ctx = context(T0, state => ({ ...state, ticket: { id: '1', kind: 'warmup', cabinet: 'kick', seed: 's', issuedAt: T0, paid: false, tier: 1 } }))
    expect(kickOffNow(ctx).state.ticket).toBeNull()
  })
})
