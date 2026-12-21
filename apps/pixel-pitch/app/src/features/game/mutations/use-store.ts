import type { GameResponse } from '@ld/pixel-pitch-core'
import type { QueryClient } from '@tanstack/react-query'
import { useToast } from '@ld/ui'
import { sleep } from '@ld/utils/async/sleep'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { telemetry } from '@/lib/telemetry/telemetry'
import { useAuthStore } from '@/stores/auth.store'
import { gameApi } from '../api/game-api'
import { purchaseLanded } from '../lib/purchase-landed'
import { buyFromStore, loadStorePrices, purchaseErrorReason, restoreFromStore, storeMode } from '../lib/store'
import { gameKeys } from '../queries/game.keys'
import { useGameConfig } from '../queries/use-game'
import { writeClub } from '../queries/write-club'

// A short wait while the button spins (the webhook usually lands in a few seconds), then a longer one in the
// background, so a slow webhook still reaches the screen without the player having to leave and come back.
const CONFIRM_TRIES = 3
const CONFIRM_GAP_MS = 2000
const FOLLOW_UP_TRIES = 4
const FOLLOW_UP_GAP_MS = 5000

/** The store's own prices (in the buyer's currency), by product id. Empty where there is no store. */
export function useStorePrices() {
  const userId = useAuthStore(state => state.userId)
  return useQuery({
    queryKey: [...gameKeys.all, 'store-prices', userId],
    queryFn: () => loadStorePrices(userId ?? ''),
    enabled: storeMode() === 'store' && userId !== null,
    staleTime: 10 * 60_000,
  })
}

/**
 * `paid`: the club has it. `confirming`: the store took the money and the server has not paid yet (it is still being
 * asked). `pending`: the store is waiting for approval and has not taken the money. `cancelled`: the player backed out.
 */
export type BuyOutcome = 'paid' | 'confirming' | 'pending' | 'cancelled'

/** Syncs until the club shows the purchase, `tries` times. True once the server has paid it. */
async function syncUntilPaid(client: QueryClient, landed: (club: GameResponse) => boolean, tries: number, gap: number) {
  for (let attempt = 0; attempt < tries; attempt++) {
    await sleep(gap)
    const synced = await gameApi.sync().catch(() => null)
    const kept = synced ? writeClub(client, synced) : null
    if (kept && landed(kept))
      return true
  }
  return false
}

/**
 * Buys a product. With the real store, the store takes the money and RevenueCat tells the server, which pays the club;
 * the app syncs until it sees the change, and keeps asking in the background when it is slow (`onLanded` says when
 * it arrives). The mock build pays at once.
 */
export function useBuy({ onLanded }: { onLanded?: (productId: string) => void } = {}) {
  const client = useQueryClient()
  const toast = useToast()
  const config = useGameConfig()
  const userId = useAuthStore(state => state.userId)
  const prices = useStorePrices()

  /** Keeps asking after the button has let go, and says so when the purchase lands. */
  async function followUp(productId: string, landed: (club: GameResponse) => boolean) {
    try {
      if (await syncUntilPaid(client, landed, FOLLOW_UP_TRIES, FOLLOW_UP_GAP_MS)) {
        telemetry.track('purchase_paid', { product: productId })
        toast.push('Your purchase has reached your club.', 'success')
        onLanded?.(productId)
      }
    }
    finally {
      void client.invalidateQueries({ queryKey: gameKeys.club() })
    }
  }

  return useMutation({
    mutationFn: async (productId: string): Promise<BuyOutcome> => {
      telemetry.track('purchase_started', { product: productId })
      try {
        if (storeMode() === 'pretend') {
          const response = await gameApi.pretendPurchase!(productId)
          writeClub(client, response)
          telemetry.track('purchase_completed', { product: productId })
          telemetry.track('purchase_paid', { product: productId })
          return 'paid'
        }
        const option = prices.data?.get(productId)
        const product = config.shop.products.find(entry => entry.id === productId)
        if (!option || !userId || !product)
          throw Object.assign(new Error('That is not on sale in the store right now. Try again later.'), { reason: 'not-on-sale' })
        // The club from before the money is taken, to tell when the purchase has reached it.
        const before = client.getQueryData<GameResponse | null>(gameKeys.club()) ?? await gameApi.sync().catch(() => null)
        const landed = (club: GameResponse) => purchaseLanded(product, before, club, config)
        const result = await buyFromStore(userId, option.optionId)
        if (result === 'cancelled') {
          telemetry.track('purchase_cancelled', { product: productId })
          return 'cancelled'
        }
        if (result === 'pending') {
          telemetry.track('purchase_pending', { product: productId })
          return 'pending'
        }
        telemetry.track('purchase_completed', { product: productId })
        if (await syncUntilPaid(client, landed, CONFIRM_TRIES, CONFIRM_GAP_MS)) {
          telemetry.track('purchase_paid', { product: productId })
          return 'paid'
        }
        void followUp(productId, landed)
        return 'confirming'
      }
      catch (error) {
        const reason = (error as { reason?: string }).reason ?? purchaseErrorReason(error)
        telemetry.track('purchase_failed', { product: productId, reason })
        throw error
      }
    },
  })
}

/** Apple and Google require a visible way to restore purchases. Everything this game sells is kept on the club, so this re-checks the store and syncs. */
export function useRestore() {
  const client = useQueryClient()
  const userId = useAuthStore(state => state.userId)
  return useMutation({
    mutationFn: async () => {
      if (storeMode() === 'store' && userId)
        await restoreFromStore(userId)
      const synced = await gameApi.sync()
      if (synced)
        writeClub(client, synced)
      telemetry.track('purchases_restored')
    },
  })
}
