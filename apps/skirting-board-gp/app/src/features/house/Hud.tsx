import type { EconomyState } from '@ld/skirting-board-gp-core'
import { creditsPerMs, tapValue } from '@ld/skirting-board-gp-core'
import { formatCompact, formatNumber } from '@ld/utils/number/format-number'
import { Link } from 'react-router'
import { BALANCE } from '@/lib/game/game'
import { CoinIcon, GearIcon } from './icons'

/** The top of the screen: the coins, what a tap and a second bring in, and Settings. Touches elsewhere reach the race. */
export function Hud({ economy }: { economy: EconomyState }) {
  const perSecond = creditsPerMs(economy, BALANCE) * 1000

  return (
    <header className="pointer-events-none relative flex flex-col items-center bg-linear-to-b from-base-100 via-base-100/80 to-transparent px-16 pb-3 pt-[calc(var(--safe-top)+0.5rem)]" data-testid="hud">
      <div className="flex items-center gap-2" data-testid="coins" role="img" aria-label={`${formatNumber(economy.coins)} coins`}>
        <CoinIcon className="size-8" />
        <span className="sb-num text-5xl font-semibold leading-none">{formatCompact(economy.coins)}</span>
      </div>
      <p className="sb-num mt-1 flex gap-3 whitespace-nowrap text-sm">
        <span>{`${formatCompact(tapValue(economy, BALANCE))} a tap`}</span>
        <span className="text-secondary" data-testid="income">{`+${perSecond < 10 ? formatNumber(perSecond, { decimals: 1 }) : formatCompact(Math.floor(perSecond))}/s`}</span>
      </p>
      <Link to="/settings" replace className="pointer-events-auto absolute right-2 top-[calc(var(--safe-top)+0.25rem)] flex size-12 items-center justify-center" aria-label="Settings">
        <GearIcon />
      </Link>
    </header>
  )
}
