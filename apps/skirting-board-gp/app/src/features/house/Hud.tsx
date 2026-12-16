import type { GameView } from '@/lib/game/session'
import { creditsPerMs, lapValue } from '@ld/skirting-board-gp-core'
import { formatCompact, formatNumber } from '@ld/utils/number/format-number'
import { Link } from 'react-router'
import { formatGap, formatLapTime, nextGate, nextLapMs, towerRows } from '@/lib/game/display'
import { BALANCE } from '@/lib/game/game'
import { CoinIcon, FlagIcon, GearIcon } from './icons'

const TOWER_ROWS = 5

/**
 * The top of the house screen, over the race: the leader's lap and the team's laps, the timing tower, the wallet with
 * what it earns a second, the goal bar and Settings. Touches between its panels reach the race underneath.
 */
export function Hud({ view, follow, onFollow }: { view: GameView, follow: number | null, onFollow: (slot: number | null) => void }) {
  const { economy, seen } = view.save
  const { run } = economy
  const rows = towerRows(economy, BALANCE, view.rates)
  const leader = rows[0]!
  const gate = nextGate(economy, BALANCE)
  const shown = rows.slice(0, TOWER_ROWS)
  const followed = rows.find(row => row.slot === follow)
  if (followed && followed.position > TOWER_ROWS)
    shown.push(followed)
  const perSecond = creditsPerMs(economy, BALANCE) * 1000
  // Shown from the first open until the first purchase: what a lap is worth and when the next one pays.
  const intro = !seen.includes('first-caption')
  const nextPaySeconds = Math.max(1, Math.ceil(nextLapMs(economy, BALANCE, view.rates) / 1000))

  return (
    <header className="pointer-events-none flex items-start justify-between gap-2 px-3 pt-[calc(var(--safe-top)+0.5rem)]" data-testid="hud">
      <div className="pointer-events-auto flex min-w-0 flex-col gap-1.5">
        <div className="flex items-center gap-2">
          <span className="text-base-content"><FlagIcon /></span>
          <div className="flex flex-col leading-none">
            <span className="sb-num text-2xl" aria-label={`Lap time ${formatLapTime(leader.lapMs)} seconds`}>{formatLapTime(leader.lapMs)}</span>
            <span className="sb-num mt-1 text-xs text-base-content/80" data-testid="team-laps">
              {gate ? `LAP ${formatNumber(run.laps)} / ${formatNumber(gate.target)}` : `LAP ${formatNumber(run.laps)}`}
            </span>
          </div>
        </div>
        {rows.length > 1
          ? (
              <ol className="sb-panel flex flex-col border-x-0 border-b-0 py-0.5" aria-label="Running order">
                {shown.map(row => (
                  <li key={row.slot}>
                    <button
                      type="button"
                      className="flex w-full items-center gap-2 px-1.5 py-0.5 text-left"
                      aria-pressed={follow === row.slot}
                      aria-label={`Position ${row.position}, car ${row.number}${follow === row.slot ? ', followed' : ''}`}
                      onClick={() => onFollow(follow === row.slot ? null : row.slot)}
                    >
                      <span className={`sb-num flex size-5 items-center justify-center border text-xs ${follow === row.slot || (follow === null && row.position === 1) ? 'border-primary bg-primary text-primary-content' : 'border-keyline'}`}>{row.position}</span>
                      <span className="sb-num w-9 text-sm">{`#${row.number}`}</span>
                      <span className="sb-num w-16 whitespace-nowrap text-right text-sm text-base-content/80">
                        {row.inPits ? 'PIT' : row.gapMs === null ? formatLapTime(row.lapMs) : formatGap(row.gapMs, row.lapMs)}
                      </span>
                    </button>
                  </li>
                ))}
              </ol>
            )
          : null}
      </div>

      <div className="pointer-events-auto flex w-[54%] max-w-60 flex-col gap-1.5">
        <div className="flex gap-1.5">
          <div className="sb-panel relative flex min-w-0 flex-1 items-center gap-1.5 px-2 py-1" data-testid="wallet">
            <CoinIcon />
            <div className="flex min-w-0 flex-col leading-tight">
              <span className="sb-num text-lg" aria-label={`${formatNumber(run.coins)} credits`}>{formatCompact(run.coins)}</span>
              <span className="sb-num text-xs text-secondary" aria-label={`${formatNumber(perSecond, { decimals: 1 })} credits a second`}>
                {`+${perSecond < 10 ? formatNumber(perSecond, { decimals: 1 }) : formatCompact(perSecond)}/s`}
              </span>
            </div>
            {view.payout
              ? <span key={view.payout.serial} className="sb-float sb-num pointer-events-none absolute right-2 top-1 text-sm text-primary" aria-hidden="true">{`+${formatCompact(view.payout.credits)}`}</span>
              : null}
          </div>
          <Link to="/settings" replace className="sb-panel flex size-12 shrink-0 items-center justify-center" aria-label="Settings">
            <GearIcon />
          </Link>
        </div>
        <div className="sb-panel flex flex-col gap-1 px-2 py-1.5" data-testid="goal">
          {gate
            ? (
                <>
                  <div className="flex items-baseline justify-between gap-2 text-sm">
                    <span className="truncate">{gate.id === 'moving_day' ? 'Moving Day' : `Unlock ${gate.label.toLowerCase()}`}</span>
                    <span className="sb-num shrink-0 text-xs text-base-content/80">{`${formatNumber(run.laps)}/${formatNumber(gate.target)} laps`}</span>
                  </div>
                  <div className="h-2 border border-keyline/60" role="progressbar" aria-label="Team laps to the next room" aria-valuemin={0} aria-valuemax={gate.target} aria-valuenow={Math.min(run.laps, gate.target)}>
                    <div className="h-full bg-secondary" style={{ width: `${Math.min(100, (run.laps / gate.target) * 100)}%` }} />
                  </div>
                </>
              )
            : <span className="text-sm">Every room in this house is open</span>}
        </div>
        {intro
          ? (
              <p className="sb-panel px-2 py-1 text-xs" data-testid="first-caption">
                {`Each lap earns ${lapValue(economy, BALANCE)} credits. ${run.laps === 0 ? 'First' : 'Next'} lap in ${nextPaySeconds} s`}
              </p>
            )
          : null}
      </div>
    </header>
  )
}
