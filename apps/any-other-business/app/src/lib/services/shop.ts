import type { Offer } from '@ld/native/one-off-purchase'
import { createOneOffPurchase } from '@ld/native/one-off-purchase'
import { useEffect, useState } from 'react'
import { isMockBuild } from '../build'
import { game } from '../save/game'

/**
 * The one purchase: every term after the first. The app has no server, so what is owned is kept in the save and checked
 * with the store at launch. The price always comes from the store; £2.99 here is only the pretend shop's.
 */
export const shop = createOneOffPurchase({
  entitlement: 'full_game',
  keys: { ios: import.meta.env.VITE_REVENUECAT_IOS_KEY, android: import.meta.env.VITE_REVENUECAT_ANDROID_KEY },
  pretend: isMockBuild ? { price: '£2.99', isOwned: () => game.getView().save.bought } : undefined,
  onOwned: () => game.change(save => save.bought ? save : { ...save, bought: true }),
})

type FoundOffer = Offer | null | undefined

/**
 * The offer with the store’s own price, and a way to ask again. `undefined` while asking, `null` when there is none to
 * be had just now.
 */
export function useOffer(): [offer: FoundOffer, askAgain: () => void] {
  const [offer, setOffer] = useState<FoundOffer>(undefined)
  const [tries, setTries] = useState(1)
  useEffect(() => {
    let isWanted = true
    void shop.findOffer().then((found) => {
      if (isWanted)
        setOffer(found)
    })
    return () => {
      isWanted = false
    }
  }, [tries])

  function askAgain() {
    setOffer(undefined)
    setTries(tries + 1)
  }
  return [offer, askAgain]
}
