import type { ClubState, FlowContext, OwnedCard } from '../src'
import { describe, expect, it } from 'vitest'
import { buildGround, DEFAULT_CONFIG, generateCatalogue, isGameRuleError, newClubState, nextGroundLevel, retryWarmup, SEEN_CHANGED, startWarmup, trainInClub, upgradeInClub, upgradeStand } from '../src'

// A costly request sent again after its answer was lost (with a new key: a restart, another tab) meets the state it
// made. Naming what the player saw, it is refused instead of training, merging or building a second time; a
// warm-up retry already bought is handed back instead of being sold again.

const config = DEFAULT_CONFIG
const T0 = Date.UTC(2026, 10, 9, 12)
const catalogue = generateCatalogue(config)
const byId = new Map(catalogue.map(player => [player.id, player]))
const players = (id: string) => byId.get(id)
const pro = catalogue.find(player => player.rarity === 'pro')!
const card: OwnedCard = { id: 'c1', playerId: pro.id, stars: 1, trained: 0, copies: 40 }

function context(patch: (state: ClubState) => ClubState = state => state, now = T0): FlowContext {
  const base = { ...newClubState(T0, config), coins: 1_000_000 }
  const state = { ...base, idle: { ...base.idle, gems: 500 }, league: { ...base.league, tier: 4 } }
  return { state: patch(state), cards: [card], catalogue, players, config, clubId: 'club-1', now }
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

describe('a costly request sent again', () => {
  it('trains once for the training the manager saw', () => {
    const ctx = context()
    const first = trainInClub(ctx.state, ctx.cards, 'c1', players, config, 'coins', 0)
    expect(first.cards[0].trained).toBe(1)
    expect(code(() => trainInClub(first.state, first.cards, 'c1', players, config, 'coins', 0))).toBe(SEEN_CHANGED)
    expect(trainInClub(first.state, first.cards, 'c1', players, config, 'coins', 1).cards[0].trained).toBe(2)
    // An app from before, naming nothing, trains as it always did.
    expect(trainInClub(first.state, first.cards, 'c1', players, config).cards[0].trained).toBe(2)
  })

  it('merges once for the stars the manager saw, with copies left for another', () => {
    const ctx = context()
    const first = upgradeInClub(ctx.state, ctx.cards, 'c1', config, 1)
    expect(first.after.stars).toBe(2)
    expect(code(() => upgradeInClub(first.state, first.cards, 'c1', config, 1))).toBe(SEEN_CHANGED)
  })

  it('builds an instant stand level once for the level the manager saw', () => {
    const ctx = context()
    const first = upgradeStand(ctx, 'west', 1)
    expect(first.extra!.level).toBe(1)
    expect(first.state.grounds.build).toBeFalsy()
    expect(code(() => upgradeStand({ ...ctx, state: first.state }, 'west', 1))).toBe(SEEN_CHANGED)
    expect(upgradeStand({ ...ctx, state: first.state }, 'west', 2).extra!.level).toBe(2)
  })

  it('builds an instant ground level once for the level the manager saw', () => {
    const ctx = context()
    const level = nextGroundLevel(ctx.state, 'academy', config)!.level
    const first = buildGround(ctx, 'academy', level)
    expect(code(() => buildGround({ ...ctx, state: first.state }, 'academy', level))).toBe(SEEN_CHANGED)
  })

  it('hands back a warm-up retry already bought and not yet kicked', () => {
    const ctx = context()
    const tried = startWarmup(ctx)
    const bought = retryWarmup({ ...ctx, state: { ...tried.state, ticket: null } })
    const again = retryWarmup({ ...ctx, state: bought.state, now: T0 + 5_000 })
    expect(again.state.idle.gems).toBe(bought.state.idle.gems)
    expect(again.state.ticket).toBe(bought.state.ticket)
  })
})
