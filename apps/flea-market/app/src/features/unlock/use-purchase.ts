import type { Offer } from '@ld/native/unlock'
import { useToast } from '@ld/ui'
import { useEffect, useRef, useState } from 'react'
import { buy } from '@/lib/services/shop'

/** Buying, and what to say about how it went. */
export function usePurchase({ onBought }: { onBought: () => void }) {
  const toast = useToast()
  const [isBusy, setBusy] = useState(false)
  const isHere = useRef(false)
  useEffect(() => {
    isHere.current = true
    return () => {
      isHere.current = false
    }
  }, [])

  async function buyIt(offer: Offer) {
    setBusy(true)
    const outcome = await buy(offer)
    setBusy(false)
    if (outcome === 'bought') {
      toast.push('Thank you. The whole hall’s yours to mend.')
      // It can go through long after they have gone back to the stall.
      if (isHere.current)
        onBought()
    }
    else if (outcome === 'pending') {
      toast.push('It needs a yes from somebody else first. It’ll open by itself when they say so.')
    }
    else if (outcome === 'failed') {
      toast.push('That didn’t go through. Try again, or press Restore if you’ve already paid.', 'error')
    }
  }

  return { isBusy, buyIt }
}
