import type { ProductId } from '@ld/thatll-do-core'
import type { GameEvents } from '@/lib/services/telemetry'
import { useToast } from '@ld/ui'
import { useState } from 'react'
import { buy } from '@/lib/services/shop'
import { telemetry } from '@/lib/services/telemetry'

/** Buying one thing, and what to say about how it went. */
export function usePurchase({ thanks, from, onBought }: { thanks: string, from: GameEvents['buy_done']['from'], onBought?: () => void }) {
  const toast = useToast()
  const [isBusy, setBusy] = useState(false)

  async function buyIt(product: ProductId) {
    setBusy(true)
    const outcome = await buy(product)
    setBusy(false)
    if (outcome === 'bought') {
      telemetry.track('buy_done', { product, from })
      toast.push(thanks)
      onBought?.()
    }
    else if (outcome === 'pending') {
      toast.push('It needs a yes from somebody else first. It’ll turn up by itself when they say so.')
    }
    else if (outcome === 'failed') {
      toast.push('That didn’t go through. Try again, or press Restore a purchase if you’ve already paid.', 'error')
    }
  }

  return { isBusy, buyIt: (product: ProductId) => void buyIt(product) }
}
