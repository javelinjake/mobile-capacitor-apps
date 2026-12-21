import { ApiError } from '@ld/api-client'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { gameApi } from '@/features/game/api/game.live'
import { useAuthStore } from '@/stores/auth.store'

// The live game api sends each costly tap once per intent: a tap again after its answer was lost carries the key it
// was first sent with, so the server replays what it did instead of charging, granting or kicking off again.

const action = vi.hoisted(() => vi.fn<(path: string, body: Record<string, unknown>, key: string) => Promise<unknown>>())
vi.mock('@/lib/api/client', () => ({ getApi: () => ({ action }), onSessionLost: () => {} }))

const keyOf = (call: number) => action.mock.calls[call][2]

describe('a costly tap in the live game', () => {
  beforeEach(() => {
    action.mockReset()
    useAuthStore.setState({ userId: `user-${Math.random()}` })
  })

  it('sent again after a lost answer uses its first key; after an answer, a new one', async () => {
    action.mockRejectedValueOnce(new TypeError('Failed to fetch')).mockResolvedValue({})
    await expect(gameApi.buyPack(['basic:3'])).rejects.toThrow('Failed to fetch')
    await gameApi.buyPack(['basic:3'])
    await gameApi.buyPack(['basic:3'])
    expect(keyOf(1)).toBe(keyOf(0))
    expect(keyOf(2)).not.toBe(keyOf(1))
  })

  it('a changed offer, a refusal or another account is a new intent', async () => {
    action.mockRejectedValueOnce(new TypeError('Failed to fetch')).mockRejectedValueOnce(new ApiError(400, 'Not enough coins.')).mockResolvedValue({})
    await expect(gameApi.playFriendly()).rejects.toThrow()
    await expect(gameApi.playFriendly()).rejects.toThrow('Not enough coins.')
    await gameApi.playFriendly()
    expect(keyOf(1)).toBe(keyOf(0))
    expect(keyOf(2)).not.toBe(keyOf(1))
    action.mockRejectedValueOnce(new TypeError('Failed to fetch')).mockResolvedValue({})
    await expect(gameApi.buyPack(['basic:3'])).rejects.toThrow()
    await gameApi.buyPack(['basic:4'])
    expect(keyOf(4)).not.toBe(keyOf(3))
    action.mockRejectedValueOnce(new TypeError('Failed to fetch')).mockResolvedValue({})
    await expect(gameApi.refillEnergy()).rejects.toThrow()
    useAuthStore.setState({ userId: 'someone-else' })
    await gameApi.refillEnergy()
    expect(keyOf(6)).not.toBe(keyOf(5))
  })

  it('reads are asked fresh every time, never answered with a replay', async () => {
    action.mockRejectedValueOnce(new TypeError('Failed to fetch')).mockResolvedValue({})
    await expect(gameApi.sync()).rejects.toThrow()
    await gameApi.sync()
    expect(keyOf(1)).not.toBe(keyOf(0))
  })
})
