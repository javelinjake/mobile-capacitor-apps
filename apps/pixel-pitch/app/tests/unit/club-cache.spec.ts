import type { GameResponse } from '@ld/pixel-pitch-core'
import { DEFAULT_CONFIG } from '@ld/pixel-pitch-core'
import { QueryClient } from '@tanstack/react-query'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { gameApi } from '@/features/game/api/game.mock'
import { purchaseLanded } from '@/features/game/lib/purchase-landed'
import { gameKeys } from '@/features/game/queries/game.keys'
import { newerClub, takeAnswer, writeClub } from '@/features/game/queries/write-club'
import { useAuthStore } from '@/stores/auth.store'

const newClub = { name: 'Harbour Town', crest: 5, kitPrimary: '#3f7fd6', kitSecondary: '#f4f4f4' }

function answer(version: number, now: number, extra: Partial<GameResponse> = {}): GameResponse {
  return {
    club: { id: 7, name: 'Harbour Town', crest: 5, kitPrimary: '#3f7fd6', kitSecondary: '#f4f4f4', state: { version } as unknown as GameResponse['club']['state'], version },
    cards: [],
    fixtures: [],
    events: [],
    now,
    configVersion: DEFAULT_CONFIG.version,
    ...extra,
  }
}

function withGems(game: GameResponse, change: number): GameResponse {
  return { ...game, club: { ...game.club, state: { ...game.club.state, idle: { ...game.club.state.idle, gems: game.club.state.idle.gems + change } } } }
}

describe('the one writer of the cached club', () => {
  it('drops an answer older than the cached club, keeping the newer club at the answer\'s server time', () => {
    const cached = answer(5, 1000, { fixtures: [{ no: 3 } as GameResponse['fixtures'][number]] })
    const kept = newerClub(cached, answer(4, 2000))!
    expect(kept.club.version).toBe(5)
    expect(kept.now).toBe(2000)
    // The matches and news came with the cached answer, and were shown then.
    expect(kept.fixtures).toEqual([])
    expect(kept.events).toEqual([])
  })

  it('takes an answer as new or newer, another club, or no club', () => {
    const cached = answer(5, 1000)
    expect(newerClub(cached, answer(5, 2000))!.now).toBe(2000)
    expect(newerClub(cached, answer(6, 2000))!.club.version).toBe(6)
    const other = { ...answer(1, 2000), club: { ...answer(1, 2000).club, id: 8 } }
    expect(newerClub(cached, other)).toBe(other)
    expect(newerClub(cached, null)).toBeNull()
    expect(newerClub(undefined, cached)).toBe(cached)
  })

  it('writes the newer club whichever arrives last, from a poll or an action', () => {
    const client = new QueryClient()
    writeClub(client, answer(6, 1000))
    writeClub(client, answer(5, 2000))
    expect(client.getQueryData<GameResponse>(gameKeys.club())!.club.version).toBe(6)
  })

  it('reads the results again when an answer played or changed matches, the sync included', () => {
    const client = new QueryClient()
    const invalidate = vi.spyOn(client, 'invalidateQueries')
    takeAnswer(client, answer(1, 1000))
    expect(invalidate).not.toHaveBeenCalledWith({ queryKey: gameKeys.fixtures() })
    takeAnswer(client, answer(2, 1000, { fixtures: [{ no: 0 } as GameResponse['fixtures'][number]] }))
    takeAnswer(client, answer(3, 1000, { changedFixtures: [{ no: 0 } as GameResponse['fixtures'][number]] }))
    expect(invalidate.mock.calls.filter(([filters]) => String(filters?.queryKey) === String(gameKeys.fixtures()))).toHaveLength(2)
  })

  it('reads saved reports on screen again when matches changed, and marks them stale after any other answer', () => {
    const client = new QueryClient()
    const invalidate = vi.spyOn(client, 'invalidateQueries')
    takeAnswer(client, answer(1, 1000))
    expect(invalidate).toHaveBeenCalledWith({ queryKey: gameKeys.reports(), refetchType: 'none' })
    takeAnswer(client, answer(2, 1000, { changedFixtures: [{ no: 0 } as GameResponse['fixtures'][number]] }))
    expect(invalidate).toHaveBeenLastCalledWith({ queryKey: gameKeys.reports(), refetchType: 'active' })
  })

  it('reads the config again when an answer was made with a newer one, and only then', () => {
    const client = new QueryClient()
    const invalidate = vi.spyOn(client, 'invalidateQueries')
    client.setQueryData(gameKeys.config(), { ...DEFAULT_CONFIG, version: 8 })
    takeAnswer(client, answer(1, 1000, { configVersion: 8 }))
    // The api keeps its config for a short while: an older version is not a reason to ask again.
    takeAnswer(client, answer(2, 1000, { configVersion: 7 }))
    expect(invalidate).not.toHaveBeenCalledWith({ queryKey: gameKeys.config() })
    takeAnswer(client, answer(3, 1000, { configVersion: 9 }))
    expect(invalidate).toHaveBeenCalledWith({ queryKey: gameKeys.config() })
  })
})

describe('telling when a purchase has reached the club', () => {
  beforeEach(() => {
    sessionStorage.clear()
    useAuthStore.setState({ userId: `user-${Math.random()}` })
  })

  it('sees each kind of product once the server has paid it', async () => {
    await gameApi.createClub(newClub)
    for (const product of DEFAULT_CONFIG.shop.products.filter(entry => entry.kind !== 'gems' || entry.id === 'pp_gems_80')) {
      const club = (await gameApi.sync())!
      expect(purchaseLanded(product, club, club, DEFAULT_CONFIG)).toBe(false)
      const after = await gameApi.pretendPurchase!(product.id)
      expect(purchaseLanded(product, club, after, DEFAULT_CONFIG)).toBe(true)
    }
  })

  it('does not take gems spent, or a few gems from a reward, as a gem pack paid', async () => {
    const before = await gameApi.createClub(newClub)
    const pack = DEFAULT_CONFIG.shop.products.find(entry => entry.id === 'pp_gems_80')!
    expect(purchaseLanded(pack, before, withGems(before, -30), DEFAULT_CONFIG)).toBe(false)
    expect(purchaseLanded(pack, before, withGems(before, 10), DEFAULT_CONFIG)).toBe(false)
    expect(purchaseLanded(pack, before, withGems(before, 80), DEFAULT_CONFIG)).toBe(true)
    // With no club from before there is nothing to measure a gem pack against.
    expect(purchaseLanded(pack, null, withGems(before, 80), DEFAULT_CONFIG)).toBe(false)
  })

  it('sees a one-time product with no club from before by the club alone', async () => {
    await gameApi.createClub(newClub)
    const licence = DEFAULT_CONFIG.shop.products.find(entry => entry.kind === 'licence')!
    const after = await gameApi.pretendPurchase!(licence.id)
    expect(purchaseLanded(licence, null, after, DEFAULT_CONFIG)).toBe(true)
  })
})
