import type { SquadCard } from '@/features/game/lib/club'
import { DEFAULT_CONFIG } from '@ld/pixel-pitch-core'
import { ToastProvider } from '@ld/ui'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

const upgrade = vi.fn()
vi.mock('@/features/game/api/game-api', () => ({ gameApi: { upgrade: (cardId: string) => upgrade(cardId) } }))
vi.mock('@/features/game/queries/use-game', () => ({ useGameConfig: () => DEFAULT_CONFIG }))

const { MergeFirst } = await import('@/features/game/components/squad/MergeFirst')

const entry = (id: string, name: string) => ({ card: { id, playerId: `p-${id}`, stars: 1, trained: 0, copies: 1 }, player: { name } }) as unknown as SquadCard
/** The club after one upgrade: the card a star higher, with no copies left, so it merges no further. */
const club = (cardId: string) => ({ cards: [{ id: cardId, playerId: `p-${cardId}`, stars: 2, trained: 0, copies: 0 }] })

function show(onKeep: (ids: string[]) => void, onBusy: (busy: boolean) => void) {
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <ToastProvider>
        <MergeFirst ready={[entry('a', 'Ann'), entry('b', 'Bea')]} onKeep={onKeep} onBusy={onBusy} />
      </ToastProvider>
    </QueryClientProvider>,
  )
}

afterEach(() => {
  cleanup()
  upgrade.mockReset()
})

describe('merging from a sale', () => {
  it('takes both players out of the sale at the tap, and holds selling until it is over, even when the second fails', async () => {
    upgrade.mockImplementation(async (cardId: string) => {
      if (cardId === 'b')
        throw new Error('Network down')
      return club(cardId)
    })
    const onKeep = vi.fn()
    const busy: boolean[] = []
    show(onKeep, value => busy.push(value))
    fireEvent.click(screen.getByRole('button', { name: 'Merge 2' }))
    // Out of the sale before any upgrade has answered: a failure cannot put either back.
    expect(onKeep).toHaveBeenCalledWith(['a', 'b'])
    expect(busy).toEqual([true])
    await waitFor(() => expect(busy).toEqual([true, false]))
    expect(upgrade.mock.calls.map(call => call[0])).toEqual(['a', 'b'])
    expect(onKeep).toHaveBeenCalledTimes(1)
    await screen.findByText('Network down')
  })
})
