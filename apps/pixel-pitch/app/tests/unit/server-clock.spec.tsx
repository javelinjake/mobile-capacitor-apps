import type { GameResponse } from '@ld/pixel-pitch-core'
import type { ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { gameKeys } from '@/features/game/queries/game.keys'

/** The server's clock in the app: measured from when the club arrived, and the refetches planned on it. */
const T0 = Date.UTC(2026, 0, 5, 12)
const MINUTE = 60_000

function wrapperFor(client: QueryClient) {
  return ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(T0)
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('useServerNow', () => {
  it('counts from when the cached club arrived, so a club from the persisted cache is not late by its age', async () => {
    const { useServerNow } = await import('@/features/game/lib/server-clock')
    const client = new QueryClient()
    const game = { now: T0 - 30 * MINUTE } as GameResponse
    // Fetched half an hour ago, when the server's clock and the phone's agreed; drawn only now.
    client.setQueryData(gameKeys.club(), game, { updatedAt: T0 - 30 * MINUTE })
    const { result } = renderHook(() => useServerNow(game), { wrapper: wrapperFor(client) })
    expect(result.current).toBe(T0)
  })

  it('takes an answer that is not the cached club as just arrived', async () => {
    const { useServerNow } = await import('@/features/game/lib/server-clock')
    const game = { now: T0 + 5 * MINUTE } as GameResponse
    const { result } = renderHook(() => useServerNow(game), { wrapper: wrapperFor(new QueryClient()) })
    expect(result.current).toBe(T0 + 5 * MINUTE)
  })
})

describe('useRefetchAt', () => {
  it('asks again after every moment, the later one too, while the list stays the same', async () => {
    const { useRefetchAt } = await import('@/features/game/lib/use-refetch-at')
    const refetch = vi.fn()
    const game = { now: T0 } as GameResponse
    renderHook(() => useRefetchAt([T0 + MINUTE, T0 + 5 * MINUTE], refetch, game), { wrapper: wrapperFor(new QueryClient()) })
    await act(async () => void vi.advanceTimersByTime(MINUTE + 1000))
    expect(refetch).toHaveBeenCalledTimes(1)
    await act(async () => void vi.advanceTimersByTime(4 * MINUTE))
    expect(refetch).toHaveBeenCalledTimes(2)
  })

  it('skips a moment already past', async () => {
    const { useRefetchAt } = await import('@/features/game/lib/use-refetch-at')
    const refetch = vi.fn()
    const game = { now: T0 } as GameResponse
    renderHook(() => useRefetchAt([T0 - MINUTE, T0 + MINUTE], refetch, game), { wrapper: wrapperFor(new QueryClient()) })
    await act(async () => void vi.advanceTimersByTime(30_000))
    expect(refetch).not.toHaveBeenCalled()
    await act(async () => void vi.advanceTimersByTime(MINUTE))
    expect(refetch).toHaveBeenCalledTimes(1)
  })
})
