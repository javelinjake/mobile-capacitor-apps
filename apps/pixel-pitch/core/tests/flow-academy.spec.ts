import type { ClubState, FlowContext, OwnedCard } from '../src'
import { describe, expect, it } from 'vitest'
import { academyOffer, academyReady, buildGround, DEFAULT_CONFIG, generateCatalogue, isGameRuleError, newClubState, parseConfig, pickAcademy, RARITIES } from '../src'

const config = DEFAULT_CONFIG
const HOUR = 60 * 60_000
const T0 = Date.UTC(2026, 10, 9, 12)
const catalogue = generateCatalogue(config)
const byId = new Map(catalogue.map(player => [player.id, player]))
const players = (id: string) => byId.get(id)
const academy = config.grounds.buildings.find(building => building.id === 'academy')!
const cards: OwnedCard[] = catalogue.filter(player => player.rarity === 'pro').slice(0, 5).map((player, index) => ({ id: String(index + 1), playerId: player.id, stars: 1, trained: 0, copies: 0 }))

function context(level: number, patch: (state: ClubState) => ClubState = state => state, now = T0): FlowContext {
  const base = { ...newClubState(T0, config), coins: 1_000_000, lineup: [null, null, null, null, null] }
  const state = { ...base, league: { ...base.league, tier: 4 }, grounds: { ...base.grounds, levels: level > 0 ? { academy: level } : {} } }
  return { state: patch(state), cards, catalogue, players, config, clubId: 'club-a', now }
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

describe('the Youth Academy', () => {
  it('opens in the Floodlit League, and its first intake is ready as soon as it is built', () => {
    const early = context(0, state => ({ ...state, league: { ...state.league, tier: 3 } }))
    expect(code(() => buildGround(early, 'academy'))).toBe('locked')
    const built = buildGround(context(0), 'academy')
    expect(academyReady(built.state, config, T0)).toBe(true)
  })

  it('offers three different players of the level\'s rarities, the same three every time it is asked', () => {
    for (let level = 1; level <= 3; level++) {
      const ctx = context(level)
      const offer = academyOffer(ctx.state, cards, 'club-a', catalogue, config)
      expect(offer).toHaveLength(3)
      expect(new Set(offer.map(player => player.id)).size).toBe(3)
      expect(offer.every(player => academy.levels[level - 1].youth.includes(player.rarity))).toBe(true)
      expect(academyOffer(ctx.state, cards, 'club-a', [...catalogue].reverse(), config).map(player => player.id)).toEqual(offer.map(player => player.id))
    }
  })

  it('takes one free, the next intake comes later, and it is a new three', () => {
    const ctx = context(1)
    const offer = academyOffer(ctx.state, cards, 'club-a', catalogue, config)
    const picked = pickAcademy(ctx, offer[0].id)
    expect(picked.state.coins).toBe(ctx.state.coins)
    expect(picked.cards!.some(card => card.playerId === offer[0].id)).toBe(true)
    const nextAt = T0 + academy.levels[0].intakeHours * HOUR
    expect(picked.extra!.nextAt).toBe(nextAt)
    expect(picked.state.grounds.academy).toEqual({ picks: 1, nextAt })
    const later = { ...ctx, state: picked.state, cards: picked.cards! }
    expect(code(() => pickAcademy({ ...later, now: nextAt - 1 }, offer[1].id))).toBe('academy-not-ready')
    expect(academyOffer(picked.state, picked.cards!, 'club-a', catalogue, config).map(player => player.id)).not.toEqual(offer.map(player => player.id))
  })

  it('refuses a player not in the intake, and before it is built', () => {
    expect(code(() => pickAcademy(context(1), 'nobody'))).toBe('not-offered')
    expect(code(() => pickAcademy(context(0), catalogue[0].id))).toBe('no-academy')
  })

  it('sometimes offers a copy of a player the club has at its top levels, never above the copy rarity', () => {
    let copies = 0
    for (let picks = 0; picks < 60; picks++) {
      const ctx = context(5, state => ({ ...state, grounds: { ...state.grounds, academy: { picks, nextAt: 0 } } }))
      const offer = academyOffer(ctx.state, cards, 'club-a', catalogue, config)
      expect(offer).toHaveLength(3)
      const owned = offer.filter(player => cards.some(card => card.playerId === player.id))
      for (const player of owned)
        expect(RARITIES.indexOf(player.rarity)).toBeLessThanOrEqual(RARITIES.indexOf(academy.levels[4].copyMaxRarity))
      copies += owned.length > 0 ? 1 : 0
    }
    // About half the intakes at level 5.
    expect(copies).toBeGreaterThan(15)
    expect(copies).toBeLessThan(45)
  })

  it('needs a youth rarity on every level', () => {
    const levels = academy.levels.map(level => ({ ...level, youth: [] }))
    expect(() => parseConfig({ ...config, grounds: { buildings: [{ ...academy, levels }] } })).toThrow(/youth rarity/)
  })
})
