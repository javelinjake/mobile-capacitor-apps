import type { EconomyState } from '@ld/skirting-board-gp-core'
import { creditsPerMs, jobsNow, movingOffer, placeOf, roomsReached, tapValue } from '@ld/skirting-board-gp-core'
import { formatCompact, formatNumber } from '@ld/utils/number/format-number'
import { Link } from 'react-router'
import { CoinIcon, GearIcon, TrophyIcon } from '@/lib/icons'

/** Blueprints that make moving worth a mark on the trophy: a handful, and at least as many again as there are. */
const WORTH_MOVING = 5

/**
 * The top of the screen: the coins, what a tap and a second bring in, Settings, and the season (then the tour) once
 * there is a race to run, with a mark when something in it is waiting. Touches elsewhere reach the race.
 */
export function Hud({ economy }: { economy: EconomyState }) {
  const { house, balance } = placeOf(economy)
  const perSecond = creditsPerMs(economy, balance) * 1000
  const moving = (movingOffer(economy, balance)?.earned ?? 0) >= Math.max(WORTH_MOVING, economy.blueprints)
  const done = jobsNow(economy).some(job => job.ready)
  const news = moving ? 'Moving house would pay off' : done ? 'A job is done' : null
  const name = house > 0 ? 'Tour' : 'Season'

  return (
    <header className="pointer-events-none relative flex flex-col items-center bg-linear-to-b from-base-100 via-base-100/80 to-transparent px-16 pb-3 pt-[calc(var(--safe-top)+0.5rem)]" data-testid="hud">
      <div className="flex items-center gap-2" data-testid="coins" role="img" aria-label={`${formatNumber(economy.coins)} coins`}>
        <CoinIcon className="size-8" />
        <span className="sb-num text-5xl font-semibold leading-none">{formatCompact(economy.coins)}</span>
      </div>
      <p className="sb-num mt-1 flex gap-3 whitespace-nowrap text-sm">
        <span>{`${formatCompact(tapValue(economy, balance))} a tap`}</span>
        <span className="text-secondary" data-testid="income">{`+${perSecond < 10 ? formatNumber(perSecond, { decimals: 1 }) : formatCompact(Math.floor(perSecond))}/s`}</span>
      </p>
      {house > 0 || roomsReached(economy, balance).length > 0
        ? (
            <Link to="/season" replace className="sb-unlock pointer-events-auto absolute left-2 top-[calc(var(--safe-top)+0.25rem)] flex size-12 items-center justify-center" aria-label={news ? `${name}. ${news}` : name} data-testid="season">
              <TrophyIcon />
              {news ? <span className="absolute right-1.5 top-1.5 size-3 rounded-full bg-primary" aria-hidden="true" /> : null}
            </Link>
          )
        : null}
      <Link to="/settings" replace className="pointer-events-auto absolute right-2 top-[calc(var(--safe-top)+0.25rem)] flex size-12 items-center justify-center" aria-label="Settings">
        <GearIcon />
      </Link>
    </header>
  )
}
