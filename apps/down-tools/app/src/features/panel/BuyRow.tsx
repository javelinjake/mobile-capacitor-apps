import type { ReactNode } from 'react'
import { formatNumber } from '@ld/utils/number/format-number'
import { useState } from 'react'
import { haptics } from '@/lib/feedback'
import { Picture } from '@/lib/pictures'
import { useHold } from './use-hold'

export interface BuyRowProps {
  id: string
  picture: string
  name: string
  /** Its level, when it has them. */
  level?: number
  line: ReactNode
  /** What the next press costs, in words, and how near it is, from 0 to 1. */
  price: string
  near: number
  canBuy: boolean
  /** As good as it gets. */
  full?: boolean
  /** Levels one press buys, when it is more than one. */
  count?: number
  /** How far it is to something good, from 0 to 1. */
  towards?: number
  /** Tries to buy it. Says whether it was bought. */
  onBuy: () => boolean
}

/** One thing to buy: what it is, what it does, and a key with the price on. The whole row is the button. */
export function BuyRow({ id, picture, name, level, line, price, near, canBuy, full = false, count = 1, towards, onBuy }: BuyRowProps) {
  const [refused, setRefused] = useState(0)
  const hold = useHold(() => {
    if (full || onBuy())
      return
    haptics.tick('light')
    setRefused(times => times + 1)
  })
  return (
    <li>
      <button
        type="button"
        data-press
        data-testid={`buy-${id}`}
        data-can-buy={canBuy}
        aria-disabled={!canBuy}
        className="flex h-[4.25rem] w-full touch-pan-y select-none items-center gap-2.5 rounded-2xl bg-base-200 py-1.5 pl-2 pr-1.5 text-left"
        {...hold}
      >
        <Picture name={picture} className={`size-12 ${level === 0 && !canBuy ? 'opacity-55' : ''}`} />
        <span className="min-w-0 flex-1">
          <span className="flex items-baseline gap-2">
            <span className="truncate text-xl font-extrabold leading-tight">{name}</span>
            {level ? <span className="dt-num shrink-0 text-base font-bold leading-tight text-secondary">{formatNumber(level)}</span> : null}
          </span>
          <span className="line-clamp-2 text-[0.9375rem] leading-tight text-base-content/80">{line}</span>
          {towards === undefined
            ? null
            : (
                <span className="mt-1 block h-1 overflow-hidden rounded-full bg-base-300" aria-hidden="true">
                  <span className="block h-full rounded-full bg-secondary" style={{ width: `${towards * 100}%` }} />
                </span>
              )}
        </span>
        <span key={refused} className={`flex h-full w-[5.75rem] shrink-0 flex-col items-center justify-center px-1 ${canBuy ? 'dt-key' : 'dt-key-off'} ${refused ? 'dt-refused' : ''}`}>
          {canBuy || full ? null : <span className="absolute inset-y-0 left-0 bg-secondary/30" style={{ width: `${Math.min(1, near) * 100}%` }} aria-hidden="true" />}
          <span className="dt-num relative text-lg font-extrabold leading-none">{full ? 'Done' : price}</span>
          {count > 1 ? <span className="dt-num relative mt-0.5 text-sm font-bold leading-none">{`for ${formatNumber(count)}`}</span> : null}
        </span>
      </button>
    </li>
  )
}
