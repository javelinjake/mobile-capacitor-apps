import type { FairGo, TablesResponse, TableView } from '@ld/flea-market-core'
import { ToastProvider } from '@ld/ui'
import { QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Tables } from '@/features/sundays/Tables'
import { queryClient } from '@/lib/tables/query'

const { read, sendGo, who } = vi.hoisted(() => ({ read: vi.fn(), sendGo: vi.fn(), who: { me: null as { id: string } | null } }))
vi.mock('@/lib/tables/tables-api', () => ({ tablesApi: { read } }))
vi.mock('@/lib/tables/goes', () => ({ sendGo }))
vi.mock('@/lib/tables/me', () => ({ getMe: () => who.me, useMe: () => who.me, onMe: () => () => {} }))

const SUNDAY = '2026-12-27'
const PACKED_UP: FairGo = { moves: [{ kind: 'van' }], facing: null, isPackedUp: true }
const HARBOUR_LANE: TableView = { id: '1', name: 'Harbour Lane', code: 'BARGAIN', rows: [], stillToPlay: [{ name: 'Sam', isMe: true }] }
const tables = (...all: TableView[]): TablesResponse => ({ date: SUNDAY, tables: all })

function draw(go: FairGo | null = null) {
  render(
    <QueryClientProvider client={queryClient}>
      <ToastProvider><Tables date={SUNDAY} isOn go={go} invited={null} /></ToastProvider>
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  who.me = { id: 'sam' }
  read.mockReset()
  sendGo.mockReset()
})
afterEach(() => {
  cleanup()
  queryClient.clear()
})

describe('the tables on a new Sunday', () => {
  it('offers one to somebody who has none, without asking the server', () => {
    who.me = null
    draw()
    expect(screen.getByRole('heading', { name: 'Get a table' })).toBeTruthy()
    expect(read).not.toHaveBeenCalled()
  })

  it('never tells somebody at a table to get one because there’s no signal', async () => {
    read.mockRejectedValue(new TypeError('Failed to fetch'))
    draw()
    expect(screen.getByText('Finding your tables.')).toBeTruthy()
    await waitFor(() => expect(screen.getByText(/^Your tables need signal/)).toBeTruthy())
    expect(screen.queryByText('Get a table')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Start a table' })).toBeNull()
  })

  it('sends a packed-up Sunday that never got there', async () => {
    read.mockResolvedValue(tables(HARBOUR_LANE))
    draw(PACKED_UP)
    await waitFor(() => expect(sendGo).toHaveBeenCalledExactlyOnceWith(SUNDAY, PACKED_UP.moves))
  })

  it('sends nothing that’s already up, or still being played', async () => {
    const mine = { name: 'Sam', isMe: true, takings: 0, sold: 0, walked: 0, best: null, tookEveryFirstOffer: false, moves: 'v' }
    read.mockResolvedValue(tables({ ...HARBOUR_LANE, rows: [mine], stillToPlay: [] }))
    draw(PACKED_UP)
    await screen.findByRole('region', { name: 'Harbour Lane' })
    cleanup()
    queryClient.clear()
    read.mockResolvedValue(tables(HARBOUR_LANE))
    draw({ ...PACKED_UP, isPackedUp: false })
    await screen.findByRole('region', { name: 'Harbour Lane' })
    expect(sendGo).not.toHaveBeenCalled()
  })
})
