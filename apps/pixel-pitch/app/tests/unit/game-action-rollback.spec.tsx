import type { GameResponse } from '@ld/pixel-pitch-core'
import type { ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { useGameAction } from '@/features/game/mutations/use-game-action'
import { gameKeys } from '@/features/game/queries/game.keys'
import { writeClub } from '@/features/game/queries/write-club'

// A failed optimistic edit (a line-up, a lock, a shirt) must not take the club back past answers that came in while
// it was being sent: a reward's balance, a poll's squad and careers stay on screen.

function club(overrides: Partial<GameResponse['club']['state']> = {}, version = 4, coins = 100): GameResponse {
  return ({
    club: { id: 1, name: 'Harbour Town', crest: 3, kitPrimary: '#000', kitSecondary: '#fff', version, state: { coins, lineup: ['a', 'b', null], formation: '2-1-1', locked: [], careers: { a: { goals: 3, shirt: null } }, idle: { gems: 10 }, ...overrides } },
    cards: [{ id: 'a', playerId: 'p1', stars: 1, trained: 0, copies: 0 }],
    fixtures: [],
    events: [],
    now: 0,
    configVersion: 1,
  }) as unknown as GameResponse
}
/** The server's answer: parsed afresh, as a response is. */
const answer = (response: GameResponse) => JSON.parse(JSON.stringify(response)) as GameResponse

function setup(start: GameResponse) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, enabled: false }, mutations: { retry: false } } })
  client.setQueryData(gameKeys.club(), start)
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>
  let fail!: (error: Error) => void
  const pending = new Promise<GameResponse>((_resolve, reject) => {
    fail = reject
  })
  const cached = () => client.getQueryData<GameResponse>(gameKeys.club())!
  return { client, wrapper, pending, fail, cached }
}

const setLineup = (current: GameResponse, lineup: Array<string | null>) => ({ ...current, club: { ...current.club, state: { ...current.club.state, lineup } } })
const setLock = (current: GameResponse, cardId: string) => ({ ...current, club: { ...current.club, state: { ...current.club.state, locked: [...current.club.state.locked, cardId] } } })
function setShirt(current: GameResponse, playerId: string, shirt: string) {
  const careers = current.club.state.careers as Record<string, object>
  return { ...current, club: { ...current.club, state: { ...current.club.state, careers: { ...careers, [playerId]: { ...careers[playerId], shirt } } } } } as GameResponse
}

describe('a failed optimistic edit', () => {
  it('goes back when nothing else happened', async () => {
    const start = club()
    const { wrapper, pending, fail, cached } = setup(start)
    const { result } = renderHook(() => useGameAction((_: null) => pending, current => setLineup(current, ['b', 'a', null])), { wrapper })
    act(() => result.current.mutate(null))
    await waitFor(() => expect(cached().club.state.lineup).toEqual(['b', 'a', null]))
    await act(async () => fail(new Error('refused')))
    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(cached().club.state.lineup).toEqual(['a', 'b', null])
  })

  it('keeps a reward that landed while the line-up was being saved', async () => {
    const { client, wrapper, pending, fail, cached } = setup(club())
    const { result } = renderHook(() => useGameAction((_: null) => pending, current => setLineup(current, ['b', 'a', null])), { wrapper })
    act(() => result.current.mutate(null))
    await waitFor(() => expect(cached().club.state.lineup).toEqual(['b', 'a', null]))
    // The reward's answer: version 5, more coins, a new card, the old line-up (the server never had the new one).
    const rewarded = answer({ ...club({}, 5, 400), cards: [...club().cards, { id: 'b', playerId: 'p2', stars: 1, trained: 0, copies: 0 }] } as GameResponse)
    act(() => void writeClub(client, rewarded))
    await act(async () => fail(new Error('refused')))
    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(cached().club.version).toBe(5)
    expect(cached().club.state.coins).toBe(400)
    expect(cached().cards).toHaveLength(2)
  })

  it('undoes a lock without undoing a shirt chosen after it', async () => {
    const { wrapper, pending, fail, cached } = setup(club())
    const lock = renderHook(() => useGameAction((_: null) => pending, current => setLock(current, 'a')), { wrapper })
    const shirt = renderHook(() => useGameAction((_: null) => new Promise<GameResponse>(() => {}), current => setShirt(current, 'a', 'gold')), { wrapper })
    act(() => lock.result.current.mutate(null))
    await waitFor(() => expect(cached().club.state.locked).toEqual(['a']))
    act(() => shirt.result.current.mutate(null))
    await waitFor(() => expect((cached().club.state.careers as Record<string, { shirt: string }>).a.shirt).toBe('gold'))
    await act(async () => fail(new Error('refused')))
    await waitFor(() => expect(lock.result.current.isError).toBe(true))
    expect(cached().club.state.locked).toEqual([])
    expect((cached().club.state.careers as Record<string, { shirt: string }>).a.shirt).toBe('gold')
  })

  it('undoes a shirt but keeps the careers a poll brought in meanwhile', async () => {
    const { client, wrapper, pending, fail, cached } = setup(club())
    const { result } = renderHook(() => useGameAction((_: null) => pending, current => setShirt(current, 'a', 'gold')), { wrapper })
    act(() => result.current.mutate(null))
    await waitFor(() => expect((cached().club.state.careers as Record<string, { shirt: string }>).a.shirt).toBe('gold'))
    const polled = answer(club({ careers: { a: { goals: 5, shirt: null } } as never }, 5))
    act(() => void writeClub(client, polled))
    await act(async () => fail(new Error('refused')))
    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(cached().club.state.careers).toEqual({ a: { goals: 5, shirt: null } })
  })
})
