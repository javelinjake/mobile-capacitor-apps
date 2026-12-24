import type { Offer } from '@/lib/services/shop'
import { useToast } from '@ld/ui'
import { useState } from 'react'
import { buy } from '@/lib/services/shop'

/** Buying, and what to say about how it went. */
export function usePurchase({ onBought }: { onBought: () => void }) {
  const toast = useToast()
  const [isBusy, setBusy] = useState(false)

  async function buyIt(offer: Offer) {
    setBusy(true)
    const outcome = await buy(offer)
    setBusy(false)
    if (outcome === 'bought') {
      toast.push('Lovely. No more ads, and every wedding’s open.')
      onBought()
    }
    else if (outcome === 'pending') {
      toast.push('It needs a yes from somebody else first. It’ll open by itself when they say so.')
    }
    else if (outcome === 'failed') {
      toast.push('That didn’t go through. Try again, or press Restore purchase if you’ve already paid.', 'error')
    }
  }

  return { isBusy, buyIt }
}
