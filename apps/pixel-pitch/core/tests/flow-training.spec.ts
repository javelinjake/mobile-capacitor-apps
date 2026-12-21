import type { ClubState, FlowContext, OwnedCard } from '../src'
import { describe, expect, it } from 'vitest'
import { assistantWarmup, buildGround, collectTraining, DEFAULT_CONFIG, generateCatalogue, groundLevelAt, isGameRuleError, matchWarmup, newClubState, parseConfig, sellCard, sessionCost, startTraining, syncClub, trainInClub, trainingCost } from '../src'

const config = DEFAULT_CONFIG
const MIN = 60_000
const HOUR = 60 * MIN
const T0 = Date.UTC(2026, 10, 9, 12)
const catalogue = generateCatalogue(config)
const byId = new Map(catalogue.map(player => [player.id, player]))
const players = (id: string) => byId.get(id)
const training = config.grounds.buildings.find(building => building.id === 'training')!
const office = config.grounds.buildings.find(building => building.id === 'office')!
const cards: OwnedCard[] = catalogue.slice(0, 3).map((player, index) => ({ id: String(index + 1), playerId: player.id, stars: 1, trained: 0, copies: 0 }))

/** A club with money, in the league the building opens in, with the training ground (or office) built to `level`. */
function context(patch: (state: ClubState) => ClubState = state => state, now = T0): FlowContext {
  const base = { ...newClubState(T0, config), coins: 1_000_000, lineup: [null, null, null, null, null] }
  return { state: patch({ ...base, league: { ...base.league, tier: 3 } }), cards, catalogue, players, config, clubId: 'club-t', now }
}
const withLevel = (id: 'training' | 'office', level: number) => (state: ClubState): ClubState => ({ ...state, grounds: { ...state.grounds, levels: { ...state.grounds.levels, [id]: level } } })

function code(run: () => unknown) {
  try {
    run()
    return 'accepted'
  }
  catch (error) {
    return isGameRuleError(error) ? error.code : 'other'
  }
}

describe('the Training Ground', () => {
  it('opens in Park League 2, and the first level is built at once', () => {
    const early = { ...context(), state: { ...context().state, league: { ...context().state.league, tier: 1 } } }
    expect(code(() => buildGround(early, 'training'))).toBe('locked')
    const built = buildGround(context(), 'training')
    expect(built.state.grounds.levels.training).toBe(1)
  })

  it('takes a player for a session at a discount, and +1 trained when it is collected after the session', () => {
    const ctx = context(withLevel('training', 1))
    const onTheSpot = trainingCost(cards[0], players(cards[0].playerId)!, config) as { cost: number }
    const started = startTraining(ctx, '1')
    const cost = sessionCost(onTheSpot.cost, training.levels[0].discount)
    expect(cost).toBeLessThan(onTheSpot.cost)
    expect(started.extra).toEqual({ cardId: '1', cost, readyAt: T0 + training.levels[0].trainMinutes * MIN })
    expect(started.state.coins).toBe(ctx.state.coins - cost)
    expect(started.ledger).toEqual([{ currency: 'coins', amount: -cost, reason: 'train', ref: 'ground:1' }])
    expect(started.cards).toBeUndefined()

    const early = { ...ctx, state: started.state, now: T0 + 10 * MIN }
    expect(code(() => collectTraining(early))).toBe('nothing-ready')
    const done = collectTraining({ ...ctx, state: started.state, now: started.extra!.readyAt })
    expect(done.extra).toEqual({ collected: [{ cardId: '1', trained: 1 }] })
    expect(done.cards!.find(card => card.id === '1')!.trained).toBe(1)
    expect(done.state.grounds.training).toEqual([])
  })

  it('has as many slots as its level, one session a player, and none before it is built', () => {
    expect(code(() => startTraining(context(), '1'))).toBe('no-training-ground')
    const ctx = context(withLevel('training', 1))
    const first = startTraining(ctx, '1')
    expect(code(() => startTraining({ ...ctx, state: first.state }, '1'))).toBe('in-training')
    expect(code(() => startTraining({ ...ctx, state: first.state }, '2'))).toBe('slots-full')
    const bigger = context(withLevel('training', 3))
    const a = startTraining(bigger, '1')
    expect(code(() => startTraining({ ...bigger, state: a.state }, '2'))).toBe('accepted')
  })

  it('keeps a player in a session from being sold or trained on the spot', () => {
    const ctx = context(withLevel('training', 1))
    const started = startTraining(ctx, '1')
    expect(code(() => sellCard(started.state, cards, '1', players, config))).toBe('in-training')
    expect(code(() => trainInClub(started.state, cards, '1', players, config))).toBe('in-training')
    expect(code(() => sellCard(started.state, cards, '2', players, config))).toBe('accepted')
  })

  it('refuses a session without the coins, and for a fully trained player', () => {
    expect(code(() => startTraining(context(state => ({ ...withLevel('training', 1)(state), coins: 0 })), '1'))).toBe('coins')
    const maxed = cards.map(card => (card.id === '1' ? { ...card, trained: config.cards.trainingCap[players(card.playerId)!.rarity] } : card))
    expect(code(() => startTraining({ ...context(withLevel('training', 1)), cards: maxed }, '1'))).toBe('maxed')
  })
})

describe('the Manager\'s Office', () => {
  it('warms the side up by its level, and the player\'s own warm-up wins when it is bigger', () => {
    const state = withLevel('office', 2)(context().state)
    expect(assistantWarmup(state, config, T0)).toBe(office.levels[1].warmup)
    expect(matchWarmup(state, config, T0)).toBe(office.levels[1].warmup)
    const warmed = { ...state, league: { ...state.league, warmupBonus: config.match.warmupGold } }
    expect(matchWarmup(warmed, config, T0)).toBe(config.match.warmupGold)
    expect(assistantWarmup(context().state, config, T0)).toBe(0)
  })

  it('counts a level under way only from the moment it is done', () => {
    const state = withLevel('office', 1)(context().state)
    const building = { ...state, grounds: { ...state.grounds, build: { kind: 'ground' as const, id: 'office', level: 2, readyAt: T0 + HOUR } } }
    expect(groundLevelAt(building, 'office', T0)).toBe(1)
    expect(groundLevelAt(building, 'office', T0 + HOUR)).toBe(2)
  })

  it('plays every league match with the assistant\'s warm-up, the same whether visited often or once', () => {
    const state = withLevel('office', 4)(context().state)
    const due = state.league.nextKickoffAt + 6 * HOUR
    const synced = syncClub({ state, cards, players, clubId: 'club-t', config, now: due })
    expect(synced.fixtures.length).toBeGreaterThan(1)
    for (const fixture of synced.fixtures)
      expect(fixture.warmupBonus).toBe(office.levels[3].warmup)
  })

  it('may never warm up more than a decent kick', () => {
    const levels = office.levels.map(level => ({ ...level, warmup: config.match.warmupGreen + 0.01 }))
    expect(() => parseConfig({ ...config, grounds: { buildings: [{ ...office, levels }] } })).toThrow(/warmupGreen/)
  })
})
