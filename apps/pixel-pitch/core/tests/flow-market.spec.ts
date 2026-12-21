import type { ClubState, FlowContext, OwnedCard } from '../src'
import { describe, expect, it } from 'vitest'
import { buyProPack, buyTransfer, dayIndex, DEFAULT_CONFIG, FOOTBALLERS, isGameRuleError, newClubState, packOffer, RARITIES, transferOffer, transferPrice, withTeams } from '../src'

const config = DEFAULT_CONFIG
const catalogue = withTeams(FOOTBALLERS, config)
const byId = new Map(catalogue.map(player => [player.id, player]))
const DAY = 24 * 60 * 60 * 1000
const T0 = Date.UTC(2026, 10, 9, 12)

function context(overrides: Partial<ClubState> = {}, cards: OwnedCard[] = [], now = T0): FlowContext {
  return { state: { ...newClubState(T0, config), coins: 1_000_000, ...overrides }, cards, catalogue, players: id => byId.get(id), config, clubId: 'club-m', now }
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
const apply = (ctx: FlowContext, result: { state: ClubState, cards?: OwnedCard[] }): FlowContext => ({ ...ctx, state: result.state, cards: (result.cards ?? ctx.cards).map((card, index) => ({ ...card, id: card.id.startsWith('new:') ? `c${index}` : card.id })) })

describe('the transfer list', () => {
  it('offers each club two Stars (one may be a Legend) and two Pros a day, the same all day', () => {
    const offer = transferOffer('club-m', 100, catalogue, config)
    expect(offer).toHaveLength(4)
    expect(offer.filter(player => player.rarity === 'pro')).toHaveLength(2)
    expect(offer.filter(player => player.rarity === 'star' || player.rarity === 'legend')).toHaveLength(2)
    expect(transferOffer('club-m', 100, catalogue, config)).toEqual(offer)
    expect(transferOffer('club-m', 101, catalogue, config)).not.toEqual(offer)
    expect(transferOffer('club-n', 100, catalogue, config)).not.toEqual(offer)
  })

  it('has a Legend on about one day in ten, and never a retired player', () => {
    const days = Array.from({ length: 1000 }, (_, day) => transferOffer('club-m', day, catalogue, config))
    const legends = days.filter(offer => offer.some(player => player.rarity === 'legend')).length
    expect(legends).toBeGreaterThan(60)
    expect(legends).toBeLessThan(140)
    expect(days.flat().some(player => config.cards.retired.includes(player.id))).toBe(false)
  })

  it('prices a player at ten times what they sell for, so buying to sell never pays', () => {
    for (const rarity of RARITIES)
      expect(transferPrice({ rarity }, config)).toBe(config.cards.sellValue[rarity] * 10)
  })

  it('signs a new player on the bench, or stacks a copy on a card the club has', () => {
    const ctx = context()
    // Stars (or a Legend) first, then the Pros.
    const [star, , pro] = transferOffer(ctx.clubId, Math.floor(T0 / DAY), catalogue, config)
    const bought = buyTransfer(ctx, pro.id)
    expect(bought.state.coins).toBe(1_000_000 - transferPrice(pro, config))
    expect(bought.cards!.filter(card => card.playerId === pro.id)).toHaveLength(1)
    expect(bought.ledger).toEqual([{ currency: 'coins', amount: -transferPrice(pro, config), reason: 'transfer', ref: pro.id }])
    const owned: OwnedCard = { id: 'mine', playerId: star.id, stars: 1, trained: 0, copies: 0 }
    const copy = buyTransfer(context({}, [owned]), star.id)
    expect(copy.cards).toEqual([{ ...owned, copies: 1 }])
  })

  it('sells each player once, two a day, and two Stars or Legends a week', () => {
    let ctx = context()
    const offer = transferOffer(ctx.clubId, Math.floor(T0 / DAY), catalogue, config)
    const tops = offer.filter(player => player.rarity !== 'pro')
    const pros = offer.filter(player => player.rarity === 'pro')
    expect(code(() => buyTransfer(ctx, 'p001'))).toBe('not-offered')
    ctx = apply(ctx, buyTransfer(ctx, tops[0].id))
    expect(code(() => buyTransfer(ctx, tops[0].id))).toBe('bought')
    ctx = apply(ctx, buyTransfer(ctx, tops[1].id))
    expect(code(() => buyTransfer(ctx, pros[0].id))).toBe('daily-limit')
    // Next day: two more buys, but no more Stars this week.
    const tomorrow = { ...ctx, now: T0 + DAY }
    const next = transferOffer(ctx.clubId, Math.floor((T0 + DAY) / DAY), catalogue, config)
    const weekNow = Math.floor(Math.floor(T0 / DAY) / 7) === Math.floor(Math.floor((T0 + DAY) / DAY) / 7)
    if (weekNow)
      expect(code(() => buyTransfer(tomorrow, next.find(player => player.rarity !== 'pro')!.id))).toBe('weekly-limit')
    expect(code(() => buyTransfer(tomorrow, next.find(player => player.rarity === 'pro')!.id))).toBe('accepted')
  })

  it('refuses without the coins or a bench place', () => {
    const pro = transferOffer('club-m', Math.floor(T0 / DAY), catalogue, config).find(player => player.rarity === 'pro')!
    expect(code(() => buyTransfer(context({ coins: 10 }), pro.id))).toBe('coins')
    const full = Array.from({ length: config.cards.benchSize }, (_, index): OwnedCard => ({ id: `b${index}`, playerId: `x${index}`, stars: 1, trained: 0, copies: 0 }))
    expect(code(() => buyTransfer(context({}, full), pro.id))).toBe('bench-full')
  })
})

/** Buys the Pro pack the phone would show. */
const pro = (ctx: FlowContext) => buyProPack(ctx, packOffer(ctx.clubId, ctx.state, 'pro', dayIndex(ctx.now, ctx.config), ctx.catalogue, ctx.config).map(player => player.id))

describe('the Pro pack', () => {
  it('always holds a Pro or better, and costs its coins', () => {
    for (let packs = 0; packs < 200; packs++) {
      const ctx = { ...context(), clubId: `club-${packs}` }
      const opened = pro(ctx)
      const players = opened.state.pendingPack!.playerIds.map(id => byId.get(id)!)
      expect(players.some(player => RARITIES.indexOf(player.rarity) >= RARITIES.indexOf('pro')), `pack ${packs}`).toBe(true)
      expect(opened.state.coins).toBe(ctx.state.coins - config.market.proPack.coins)
      expect(opened.state.pendingPack!.source).toBe('pro')
    }
  })

  it('is one a day', () => {
    const ctx = context()
    const after = { ...ctx, state: { ...pro(ctx).state, pendingPack: null } }
    expect(code(() => pro(after))).toBe('daily-limit')
    expect(code(() => pro({ ...after, now: T0 + DAY }))).toBe('accepted')
  })
})
