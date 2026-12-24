import type { ShowAdAfterWedding } from '@/lib/services/ads'
import { countAd, isIntro, mayShowAd, shouldOfferPurchase } from '@ld/not-next-to-keith-core'
import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router'
import { today } from '@/lib/clock'
import { noAdsPlace } from '@/lib/places'
import { game } from '@/lib/save/game'
import { getAdReady } from '@/lib/services/ads'
import { shopMode } from '@/lib/services/shop'

/**
 * Leaving the solved page is the one place an ad can show, at most twice a day, and the one time the purchase is
 * offered without being asked for. It is one or the other, never both. The ad is fetched while the page is being read,
 * and if it has not arrived by the time they leave, there is no ad. The introduction weddings never have one.
 */
export function useLeaveSolved(id: string, isFresh: boolean) {
  const navigate = useNavigate()
  const showAd = useRef<ShowAdAfterWedding | null>(null)
  const canHaveAd = isFresh && !isIntro(id)

  useEffect(() => {
    const { save } = game.getView()
    if (!canHaveAd || shouldOfferPurchase(save) || !mayShowAd(save, today()))
      return
    let wanted = true
    void getAdReady().then((show) => {
      if (wanted)
        showAd.current = show
    })
    return () => {
      wanted = false
    }
  }, [canHaveAd])

  /** `goOn` is where they were heading. The offer takes this page's place, so closing it leads back to the same spot. */
  return async function leave(goOn: () => void) {
    const { save } = game.getView()
    if (isFresh && shopMode() !== 'none' && shouldOfferPurchase(save)) {
      game.change(current => ({ ...current, offered: true }))
      void navigate(noAdsPlace('seventh-wedding'), { replace: true })
      return
    }
    const show = showAd.current
    showAd.current = null
    if (show && await show())
      game.change(current => countAd(current, today()))
    goOn()
  }
}
