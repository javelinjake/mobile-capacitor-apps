import type { ClubState, FlowContext, OwnedCard } from '../src'
import { createRng } from '@ld/utils/random/rng'
import { describe, expect, it } from 'vitest'
import { arcadePack, benchCount, buyPack, dayIndex, decidePack, DEFAULT_CONFIG, generateCatalogue, isGameRuleError, isStarOrBetter, NEW_CARD_PREFIX, newClubState, openPack, PACK_CHANGED, packOffer, pickGoals, usedToday } from '../src'

/** Pack mechanics are tested with a quick shelf and three coin packs a day. */
const config = { ...DEFAULT_CONFIG, shelf: { ...DEFAULT_CONFIG.shelf, intervalMinutes: 45, capacity: 10, capacityWithPass: 16, extraPacksPerDay: 3 }, cabinets: { ...DEFAULT_CONFIG.cabinets, arcadePackTokens: 300 } }
const DAY = 24 * 60 * 60 * 1000
const T0 = Date.UTC(2026, 10, 9, 12)
const catalogue = generateCatalogue(config)
const byId = new Map(catalogue.map(player => [player.id, player]))

function context(overrides: Partial<ClubState> = {}, cards: OwnedCard[] = [], now = T0): FlowContext {
  const base = newClubState(T0, config)
  const state: ClubState = { ...base, ...overrides, idle: { ...base.idle, shelfPacks: 5, ...overrides.idle } }
  return { state, cards, catalogue, players: id => byId.get(id), config, clubId: 'club-1', now }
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
/** The players the phone shows for the next pack of this kind, as the buy sends them. */
function shown(ctx: FlowContext, kind: 'buy' | 'pro' | 'arcade', position?: 'GK' | 'DEF' | 'MID' | 'FWD') {
  return packOffer(ctx.clubId, ctx.state, kind, dayIndex(ctx.now, ctx.config), ctx.catalogue, ctx.config, position).map(player => player.id)
}
const buy = (ctx: FlowContext) => buyPack(ctx, shown(ctx, 'buy'))
const position = (ctx: FlowContext, chosen: 'GK' | 'DEF' | 'MID' | 'FWD') => arcadePack(ctx, chosen, shown(ctx, 'arcade', chosen))
/** Applies a flow result to a context, as the api does. */
const apply = (ctx: FlowContext, result: { state: ClubState, cards?: OwnedCard[] }): FlowContext => ({ ...ctx, state: result.state, cards: result.cards ?? ctx.cards })

describe('openPack', () => {
  it('takes a pack off the shelf and holds three players to sign or sell', () => {
    const ctx = context()
    const { state } = openPack(ctx, 'shelf')
    expect(state.idle.shelfPacks).toBe(4)
    expect(state.packsOpened).toBe(1)
    expect(state.pendingPack).toMatchObject({ no: 1, source: 'shelf' })
    expect(state.pendingPack!.playerIds).toHaveLength(config.shelf.playersPerPack)
    expect(state.pendingPack!.playerIds.every(id => byId.has(id))).toBe(true)
  })

  it('rolls the same players for the same club and pack number, and others for the next pack', () => {
    const first = openPack(context(), 'shelf').state.pendingPack!.playerIds
    expect(openPack(context(), 'shelf').state.pendingPack!.playerIds).toEqual(first)
    const second = openPack(context({ packsOpened: 1 }), 'shelf').state.pendingPack!.playerIds
    expect(second).not.toEqual(first)
    expect(openPack({ ...context(), clubId: 'club-2' }, 'shelf').state.pendingPack!.playerIds).not.toEqual(first)
  })

  it('refuses while a pack is waiting, and when the shelf is empty', () => {
    const open = openPack(context(), 'shelf')
    expect(code(() => openPack(apply(context(), open), 'shelf'))).toBe('pending-pack')
    expect(code(() => openPack(context({ idle: { ...newClubState(T0, config).idle, shelfPacks: 0 } }), 'shelf'))).toBe('no-packs')
  })

  it('restarts the shelf clock when it takes a pack from a full shelf, and only then', () => {
    const full = context({ idle: { ...newClubState(T0, config).idle, shelfPacks: config.shelf.capacity, shelfClockAt: T0 - DAY } }, [], T0 + 5)
    expect(openPack(full, 'shelf').state.idle.shelfClockAt).toBe(T0 + 5)
    const notFull = context({ idle: { ...newClubState(T0, config).idle, shelfPacks: 3, shelfClockAt: T0 - 1000 } }, [], T0 + 5)
    expect(openPack(notFull, 'shelf').state.idle.shelfClockAt).toBe(T0 - 1000)
  })

  it('counts towards the open-packs goal and Pass XP', () => {
    const goals = pickGoals('club-1', 0, config).map(goal => ({ ...goal, kind: 'openPacks' as const, target: 3 })).slice(0, 1)
    const ctx = context({ daily: { day: 0, goals, freePackClaimed: false }, pass: { season: 0, xp: 0, claimedFree: [], claimedPremium: [] } })
    const { state } = openPack(ctx, 'shelf')
    expect(state.daily.goals[0].progress).toBe(1)
    expect(state.pass.xp).toBe(config.pass.xp.pack)
  })

  it('opens a Star pack with at least one Star or better, and uses it up', () => {
    for (let club = 0; club < 60; club++) {
      const ctx = { ...context({ starPacks: 1 }), clubId: `club-${club}` }
      const { state } = openPack(ctx, 'star')
      expect(state.starPacks).toBe(0)
      expect(state.idle.shelfPacks).toBe(5)
      expect(state.pendingPack!.playerIds.some(id => isStarOrBetter(byId.get(id)!.rarity))).toBe(true)
    }
    expect(code(() => openPack(context(), 'star'))).toBe('no-packs')
  })

  it('never goes 40 players without a Star, however the packs are opened', () => {
    let ctx = context({ idle: { ...newClubState(T0, config).idle, shelfPacks: 0 } })
    let sinceStar = 0
    for (let pack = 0; pack < 400; pack++) {
      ctx = { ...ctx, state: { ...ctx.state, idle: { ...ctx.state.idle, shelfPacks: 1 } } }
      const opened = openPack(ctx, 'shelf')
      for (const id of opened.state.pendingPack!.playerIds) {
        sinceStar = isStarOrBetter(byId.get(id)!.rarity) ? 0 : sinceStar + 1
        expect(sinceStar).toBeLessThan(config.packs.pityPlayers)
      }
      ctx = apply(ctx, { state: { ...opened.state, pendingPack: null } })
    }
  })
})

describe('buyPack', () => {
  it('costs coins, opens at once and is limited to 3 a day, starting again the next day', () => {
    let ctx = context({ coins: 20_000 })
    for (let bought = 0; bought < config.shelf.extraPacksPerDay; bought++) {
      const result = buy(ctx)
      expect(result.ledger).toEqual([{ currency: 'coins', amount: -config.shelf.extraPackCoins, reason: 'buy-pack' }])
      expect(result.state.pendingPack).toMatchObject({ source: 'buy' })
      expect(result.state.idle.shelfPacks).toBe(5)
      ctx = apply(ctx, { state: { ...result.state, pendingPack: null } })
    }
    expect(ctx.state.coins).toBe(20_000 - 3 * config.shelf.extraPackCoins)
    expect(code(() => buy(ctx))).toBe('daily-limit')
    const tomorrow = { ...ctx, now: T0 + DAY }
    expect(buy(tomorrow).state.extraPacks.count).toBe(1)
    expect(usedToday(ctx.state.extraPacks, Math.floor(T0 / DAY))).toBe(3)
  })

  it('refuses without the coins, and while a pack is waiting', () => {
    expect(code(() => buy(context({ coins: 1999 })))).toBe('coins')
    expect(code(() => buy(context({ coins: 5000, pendingPack: { no: 1, source: 'shelf', playerIds: ['p001', 'p002', 'p003'], guaranteed: [false, false, false] } })))).toBe('pending-pack')
  })
})

describe('arcadePack', () => {
  it('costs 300 tokens and makes the chosen position more likely', () => {
    const share = (wanted: 'GK' | 'FWD' | undefined) => {
      let hits = 0
      let total = 0
      for (let seed = 0; seed < 400; seed++) {
        const ctx = { ...context({ tokens: 1000, packsOpened: seed }), clubId: `boost-${seed}` }
        const ids = (wanted ? position(ctx, wanted) : openPack(ctx, 'shelf')).state.pendingPack!.playerIds
        total += ids.length
        hits += ids.filter(id => byId.get(id)!.position === 'GK').length
      }
      return hits / total
    }
    expect(share('GK')).toBeGreaterThan(share(undefined) * 1.4)
    const bought = position(context({ tokens: 1000 }), 'FWD')
    expect(bought.state.tokens).toBe(700)
    expect(bought.ledger).toEqual([{ currency: 'tokens', amount: -300, reason: 'arcade-pack', ref: 'FWD' }])
    expect(bought.state.pendingPack!.source).toBe('arcade')
  })

  it('refuses without the tokens or with a made-up position', () => {
    expect(code(() => position(context({ tokens: 299 }), 'GK'))).toBe('tokens')
    expect(code(() => position(context({ tokens: 999 }), 'WING' as never))).toBe('position')
  })
})

/** Choices made for the pack waiting in `ctx`, as the app sends them: with that pack's number and players. */
function decideSeen(ctx: FlowContext, decisions: readonly string[]) {
  const pending = ctx.state.pendingPack
  return decidePack(ctx, { packNo: pending?.no ?? 0, playerIds: pending?.playerIds ?? [], decisions })
}

describe('decidePack', () => {
  const opened = () => apply(context(), openPack(context(), 'shelf'))

  it('signs players as one-star cards on the bench and sells the rest for coins', () => {
    const ctx = opened()
    const ids = ctx.state.pendingPack!.playerIds
    const result = decideSeen(ctx, ['sign', 'sell', 'sign'])
    expect(result.state.pendingPack).toBeNull()
    expect(result.cards!.map(card => card.id)).toEqual([`${NEW_CARD_PREFIX}0`, `${NEW_CARD_PREFIX}2`])
    expect(result.cards!.map(card => card.playerId)).toEqual([ids[0], ids[2]])
    expect(result.cards!.every(card => card.stars === 1 && card.trained === 0)).toBe(true)
    const sold = config.cards.sellValue[byId.get(ids[1])!.rarity]
    expect(result.state.coins).toBe(sold)
    expect(result.ledger).toEqual([{ currency: 'coins', amount: sold, reason: 'sell', ref: ids[1] }])
    expect(result.extra).toEqual({ signed: 2, copies: 0, sold: 1, coins: sold })
    expect(result.source).toBe('pack')
  })

  it('records every player pulled in the album, even the ones sold', () => {
    const ctx = opened()
    const { state } = decideSeen(ctx, ['sell', 'sell', 'sell'])
    expect(new Set(state.album.collected)).toEqual(new Set(ctx.state.pendingPack!.playerIds))
  })

  it('counts signings towards the sign-players goal', () => {
    const goals = [{ id: 'sign', kind: 'signPlayers' as const, target: 3, progress: 0, claimed: false }]
    const ctx = apply(context({ daily: { day: 0, goals, freePackClaimed: false } }), openPack(context({ daily: { day: 0, goals, freePackClaimed: false } }), 'shelf'))
    expect(decideSeen(ctx, ['sign', 'sign', 'sell']).state.daily.goals[0].progress).toBe(2)
  })

  it('refuses a full bench, and says how many to sell', () => {
    const base = opened()
    const crowd: OwnedCard[] = Array.from({ length: config.cards.benchSize - 1 }, (_, index) => ({ id: `c${index}`, playerId: `x${index}`, stars: 1, trained: 0, copies: 0 }))
    const ctx = { ...base, cards: crowd }
    expect(benchCount(crowd, ctx.state.lineup)).toBe(config.cards.benchSize - 1)
    // The first and last players in this pack are different footballers, so each needs a place.
    expect(code(() => decideSeen(ctx, ['sign', 'sell', 'sign']))).toBe('bench-full')
    expect(code(() => decideSeen(ctx, ['sign', 'sell', 'sell']))).toBe('accepted')
  })

  it('ignores cards in the lineup when counting the bench', () => {
    const base = opened()
    const crowd: OwnedCard[] = Array.from({ length: config.cards.benchSize + 1 }, (_, index) => ({ id: `c${index}`, playerId: `x${index}`, stars: 1, trained: 0, copies: 0 }))
    const lineup = [crowd[0].id, crowd[1].id, null, null, null]
    const ctx = { ...base, cards: crowd, state: { ...base.state, lineup } }
    // 21 cards, 2 of them playing: 19 on the bench, room for exactly one more.
    expect(code(() => decideSeen(ctx, ['sign', 'sell', 'sell']))).toBe('accepted')
    expect(code(() => decideSeen(ctx, ['sign', 'sell', 'sign']))).toBe('bench-full')
  })

  it('stacks a footballer the club already has as a copy, which needs no bench place', () => {
    const base = opened()
    const [first] = base.state.pendingPack!.playerIds
    const full: OwnedCard[] = Array.from({ length: config.cards.benchSize }, (_, index) => ({ id: `c${index}`, playerId: index === 0 ? first : `x${index}`, stars: 1, trained: 0, copies: 0 }))
    const ctx = { ...base, cards: full }
    // The bench is full, so only the copy can be signed.
    expect(code(() => decideSeen(ctx, ['sign', 'sell', 'sign']))).toBe('bench-full')
    const decided = decideSeen(ctx, ['sign', 'sell', 'sell'])
    expect(decided.cards).toHaveLength(full.length)
    expect(decided.cards!.find(card => card.playerId === first)).toMatchObject({ id: 'c0', copies: 1 })
    expect(decided.extra).toMatchObject({ signed: 1, copies: 1, sold: 2 })
  })

  it('signs a new footballer who comes twice in one pack as one card and one copy', () => {
    const base = opened()
    const twice = { ...base.state.pendingPack!, playerIds: [base.state.pendingPack!.playerIds[0], base.state.pendingPack!.playerIds[0], base.state.pendingPack!.playerIds[2]] }
    const ctx = { ...base, state: { ...base.state, pendingPack: twice } }
    const decided = decideSeen(ctx, ['sign', 'sign', 'sell'])
    const mine = decided.cards!.filter(card => card.playerId === twice.playerIds[0])
    expect(mine).toHaveLength(1)
    expect(mine[0]).toMatchObject({ stars: 1, copies: 1 })
    expect(decided.extra).toMatchObject({ signed: 2, copies: 1 })
  })

  describe('bound to the pack the manager saw', () => {
    /** Pack A decided on another device, then pack B opened there: what this device still holds is A. */
    function replaced() {
      const first = opened()
      const sawA = first.state.pendingPack!
      const decided = apply(first, decidePack(first, { packNo: sawA.no, playerIds: sawA.playerIds, decisions: ['sell', 'sell', 'sell'] }))
      const withB = apply(decided, openPack(decided, 'shelf'))
      return { sawA, withB }
    }

    it('refuses choices made for an earlier pack, even one of the same size, and changes nothing', () => {
      const { sawA, withB } = replaced()
      expect(withB.state.pendingPack!.playerIds).toHaveLength(sawA.playerIds.length)
      expect(code(() => decidePack(withB, { packNo: sawA.no, playerIds: sawA.playerIds, decisions: ['sign', 'sign', 'sign'] }))).toBe(PACK_CHANGED)
    })

    it('refuses the right number with the wrong players, the same players in another order, or no identity', () => {
      const ctx = opened()
      const pending = ctx.state.pendingPack!
      const decisions = ['sign', 'sell', 'sell']
      const reversed = [...pending.playerIds].reverse()
      expect(code(() => decidePack(ctx, { packNo: pending.no, playerIds: ['x', 'y', 'z'], decisions }))).toBe(PACK_CHANGED)
      if (reversed.join() !== pending.playerIds.join())
        expect(code(() => decidePack(ctx, { packNo: pending.no, playerIds: reversed, decisions }))).toBe(PACK_CHANGED)
      expect(code(() => decidePack(ctx, { packNo: pending.no + 1, playerIds: pending.playerIds, decisions }))).toBe(PACK_CHANGED)
      expect(code(() => decidePack(ctx, { packNo: pending.no, playerIds: [], decisions }))).toBe(PACK_CHANGED)
    })

    it('tells apart two packs holding the same players by their number', () => {
      const { withB } = replaced()
      const b = withB.state.pendingPack!
      // The same three footballers as B, but the number of the pack before it.
      expect(code(() => decidePack(withB, { packNo: b.no - 1, playerIds: b.playerIds, decisions: ['sell', 'sell', 'sell'] }))).toBe(PACK_CHANGED)
      expect(code(() => decidePack(withB, { packNo: b.no, playerIds: b.playerIds, decisions: ['sell', 'sell', 'sell'] }))).toBe('accepted')
    })
  })

  it('refuses with nothing pending, the wrong number of choices, or a choice that is neither', () => {
    expect(code(() => decideSeen(context(), ['sign', 'sign', 'sign']))).toBe('no-pending')
    expect(code(() => decideSeen(opened(), ['sign', 'sign']))).toBe('decisions')
    expect(code(() => decideSeen(opened(), ['sign', 'keep', 'sell']))).toBe('decisions')
  })
})

describe('a long run of random actions', () => {
  it('never goes negative, never overfills the bench and always settles a pack before the next', () => {
    for (let run = 0; run < 25; run++) {
      const rng = createRng(`fuzz-${run}`)
      let ctx = context({ coins: 30_000, tokens: 1500 })
      for (let step = 0; step < 120; step++) {
        const now = T0 + step * 3_000_000
        ctx = { ...ctx, now }
        const action = rng.pick(['open', 'open', 'buy', 'arcade', 'star', 'decide', 'decide', 'shelf'] as const)
        try {
          if (action === 'shelf')
            ctx = { ...ctx, state: { ...ctx.state, idle: { ...ctx.state.idle, shelfPacks: ctx.state.idle.shelfPacks + 2 } } }
          else if (action === 'decide')
            ctx = apply(ctx, decideSeen(ctx, Array.from({ length: 3 }, () => rng.pick(['sign', 'sell'] as const))))
          else if (action === 'open')
            ctx = apply(ctx, openPack(ctx, 'shelf'))
          else if (action === 'star')
            ctx = apply(ctx, openPack({ ...ctx, state: { ...ctx.state, starPacks: 1 } }, 'star'))
          else if (action === 'buy')
            ctx = apply(ctx, buy(ctx))
          else
            ctx = apply(ctx, position(ctx, rng.pick(['GK', 'DEF', 'MID', 'FWD'] as const)))
          // New cards get real ids, as the database does.
          ctx = { ...ctx, cards: ctx.cards.map((card, index) => (card.id.startsWith(NEW_CARD_PREFIX) ? { ...card, id: `r${run}-${step}-${index}` } : card)) }
        }
        catch (error) {
          if (!isGameRuleError(error))
            throw error
        }
        expect(ctx.state.coins).toBeGreaterThanOrEqual(0)
        expect(ctx.state.tokens).toBeGreaterThanOrEqual(0)
        expect(ctx.state.idle.shelfPacks).toBeGreaterThanOrEqual(0)
        expect(benchCount(ctx.cards, ctx.state.lineup)).toBeLessThanOrEqual(config.cards.benchSize)
      }
    }
  })
})

describe('the server secret', () => {
  const packOf = (ctx: FlowContext) => openPack(ctx, 'shelf').state.pendingPack!.playerIds.join(',')

  it('leaves a roll as it was when there is none, so the offline game and old tests do not change', () => {
    expect(packOf(context())).toBe(packOf({ ...context(), secret: undefined }))
  })

  it('changes the pack a club would get, so it cannot be worked out from the club id and the pack count', () => {
    const secrets = ['a', 'b', 'c', 'd', 'e', 'f'].map(secret => packOf({ ...context(), secret }))
    // The same secret always rolls the same pack; different ones do not all roll the public one.
    expect(packOf({ ...context(), secret: 'a' })).toBe(secrets[0])
    expect(new Set([packOf(context()), ...secrets]).size).toBeGreaterThan(3)
  })
})

describe('position packs a day', () => {
  it('have no limit unless the config sets one', () => {
    const rich = context({ tokens: 10_000 })
    expect(code(() => position(rich, 'GK'))).toBe('accepted')
    const limited = { ...rich, config: { ...rich.config, cabinets: { ...rich.config.cabinets, positionPacksPerDay: 1 } } }
    const first = position(limited, 'GK')
    const after = { ...limited, state: { ...first.state, pendingPack: null } }
    expect(code(() => position(after, 'GK'))).toBe('daily-limit')
  })
})

describe('bought packs are shown before buying', () => {
  it('sells exactly the players on offer, in order, and leaves the Star guarantee alone', () => {
    const ctx = context({ coins: 20_000, tokens: 1000, pity: 7 })
    for (const [kind, run] of [['buy', buy], ['arcade', (at: FlowContext) => position(at, 'MID')]] as const) {
      const offer = kind === 'arcade' ? shown(ctx, 'arcade', 'MID') : shown(ctx, kind)
      const bought = run(ctx).state
      expect(bought.pendingPack).toMatchObject({ source: kind, playerIds: offer, guaranteed: [false, false, false] })
      expect(bought.pity).toBe(7)
      expect(bought.packsOpened).toBe(ctx.state.packsOpened + 1)
    }
  })

  it('is the same all day and on every device, then moves on after a buy and on a new day', () => {
    const ctx = context({ coins: 20_000 })
    expect(shown({ ...ctx, now: T0 + 60_000 }, 'buy')).toEqual(shown(ctx, 'buy'))
    expect(shown({ ...ctx, secret: 'server' }, 'buy')).toEqual(shown(ctx, 'buy'))
    const after = apply(ctx, buy(ctx))
    expect(shown(after, 'buy')).not.toEqual(shown(ctx, 'buy'))
    expect(shown({ ...ctx, now: T0 + DAY }, 'buy')).not.toEqual(shown(ctx, 'buy'))
    expect(shown(ctx, 'arcade', 'GK')).not.toEqual(shown(ctx, 'arcade', 'FWD'))
  })

  it('refuses players the phone showed from an old offer, and changes nothing', () => {
    const ctx = context({ coins: 20_000 })
    const old = shown(ctx, 'buy')
    const after = apply(ctx, { state: { ...buy(ctx).state, pendingPack: null } })
    expect(code(() => buyPack(after, old))).toBe('offer-changed')
    expect(code(() => buyPack(ctx, ['nobody', ...old.slice(1)]))).toBe('offer-changed')
    expect(code(() => buyPack(ctx, []))).toBe('offer-changed')
    expect(code(() => arcadePack(context({ tokens: 1000 }), 'GK', shown(context(), 'arcade', 'FWD')))).toBe('offer-changed')
  })
})

describe('an offer and the catalogue order', () => {
  it('draws the same players however the catalogue is ordered, as the api reads it from the database', () => {
    const state = newClubState(T0, config)
    const day = dayIndex(T0, config)
    expect(packOffer('club-1', state, 'buy', day, [...catalogue].reverse(), config)).toEqual(packOffer('club-1', state, 'buy', day, catalogue, config))
  })
})
