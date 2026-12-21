import type { ReportPage, ReportSummary, SavedReport } from '@ld/pixel-pitch-core'
import type { ReactNode } from 'react'
import { ApiError } from '@ld/api-client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { SavedMatch } from '@/features/game/components/history/SavedMatch'
import { gameKeys } from '@/features/game/queries/game.keys'
import { useMatchReport } from '@/features/game/queries/use-reports'

// A match the server says is gone leaves the screen and the history at once; a match that cannot be reached now
// (offline, the server down) stays readable from the copy loaded before.

const readReport = vi.hoisted(() => vi.fn<(id: string) => Promise<SavedReport>>())
vi.mock('@/features/game/api/game-api', () => ({ gameApi: { readReport, readReports: vi.fn(() => new Promise(() => {})) } }))

const saved = (id: string, favourite = false) => ({ report: { id, score: [1, 0] }, favourite }) as unknown as SavedReport
const row = (id: string) => ({ id, favourite: false }) as ReportSummary
const gone = () => new ApiError(404, 'That match is no longer kept.', { errors: [{ message: 'That match is no longer kept.', data: { code: 'report-gone' } }] })
const offline = () => new TypeError('Failed to fetch')

function setup(warm: boolean) {
  const client = new QueryClient({ defaultOptions: { queries: { retryDelay: 0 } } })
  if (warm)
    client.setQueryData(gameKeys.report('league:3'), saved('league:3'), { updatedAt: 1 })
  client.setQueryData(gameKeys.reportPage('all', 1), { reports: [row('league:4'), row('league:3')], page: 1, hasMore: false } satisfies ReportPage)
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>
  const page = () => client.getQueryData<ReportPage>(gameKeys.reportPage('all', 1))!.reports.map(entry => entry.id)
  return { client, wrapper, page }
}

describe('a saved match', () => {
  beforeEach(() => {
    readReport.mockReset()
  })

  it('pruned on another device is no longer shown from the warm cache, nor listed', async () => {
    const { wrapper, page } = setup(true)
    readReport.mockRejectedValue(gone())
    const { result } = renderHook(() => useMatchReport('league:3'), { wrapper })
    expect(result.current.data?.report.id).toBe('league:3')
    await waitFor(() => expect(result.current.data).toBeNull())
    expect(result.current.isError).toBe(false)
    expect(readReport).toHaveBeenCalledTimes(1)
    expect(page()).toEqual(['league:4'])
  })

  it('stays readable from the warm cache while offline, as an error to try again', async () => {
    const { wrapper, page } = setup(true)
    readReport.mockRejectedValue(offline())
    const { result } = renderHook(() => useMatchReport('league:3'), { wrapper })
    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(result.current.data?.report.id).toBe('league:3')
    expect(page()).toEqual(['league:4', 'league:3'])
  })

  it('opened offline after a restart with nothing cached is an error, not gone, and loads on reconnecting', async () => {
    const { wrapper } = setup(false)
    readReport.mockRejectedValue(offline())
    const { result } = renderHook(() => useMatchReport('league:3'), { wrapper })
    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(result.current.data).toBeUndefined()
    readReport.mockResolvedValue(saved('league:3', true))
    await act(async () => {
      await result.current.refetch()
    })
    await waitFor(() => expect(result.current.data).toEqual(saved('league:3', true)))
    expect(result.current.isError).toBe(false)
  })

  it('a refusal other than gone is not asked again and keeps the copy', async () => {
    const { wrapper } = setup(true)
    readReport.mockRejectedValue(new ApiError(403, 'No.', {}))
    const { result } = renderHook(() => useMatchReport('league:3'), { wrapper })
    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(readReport).toHaveBeenCalledTimes(1)
    expect(result.current.data?.report.id).toBe('league:3')
  })
})

describe('the saved match screen', () => {
  beforeEach(() => {
    readReport.mockReset()
  })

  const open = (wrapper: ({ children }: { children: ReactNode }) => ReactNode) => render(
    <MemoryRouter initialEntries={['/history/league:3']}>
      <Routes><Route path="/history/:id" element={<SavedMatch />} /></Routes>
    </MemoryRouter>,
    { wrapper },
  )

  it('says a pruned match is gone, with the way back to the history', async () => {
    const { wrapper } = setup(false)
    readReport.mockRejectedValue(gone())
    open(wrapper)
    expect(await screen.findByText(/not kept any more/)).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Back to your matches' }).getAttribute('href')).toBe('/history')
    expect(screen.queryByRole('button', { name: 'Try again' })).toBeNull()
  })

  it('offers to try again when it cannot be reached, and says so once the server answers it is gone', async () => {
    const { wrapper } = setup(false)
    readReport.mockRejectedValue(offline())
    open(wrapper)
    const again = await screen.findByRole('button', { name: 'Try again' })
    readReport.mockRejectedValue(gone())
    fireEvent.click(again)
    await waitFor(() => expect(screen.getByText(/not kept any more/)).toBeTruthy())
  })
})
