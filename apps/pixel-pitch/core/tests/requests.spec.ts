import type { ClubState, FlowContext, OwnedCard, PlayerRequest } from '../src'
import { describe, expect, it } from 'vitest'
import { albumSets, benchLimit, buyRequest, buyTransfer, dayIndex, DEFAULT_CONFIG, FOOTBALLERS, isGameRuleError, mergeNeed, newClubState, requestBlock, requestMatches, requestPrice, skillOf, transferOffer, transferPrice, withTeams } from '../src'

const config = DEFAULT_CONFIG
const catalogue = withTeams(FOOTBALLERS, config)
const byId = new Map(catalogue.map(player => [player.id, player]))
const DAY = 24 * 60 * 60 * 1000
const T0 = Date.UTC(2026, 10, 9, 12)
const TIER = config.market.requests.fromTier

function context(overrides: Partial<ClubState> = {}, cards: OwnedCard[] = [], now = T0): FlowContext {
  const fresh = newClubState(T0, config)
  return { state: { ...fresh, coins: 1_000_000, league: { ...fresh.league, tier: TIER }, ...overrides }, cards, catalogue, players: id => byId.get(id), config, clubId: 'club-r', now }
}
function code(run: () => unknown) {
  try {
    run()
    return 'accepted'
  }
  catch (error) {
    return isGameRuleError(error) ? error.code : `other: ${String(error)}`
  }
}
const pro = catalogue.find(player => player.rarity === 'pro' && player.team)!
const day = dayIndex(T0, config)
const buy = (ctx: FlowContext, request: PlayerRequest, playerId: string, price = requestPrice(byId.get(playerId)!, config)) => buyRequest(ctx, { request, playerId, day, price })

describe('player requests', () => {
  it('lists every footballer who fits, best first, at twice the list price', () => {
    const matches = requestMatches({ kind: 'position', target: 'GK' }, context())
    expect(matches.length).toBeGreaterThan(3)
    expect(matches.every(match => match.player.position === 'GK' || match.player.altPosition === 'GK')).toBe(true)
    expect(matches.every(match => match.price === transferPrice(match.player, config) * 2)).toBe(true)
    const skill = skillOf(pro, config)
    expect(requestMatches({ kind: 'skill', target: skill }, context()).every(match => skillOf(match.player, config) === skill)).toBe(true)
    expect(requestMatches({ kind: 'nation', target: String(pro.nation) }, context()).every(match => match.player.nation === pro.nation)).toBe(true)
    expect(requestMatches({ kind: 'team', target: pro.team! }, context()).map(match => match.player.id)).toContain(pro.id)
  })

  it('offers a copy only of a footballer the club has and can still merge, and a set\'s missing players only', () => {
    const card: OwnedCard = { id: 'c1', playerId: pro.id, stars: 2, trained: 0, copies: 1 }
    expect(requestMatches({ kind: 'duplicate', target: pro.id }, context({}, [card])).map(match => [match.player.id, match.stacks])).toEqual([[pro.id, true]])
    expect(requestMatches({ kind: 'duplicate', target: pro.id }, context())).toEqual([])
    expect(requestMatches({ kind: 'duplicate', target: pro.id }, context({}, [{ ...card, stars: config.cards.maxStars }]))).toEqual([])
    const set = albumSets(catalogue, config).find(entry => entry.playerIds.includes(pro.id))!
    const missing = requestMatches({ kind: 'collection', target: set.id }, context({ album: { collected: [pro.id], completed: 0, claimed: [] } }))
    expect(missing.map(match => match.player.id)).not.toContain(pro.id)
    expect(missing.every(match => set.playerIds.includes(match.player.id))).toBe(true)
  })

  it('opens at the configured league and asks no more than the packs there give', () => {
    const low = context({ league: { ...newClubState(T0, config).league, tier: 1 } })
    expect(requestBlock(low)).toMatch(/higher league/)
    expect(code(() => buy(low, { kind: 'position', target: 'FWD' }, pro.id))).toBe('request-limit')
    expect(requestMatches({ kind: 'position', target: 'FWD' }, low).some(match => match.player.rarity === 'legend')).toBe(true)
    // A rarity the club's packs cannot hold is not offered either.
    const noLegends = { ...config, packs: { ...config.packs, oddsByLeague: config.packs.oddsByLeague.map(row => [row[0]! + row[4]!, row[1]!, row[2]!, row[3]!, 0]) } }
    expect(requestMatches({ kind: 'position', target: 'FWD' }, { ...context(), config: noLegends }).some(match => match.player.rarity === 'legend')).toBe(false)
  })

  it('signs the chosen footballer once a day, counted with the list\'s buys, and checks what the manager saw', () => {
    const ctx = context()
    const request: PlayerRequest = { kind: 'team', target: pro.team! }
    expect(code(() => buyRequest(ctx, { request, playerId: pro.id, day: day - 1, price: requestPrice(pro, config) }))).toBe('expired')
    expect(code(() => buy(ctx, request, pro.id, 1))).toBe('price-changed')
    expect(code(() => buy(ctx, { kind: 'position', target: 'GK' }, pro.position === 'GK' ? catalogue.find(player => player.position === 'FWD')!.id : pro.id))).toBe('not-offered')
    const bought = buy(ctx, request, pro.id)
    expect(bought.state.coins).toBe(ctx.state.coins - requestPrice(pro, config))
    expect(bought.state.transfers).toMatchObject({ bought: [pro.id], requests: 1 })
    expect(bought.cards!.map(card => card.playerId)).toEqual([pro.id])
    expect(bought.ledger).toEqual([{ currency: 'coins', amount: -requestPrice(pro, config), reason: 'request', ref: pro.id }])
    const after = { ...ctx, state: bought.state, cards: bought.cards!.map(card => ({ ...card, id: 'c1' })) }
    expect(code(() => buy(after, request, pro.id))).toBe('request-limit')
    // The next day it can be asked again.
    expect(code(() => buyRequest({ ...after, now: T0 + DAY }, { request, playerId: pro.id, day: day + 1, price: requestPrice(pro, config) }))).toBe('accepted')
    // A request uses one of the day's list buys too.
    const listed = transferOffer('club-r', day, catalogue, config).filter(player => player.id !== pro.id)
    const once = buyTransfer(after, listed[0]!.id)
    expect(code(() => buyTransfer({ ...after, state: once.state, cards: once.cards!.map((card, index) => ({ ...card, id: `c${index}` })) }, listed[1]!.id))).toBe('daily-limit')
  })

  it('refuses without the coins or a bench place, and says what the next merge needs', () => {
    expect(code(() => buy(context({ coins: 0 }), { kind: 'team', target: pro.team! }, pro.id))).toBe('coins')
    const bench = catalogue.filter(player => player.id !== pro.id).slice(0, benchLimit(newClubState(T0, config), config) + 5).map((player, index): OwnedCard => ({ id: `b${index}`, playerId: player.id, stars: 1, trained: 0, copies: 0 }))
    expect(code(() => buy(context({}, bench), { kind: 'team', target: pro.team! }, pro.id))).toBe('bench-full')
    expect(mergeNeed({ id: 'c', playerId: pro.id, stars: 4, trained: 0, copies: 42 }, config)).toEqual({ have: 42, need: 54 })
    expect(mergeNeed({ id: 'c', playerId: pro.id, stars: config.cards.maxStars, trained: 0, copies: 0 }, config)).toBeNull()
  })
})
