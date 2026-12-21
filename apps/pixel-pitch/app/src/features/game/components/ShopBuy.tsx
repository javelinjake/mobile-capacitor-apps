import type { Product } from '@ld/pixel-pitch-core'
import type { ReactNode } from 'react'
import { RewardText } from './RewardText'

/** Shown when the store's prices could not be fetched, so the disabled Buy buttons have a reason and a way out. */
export function PricesFailed({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="flex items-center justify-between gap-2 border-2 border-warning bg-base-100 p-3" role="status">
      <span>Prices could not be loaded. Check your connection.</span>
      <button type="button" className="btn btn-outline min-h-11" onClick={onRetry}>Try again</button>
    </div>
  )
}

/** The rate of the cheapest gem pack, in gems per unit of its listed price. */
function gemsPerPrice(product: Product) {
  const price = Number(product.price.replace(/[^\d.]/g, ''))
  return price > 0 ? (product.rewards[0]?.amount ?? 0) / price : 0
}

/**
 * How many more gems per pound a pack gives than the smallest one, as a whole percentage, worked out from the config's
 * amounts and list prices so it changes when they do. Zero for the smallest pack and for any that is not better.
 */
function gemBonus(product: Product, packs: Product[]) {
  const smallest = [...packs].sort((a, b) => (a.rewards[0]?.amount ?? 0) - (b.rewards[0]?.amount ?? 0))[0]
  const base = smallest ? gemsPerPrice(smallest) : 0
  if (base === 0 || product.id === smallest?.id)
    return 0
  return Math.max(0, Math.floor((gemsPerPrice(product) / base - 1) * 100))
}

const TAG_TEXT = { popular: 'Most popular', best: 'Best value' } as const

/** The gem packs, each with its tag and its bonus over the smallest pack. */
export function GemPacks({ packs, buyButton }: { packs: Product[], buyButton: (product: Product) => ReactNode }) {
  return (
    <section className="flex flex-col gap-2" aria-label="Gems">
      <h2>Gems</h2>
      <div className="grid grid-cols-2 gap-2">
        {packs.map((product) => {
          const bonus = gemBonus(product, packs)
          return (
            <div key={product.id} className="flex flex-col gap-2 border-2 border-slate bg-base-100 p-3">
              <span className="flex flex-wrap items-center gap-1">
                <span>{product.title}</span>
                {product.tag ? <span className={`badge badge-sm ${product.tag === 'best' ? 'badge-accent' : 'badge-primary'}`}>{TAG_TEXT[product.tag]}</span> : null}
              </span>
              <span className="flex flex-col">
                {product.rewards[0] ? <RewardText reward={product.rewards[0]} /> : null}
                {bonus > 0 ? <span className="text-sm text-success">{`+${bonus}% more gems`}</span> : null}
              </span>
              {buyButton(product)}
            </div>
          )
        })}
      </div>
    </section>
  )
}
