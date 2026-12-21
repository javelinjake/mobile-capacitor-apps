import type { FavouriteResponse, ReportPage, ReportSummary, SavedReport } from '@ld/pixel-pitch-core'
import type { ReactNode } from 'react'
import { ToastProvider } from '@ld/ui'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { FavouriteStar } from '@/features/game/components/history/FavouriteStar'
import { gameKeys } from '@/features/game/queries/game.keys'
import { useFavourite } from '@/features/game/queries/use-favourite'

// A favourite changes one match: a refused pin puts back only its own star, never a page read before it was sent,
// and every star for one match waits while it is on its way.

const setFavourite = vi.hoisted(() => vi.fn<(id: string, favourite: boolean) => Promise<FavouriteResponse>>())
vi.mock('@/features/game/api/game-api', () => ({ gameApi: { setFavourite } }))

const row = (id: string, favourite = false) => ({ id, favourite }) as ReportSummary
const page = (...reports: ReportSummary[]): ReportPage => ({ reports, page: 1, hasMore: false })
const saved = (id: string, favourite = false) => ({ report: { id }, favourite }) as unknown as SavedReport

interface Call { id: string, favourite: boolean, resolve: (value: FavouriteResponse) => void, reject: (error: Error) => void }

function setup() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, enabled: false }, mutations: { retry: false } } })
  client.setQueryData(gameKeys.reportPage('all', 1), page(row('a'), row('b'), row('c', true)))
  client.setQueryData(gameKeys.reportPage('league', 1), page(row('b'), row('c', true)))
  client.setQueryData(gameKeys.report('a'), saved('a'))
  client.setQueryData(gameKeys.report('b'), saved('b'))
  const calls: Call[] = []
  setFavourite.mockImplementation((id, favourite) => new Promise((resolve, reject) => calls.push({ id, favourite, resolve, reject })))
  const invalidate = vi.spyOn(client, 'invalidateQueries')
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}><ToastProvider>{children}</ToastProvider></QueryClientProvider>
  const stars = (key: readonly unknown[]) => client.getQueryData<ReportPage>(key)!.reports.map(entry => `${entry.id}${entry.favourite ? '*' : ''}`).join(' ')
  const detail = (id: string) => client.getQueryData<SavedReport>(gameKeys.report(id))?.favourite
  return { client, calls, invalidate, wrapper, stars, detail }
}

const ok = (id: string, favourite: boolean, favourites: number): FavouriteResponse => ({ id, favourite, favourites, limit: 3 })
const full = () => Object.assign(new Error('You can keep 3 favourites. Unpin one first.'), { status: 409 })

