import type { EconomyState, Offer } from '@ld/skirting-board-gp-core'
import { formatCompact, formatNumber } from '@ld/utils/number/format-number'
import { useState } from 'react'
import { effectOf, fullLabel, milestoneLabel, UPGRADE_LABEL } from '@/lib/game/display'
import { BALANCE } from '@/lib/game/game'
import { CoinIcon, UpgradeIcon } from '@/lib/icons'

/**
 * One upgrade: what it is, what the next level does and its price. Bright when it can be bought. Until then a bar shows
 * how near it is, and a press shakes the price instead of doing nothing.
 */
export function UpgradeButton({ economy, offer, onBuy }: { economy: EconomyState, offer: Offer, onBuy: () => void }) {
  const { id, level, price, affordable } = offer
  const [refused, setRefused] = useState(0)
  const milestone = price === null ? null : milestoneLabel(BALANCE, id, level)
  const effect = price === null ? fullLabel(economy, BALANCE, id) : effectOf(economy, BALANCE, id)
  const progress = price === null ? 0 : Math.min(1, economy.coins / price)

  return (
    <button
      type="button"
      data-testid={`upgrade-${id}`}
      data-press
      aria-disabled={!affordable}
      aria-label={`${UPGRADE_LABEL[id]}, level ${level}. ${effect}.${price === null ? '' : ` ${formatNumber(price)} coins.`}`}
      onClick={() => affordable ? onBuy() : setRefused(count => count + 1)}
      className={`sb-unlock relative flex size-full min-w-0 flex-col justify-between overflow-hidden border-2 px-2 pb-2 pt-1.5 text-left ${affordable ? 'border-primary bg-base-300' : 'border-construction bg-base-100/90'}`}
    >
      <span className="flex items-center gap-1.5">
        <UpgradeIcon id={id} />
        <span className="min-w-0 flex-1 truncate text-lg font-bold leading-none -my-0.5 py-0.5">{UPGRADE_LABEL[id]}</span>
        {level > 0 ? <span className="sb-num text-xs text-base-content/80">{level}</span> : null}
      </span>
      <span className="truncate text-sm leading-tight text-base-content/80">{effect}</span>
      {price === null
        ? <span className="h-5" aria-hidden="true" />
        : (
            <span className="flex items-center justify-between gap-1">
              <span
                key={refused}
                className={`flex items-center gap-1 px-1 ${affordable ? 'bg-primary text-primary-content' : 'text-base-content/80'} ${refused > 0 ? 'sb-refused' : ''}`}
              >
                <CoinIcon className="size-4" />
                <span className="sb-num text-sm font-semibold">{formatCompact(price, { round: 'up' })}</span>
              </span>
              {milestone
                ? <span className={`whitespace-nowrap text-xs ${milestone.next ? 'font-bold text-secondary' : 'text-base-content/70'}`}>{milestone.text}</span>
                : null}
            </span>
          )}
      {price !== null && !affordable
        ? <span className="absolute bottom-0 left-0 h-1 bg-construction" style={{ width: `${progress * 100}%` }} aria-hidden="true" />
        : null}
    </button>
  )
}
