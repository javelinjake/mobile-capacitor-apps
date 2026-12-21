import type { Product } from '@ld/pixel-pitch-core'
import { BottomSheet } from '@ld/mobile-ui'
import { useToast } from '@ld/ui'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { SocialSignInButtons } from '@/components/auth/SocialSignInButtons'
import { socialProviders } from '@/lib/auth/social'
import { telemetry } from '@/lib/telemetry/telemetry'
import { useAuthStore } from '@/stores/auth.store'
import { formatError } from '@/utils/format-error'
import { storeMode } from '../lib/store'
import { useBuy, useStorePrices } from '../mutations/use-store'

const MODE = storeMode()

// A guest is asked once per run of the app, not on every Buy: the point is that they know, not to nag them out of it.
let guestAsked = false

/**
 * The shop's Buy buttons, shared so one purchase at a time is in flight. A guest club lives only on this phone, so the
 * first real-money Buy explains that and offers a cloud save first; it never blocks the purchase. The playtest's
 * pretend purchases cost nothing and skip it (a mock build is never in `store` mode).
 */
export function useShopBuy() {
  const toast = useToast()
  const navigate = useNavigate()
  const guest = useAuthStore(state => state.user)?.isAnonymous ?? false
  const prices = useStorePrices()
  // Products paid for or asked for and not in the club yet: waiting for a parent's or the bank's approval, or paid and
  // still on the way to the server. A second tap would start a second purchase.
  const [waiting, setWaiting] = useState<Record<string, 'approval' | 'arriving'>>({})
  const wait = (productId: string, why: 'approval' | 'arriving' | null) => setWaiting(({ [productId]: _, ...others }) => (why ? { ...others, [productId]: why } : others))
  const buy = useBuy({ onLanded: productId => wait(productId, null) })
  const [asking, setAsking] = useState<Product | null>(null)

  // Offline, the query waits for a connection instead of failing, so a paused first load counts as failed too.
  const pricesFailed = MODE === 'store' && (prices.isError || (prices.isPending && prices.fetchStatus === 'paused'))
  const priceOf = (product: Product) => (MODE === 'store' ? prices.data?.get(product.id)?.price : product.price)

  const purchase = (product: Product) => buy.mutate(product.id, {
    onSuccess: (outcome) => {
      if (outcome === 'paid') {
        toast.push(`Thank you! ${product.title} is yours.`, 'success')
      }
      else if (outcome === 'confirming') {
        wait(product.id, 'arriving')
        toast.push('Payment received. It will reach your club in a moment.', 'info')
      }
      else if (outcome === 'pending') {
        wait(product.id, 'approval')
        toast.push('Waiting for approval. It will arrive when the purchase is approved.', 'info')
      }
    },
    onError: error => toast.push(formatError(error), 'error'),
  })

  const start = (product: Product) => {
    if (guest && MODE === 'store' && !guestAsked) {
      guestAsked = true
      setAsking(product)
      return
    }
    purchase(product)
  }

  const buyButton = (product: Product, label = 'Buy') => {
    const price = priceOf(product)
    const available = MODE !== 'unavailable' && price !== undefined
    const waitingFor = waiting[product.id]
    const isWaiting = waitingFor !== undefined
    const text = waitingFor === 'approval'
      ? 'Waiting for approval'
      : waitingFor === 'arriving'
        ? 'Arriving…'
        : price ? `${label} · ${price}` : MODE === 'store' && prices.isPending && !pricesFailed ? 'Loading price…' : label
    return (
      <button
        type="button"
        className="btn btn-primary min-h-11 font-display text-xs"
        aria-label={`${label} ${product.title}${price ? ` for ${price}` : ''}`}
        disabled={!available || buy.isPending || isWaiting}
        onClick={() => start(product)}
      >
        {text}
      </button>
    )
  }

  const sheet = (
    <BottomSheet open={asking !== null} title="Keep your purchases safe" onClose={() => setAsking(null)}>
      <div className="flex flex-col gap-3">
        <span>Purchases belong to this club, and this club lives only on this phone. A cloud save keeps them safe if the phone is lost or replaced.</span>
        {/* Signed in, the shop opens again under the account: the player buys from there, saved. */}
        <SocialSignInButtons from="shop" />
        <button
          type="button"
          className={`btn min-h-11 ${socialProviders().length > 0 ? 'btn-ghost' : 'btn-accent'}`}
          onClick={() => {
            setAsking(null)
            telemetry.track('cloud_save_started', { from: 'shop' })
            navigate('/register?link=1')
          }}
        >
          {socialProviders().length > 0 ? 'Save with email' : 'Save to the cloud first'}
        </button>
        <button
          type="button"
          className="btn btn-ghost min-h-11"
          onClick={() => {
            const product = asking
            setAsking(null)
            if (product)
              purchase(product)
          }}
        >
          Buy without saving
        </button>
      </div>
    </BottomSheet>
  )

  return { buyButton, sheet, pricesFailed, retryPrices: () => void prices.refetch() }
}
