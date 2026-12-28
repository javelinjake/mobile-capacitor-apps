import type { TodayResponse } from '@ld/one-lap-core'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { raceApi } from '@/lib/race/race-api'
import { raceKeys } from '@/lib/race/race-keys'
import { count } from '@/lib/telemetry/counts'
import { shop } from './shop'

/** How often, and how many times, to ask the server whether the store has told it yet. About twenty seconds. */
const EVERY_MS = 1500
const TRIES = 14

export function usePrice(seasonId: string | undefined) {
  return useQuery({ queryKey: ['shop', seasonId], queryFn: () => shop.priceOf(seasonId!), enabled: shop.isOpen && seasonId !== undefined, staleTime: 10 * 60_000, retry: 1 })
}

/**
 * `owned`: the server has it, and everything is open. `late`: the store has taken it and the server has not heard yet.
 * `pending`: the store is waiting for somebody, such as a parent. `nothing`: there was nothing to restore.
 */
export type Bought = 'owned' | 'late' | 'pending' | 'cancelled' | 'nothing'

export function useShopping() {
  const client = useQueryClient()

  /** The store tells the server, and the server says who owns what. That takes a moment, so it is asked until it knows. */
  async function waitFor(seasonIds: readonly string[]): Promise<Bought> {
    for (let go = 0; go < TRIES; go++) {
      const today = await raceApi.today().catch(() => null)
      if (today && seasonIds.some(id => today.me.seasons.includes(id))) {
        client.setQueryData<TodayResponse>(raceKeys.today, today)
        await client.invalidateQueries({ queryKey: raceKeys.all })
        return 'owned'
      }
      await new Promise(resolve => setTimeout(resolve, EVERY_MS))
    }
    return 'late'
  }

  const buy = useMutation({
    mutationFn: async (seasonId: string): Promise<Bought> => {
      const result = await shop.buy(seasonId)
      if (result !== 'purchased')
        return result
      count('season_bought')
      return waitFor([seasonId])
    },
  })
  const restore = useMutation({
    mutationFn: async (): Promise<Bought> => {
      const found = await shop.restore()
      return found.length === 0 ? 'nothing' : waitFor(found)
    },
  })
  return { buy, restore }
}