describe('pinning a match', () => {
  beforeEach(() => {
    setFavourite.mockReset()
  })

  it('keeps a pin that landed when another, sent with it, is refused for the last place', async () => {
    const { calls, wrapper, stars, detail } = setup()
    const a = renderHook(() => useFavourite('a'), { wrapper })
    const b = renderHook(() => useFavourite('b'), { wrapper })
    act(() => a.result.current.mutate(true))
    act(() => b.result.current.mutate(true))
    await waitFor(() => expect(calls).toHaveLength(2))
    expect(stars(gameKeys.reportPage('all', 1))).toBe('a* b* c*')
    await act(async () => calls[0].resolve(ok('a', true, 2)))
    await act(async () => calls[1].reject(full()))
    await waitFor(() => expect(b.result.current.isError).toBe(true))
    expect(stars(gameKeys.reportPage('all', 1))).toBe('a* b c*')
    expect(stars(gameKeys.reportPage('league', 1))).toBe('b c*')
    expect(detail('a')).toBe(true)
    expect(detail('b')).toBe(false)
    expect(await screen.findByText('You can keep 3 favourites. Unpin one first.')).toBeTruthy()
  })

  it('reads the lists again once, after the last of two answers that came back in the other order', async () => {
    const { calls, invalidate, wrapper, stars } = setup()
    const a = renderHook(() => useFavourite('a'), { wrapper })
    const b = renderHook(() => useFavourite('b'), { wrapper })
    act(() => a.result.current.mutate(true))
    act(() => b.result.current.mutate(true))
    await waitFor(() => expect(calls).toHaveLength(2))
    await act(async () => calls[1].resolve(ok('b', true, 2)))
    await waitFor(() => expect(b.result.current.isSuccess).toBe(true))
    expect(invalidate).not.toHaveBeenCalled()
    expect(stars(gameKeys.reportPage('all', 1))).toBe('a* b* c*')
    await act(async () => calls[0].resolve(ok('a', true, 3)))
    await waitFor(() => expect(invalidate).toHaveBeenCalledTimes(1))
    expect(invalidate).toHaveBeenCalledWith({ queryKey: gameKeys.reports() })
    expect(stars(gameKeys.reportPage('all', 1))).toBe('a* b* c*')
  })

  it('puts the star back when offline, and keeps a page read since', async () => {
    const { client, calls, wrapper, stars, detail } = setup()
    const a = renderHook(() => useFavourite('a'), { wrapper })
    act(() => a.result.current.mutate(true))
    await waitFor(() => expect(calls).toHaveLength(1))
    // A page that came in while the pin was being sent (another fixture played) is not taken back with it.
    client.setQueryData(gameKeys.reportPage('all', 1), page(row('d'), row('a'), row('b'), row('c', true)))
    await act(async () => calls[0].reject(new TypeError('Failed to fetch')))
    await waitFor(() => expect(a.result.current.isError).toBe(true))
    expect(stars(gameKeys.reportPage('all', 1))).toBe('d a b c*')
    expect(detail('a')).toBe(false)
    expect(await screen.findByText('Failed to fetch')).toBeTruthy()
  })

  it('unpins at once everywhere, and reads again so a match that fell out of the history goes', async () => {
    const { client, calls, invalidate, wrapper, stars } = setup()
    client.setQueryData(gameKeys.report('c'), saved('c', true))
    const c = renderHook(() => useFavourite('c'), { wrapper })
    act(() => c.result.current.mutate(false))
    await waitFor(() => expect(calls).toHaveLength(1))
    expect(stars(gameKeys.reportPage('all', 1))).toBe('a b c')
    expect(stars(gameKeys.reportPage('league', 1))).toBe('b c')
    expect(client.getQueryData<SavedReport>(gameKeys.report('c'))!.favourite).toBe(false)
    await act(async () => calls[0].resolve(ok('c', false, 0)))
    await waitFor(() => expect(invalidate).toHaveBeenCalledWith({ queryKey: gameKeys.reports() }))
  })
})

describe('the same match on two screens', () => {
  beforeEach(() => {
    setFavourite.mockReset()
  })

  it('holds every star for it while one is sent, and leaves other matches free', async () => {
    const { calls, wrapper } = setup()
    render(
      <>
        <FavouriteStar id="a" favourite={false} label="full time" />
        <FavouriteStar id="a" favourite={false} label="history" />
        <FavouriteStar id="b" favourite={false} label="another" />
      </>,
      { wrapper },
    )
    fireEvent.click(screen.getByLabelText('Pin full time as a favourite'))
    await waitFor(() => expect(calls).toHaveLength(1))
    expect((screen.getByLabelText('Pin history as a favourite') as HTMLButtonElement).disabled).toBe(true)
    expect((screen.getByLabelText('Pin full time as a favourite') as HTMLButtonElement).disabled).toBe(true)
    expect((screen.getByLabelText('Pin another as a favourite') as HTMLButtonElement).disabled).toBe(false)
    await act(async () => calls[0].resolve(ok('a', true, 2)))
    await waitFor(() => expect((screen.getByLabelText('Pin history as a favourite') as HTMLButtonElement).disabled).toBe(false))
    expect(setFavourite).toHaveBeenCalledTimes(1)
  })
})
