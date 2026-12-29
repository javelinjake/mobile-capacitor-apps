import type { GameResponse } from '@ld/pixel-pitch-core'
import { DEFAULT_CONFIG, FOOTBALLERS, nextStandLevel, PACK_CHANGED, trainingCost } from '@ld/pixel-pitch-core'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { gameApi } from '@/features/game/api/game.mock'
import { patchState } from '@/features/game/api/mock-store'
import { refusalCode } from '@/features/game/lib/refused'
import { useAuthStore } from '@/stores/auth.store'

// The mock game api against the parity scenario: the same steps, at the same server times, with the same expected
// results as `api/tests/integration/parity.spec.ts` runs against the live api. Change both together. What the two
// are allowed to differ on (seeds, verified purchases and ads) is in docs/products/pixel-pitch/reference/MOCK-LIVE-PARITY.md.

const config = DEFAULT_CONFIG
const HOUR = 60 * 60 * 1000
/** The next league match ten hours after founding at T0: the same on the live api (`parity.spec.ts`). */
const PARITY_NEXT_LEAGUE_MATCH = 8
const T0 = Date.UTC(2026, 10, 11, 12)
const newClub = { name: 'Harbour Town', crest: 3, kitPrimary: '#e2483d', kitSecondary: '#f4f4f4' }
const player = (id: string) => FOOTBALLERS.find(entry => entry.id === id)!

/** How many of each player the club holds: cards and the copies on them. */
const heldOf = (game: GameResponse, ids: string[]) => ids.map(id => game.cards.filter(card => card.playerId === id).reduce((sum, card) => sum + 1 + card.copies, 0))

async function refusal(run: () => Promise<unknown>) {
  try {
    await run()
    return 'accepted'
  }
  catch (error) {
    return refusalCode(error) ?? 'other'
  }
}

describe('the parity scenario, on the mock', () => {
  beforeEach(() => {
    sessionStorage.clear()
    vi.useFakeTimers({ toFake: ['Date'], now: T0 })
    useAuthStore.setState({ userId: `parity-${Math.random()}` })
  })
  afterEach(() => vi.useRealTimers())

  it('founds, trains, builds, pins and catches up as the live api does', async () => {
    const start = await gameApi.createClub(newClub)
    // What a new club holds depends on its debut, played on the club's own seed: the scenario starts from 100,000.
    patchState(state => ({ ...state, coins: 100_000 }))
    const card = start.cards.find(entry => entry.id === start.club.state.lineup.find(Boolean))!

    // Training: the price from the rules, once for the training seen.
    const price = trainingCost(card, player(card.playerId), config)
    if ('blocked' in price)
      throw new Error('The first card cannot be trained')
    const trained: GameResponse = await gameApi.train(card.id, 'coins', card.trained)
    expect(100_000 - trained.club.state.coins).toBe(price.cost)
    expect(trained.cards.find(entry => entry.id === card.id)!.trained).toBe(card.trained + 1)
    expect(await refusal(() => gameApi.train(card.id, 'coins', card.trained))).toBe('seen-changed')

    // A stand's first level, with coins enough: built at once, for its price, once for the level seen.
    patchState(state => ({ ...state, coins: 100_000 }))
    const west = config.stadium.stands.findIndex(stand => stand.id === 'west')
    const level = nextStandLevel(trained.club.state, west, config)!
    const built = await gameApi.upgradeStadium('west', level.level)
    expect(built.club.state.idle.stands[west]).toBe(level.level)
    expect(100_000 - built.club.state.coins).toBe(level.cost)
    expect(await refusal(() => gameApi.upgradeStadium('west', level.level))).toBe('seen-changed')

    // Energy is full at the start: a refill is refused.
    expect(await refusal(() => gameApi.refillEnergy())).toBe('energy-full')

    // Favourites: the debut pinned and unpinned, the count and limit from the server, a match not kept refused.
    expect(await gameApi.setFavourite('debut', true)).toEqual({ id: 'debut', favourite: true, favourites: 1, limit: config.matchday.history.favourites })
    expect(await gameApi.setFavourite('debut', false)).toEqual({ id: 'debut', favourite: false, favourites: 0, limit: config.matchday.history.favourites })
    expect(await refusal(() => gameApi.setFavourite('league:999', true))).toBe('report-gone')

    // A shelf pack: three players held until decided, a second open refused, a pack named wrongly refused unchanged,
    // then all three signed (a copy of a player already held counted on that card).
    const opened = await gameApi.openPack('shelf')
    const pack = opened.club.state.pendingPack!
    expect(pack).toMatchObject({ source: 'shelf' })
    expect(pack.playerIds).toHaveLength(3)
    expect(opened.club.state.idle.shelfPacks).toBe(built.club.state.idle.shelfPacks - 1)
    expect(await refusal(() => gameApi.openPack('shelf'))).toBe('pending-pack')
    expect(await refusal(() => gameApi.decidePack({ packNo: pack.no + 1, playerIds: pack.playerIds, decisions: ['sign', 'sign', 'sign'] }))).toBe(PACK_CHANGED)
    const signed = await gameApi.decidePack({ packNo: pack.no, playerIds: pack.playerIds, decisions: ['sign', 'sign', 'sign'] })
    expect(signed.club.state.pendingPack).toBeNull()
    // One more of each for every time they were in the pack: about one pack in 36 holds the same player twice.
    const inPack = pack.playerIds.map(id => pack.playerIds.filter(other => other === id).length)
    expect(heldOf(signed, pack.playerIds)).toEqual(heldOf(opened, pack.playerIds).map((count, at) => count + inPack[at]!))

    // Ten hours on: the league matches due are played, saved and listed newest first, within the history kept.
    vi.setSystemTime(T0 + 10 * HOUR)
    const caught = (await gameApi.sync())!
    // The next league match's number: those before it (from 0) have been played.
    const next = caught.club.state.league.fixtureNo
    const page = await gameApi.readReports('league', 1)
    expect(page.reports.map(row => row.id)).toEqual(Array.from({ length: Math.min(next, config.matchday.history.keep) }, (_, index) => `league:${next - 1 - index}`))
    expect(next).toBe(PARITY_NEXT_LEAGUE_MATCH)
  })
})
