import type { FavouriteResponse, GameResponse, ReportPage } from '@ld/pixel-pitch-core'
import type { Payload } from 'payload'
import type { Session } from './harness'
import { DEFAULT_CONFIG, FOOTBALLERS, nextStandLevel, PACK_CHANGED, trainingCost } from '@ld/pixel-pitch-core'
import { beforeAll, describe, expect, it } from 'vitest'
import { act, found, HOUR } from './game-helpers'
import { boot, guest } from './harness'

// The live api against the parity scenario: the same steps, at the same server times, with the same expected results
// as the app's mock runs in `app/tests/unit/mock-parity.spec.ts`. Change both together. What the two are allowed to
// differ on (seeds, verified purchases and ads) is in docs/products/pixel-pitch/reference/MOCK-LIVE-PARITY.md.

const config = DEFAULT_CONFIG
const T0 = Date.UTC(2026, 10, 11, 12)
const player = (id: string) => FOOTBALLERS.find(entry => entry.id === id)!
const codeOf = (json: unknown) => (json as { errors?: Array<{ data?: { code?: string } }> }).errors?.[0]?.data?.code ?? 'other'

/** The next league match ten hours after founding at T0: the same on the mock (`mock-parity.spec.ts`). */
const PARITY_NEXT_LEAGUE_MATCH = 8

/** How many of each player the club holds: cards and the copies on them. */
const heldOf = (game: GameResponse, ids: string[]) => ids.map(id => game.cards.filter(card => card.playerId === id).reduce((sum, card) => sum + 1 + card.copies, 0))

let payload: Payload
let manager: Session

async function setCoins(coins: number, at: number) {
  const current = (await act(manager, 'sync', {}, { at })).json as GameResponse
  await payload.update({ collection: 'clubs', id: current.club.id, data: { state: { ...current.club.state, coins } as never }, overrideAccess: true })
}

async function refusal(path: string, body: unknown, at: number) {
  const response = await act(manager, path, body, { at })
  return response.status < 300 ? 'accepted' : codeOf(response.json)
}

beforeAll(async () => {
  payload = await boot()
  manager = await guest()
})

describe('the parity scenario, on the live api', () => {
  it('founds, trains, builds, pins and catches up as the mock does', async () => {
    const start = await found(manager, T0)
    await setCoins(100_000, T0)
    const card = start.cards.find(entry => entry.id === start.club.state.lineup.find(Boolean))!

    const price = trainingCost(card, player(card.playerId), config)
    if ('blocked' in price)
      throw new Error('The first card cannot be trained')
    const trained = (await act(manager, 'train', { cardId: card.id, pay: 'coins', trained: card.trained }, { at: T0 })).json as GameResponse
    expect(100_000 - trained.club.state.coins).toBe(price.cost)
    expect(trained.cards.find(entry => entry.id === card.id)!.trained).toBe(card.trained + 1)
    expect(await refusal('train', { cardId: card.id, pay: 'coins', trained: card.trained }, T0)).toBe('seen-changed')

    await setCoins(100_000, T0)
    const west = config.stadium.stands.findIndex(stand => stand.id === 'west')
    const level = nextStandLevel(trained.club.state, west, config)!
    const built = (await act(manager, 'stadium/upgrade', { stand: 'west', level: level.level }, { at: T0 })).json as GameResponse
    expect(built.club.state.idle.stands[west]).toBe(level.level)
    expect(100_000 - built.club.state.coins).toBe(level.cost)
    expect(await refusal('stadium/upgrade', { stand: 'west', level: level.level }, T0)).toBe('seen-changed')

    expect(await refusal('shop/energy', {}, T0)).toBe('energy-full')

    const pin = async (favourite: boolean) => (await act(manager, 'reports/favourite', { id: 'debut', favourite }, { at: T0 })).json as FavouriteResponse
    expect(await pin(true)).toEqual({ id: 'debut', favourite: true, favourites: 1, limit: config.matchday.history.favourites })
    expect(await pin(false)).toEqual({ id: 'debut', favourite: false, favourites: 0, limit: config.matchday.history.favourites })
    expect(await refusal('reports/favourite', { id: 'league:999', favourite: true }, T0)).toBe('report-gone')

    const opened = (await act(manager, 'packs/open', { source: 'shelf' }, { at: T0 })).json as GameResponse
    const pack = opened.club.state.pendingPack!
    expect(pack).toMatchObject({ source: 'shelf' })
    expect(pack.playerIds).toHaveLength(3)
    expect(opened.club.state.idle.shelfPacks).toBe(built.club.state.idle.shelfPacks - 1)
    expect(await refusal('packs/open', { source: 'shelf' }, T0)).toBe('pending-pack')
    expect(await refusal('packs/decide', { packNo: pack.no + 1, playerIds: pack.playerIds, decisions: ['sign', 'sign', 'sign'] }, T0)).toBe(PACK_CHANGED)
    const signed = (await act(manager, 'packs/decide', { packNo: pack.no, playerIds: pack.playerIds, decisions: ['sign', 'sign', 'sign'] }, { at: T0 })).json as GameResponse
    expect(signed.club.state.pendingPack).toBeNull()
    // One more of each for every time they were in the pack: about one pack in 36 holds the same player twice.
    const inPack = pack.playerIds.map(id => pack.playerIds.filter(other => other === id).length)
    expect(heldOf(signed, pack.playerIds)).toEqual(heldOf(opened, pack.playerIds).map((count, at) => count + inPack[at]!))

    const at = T0 + 10 * HOUR
    const caught = (await act(manager, 'sync', {}, { at })).json as GameResponse
    const next = caught.club.state.league.fixtureNo
    const page = (await act(manager, 'reports', { filter: 'league', page: 1 }, { at })).json as ReportPage
    expect(page.reports.map(row => row.id)).toEqual(Array.from({ length: Math.min(next, config.matchday.history.keep) }, (_, index) => `league:${next - 1 - index}`))
    expect(next).toBe(PARITY_NEXT_LEAGUE_MATCH)
  })
})
