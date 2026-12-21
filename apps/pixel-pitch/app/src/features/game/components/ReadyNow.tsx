import type { GameResponse } from '@ld/pixel-pitch-core'
import { gauntletOpen } from '@ld/pixel-pitch-core'
import { Link } from 'react-router'
import { useCupTies } from '../lib/cup-ties'
import { readyList, sessionProgress } from '../lib/ready-list'
import { useServerNow } from '../lib/server-clock'
import { useGauntletView } from '../lib/use-gauntlet-view'
import { useCatalogue, useGameConfig } from '../queries/use-game'

/**
 * "Ready now", under the news on the club screen: everything that can be done this second, one tap each, and a bar for
 * how much of it this visit has done. What has a countdown is in "Coming up" at the foot of the screen.
 */
export function ReadyNow({ game, toWatch }: { game: GameResponse, toWatch: number | null }) {
  const config = useGameConfig()
  const { data: catalogue } = useCatalogue()
  const now = useServerNow(game)
  const cups = useCupTies(game, now, config)
  const open = gauntletOpen(game.club.state.league.tier, config)
  const gauntlet = useGauntletView(game, { enabled: open, staleTime: 60_000 })
  const lines = readyList({ game, config, catalogue: catalogue ?? [], now, cups, toWatch, gauntlet: gauntlet.current })
  // Until the squad, the cups and (where it is open) this week's Gauntlet have loaded, a job missing from the list may
  // only be not loaded yet: it is not counted as done.
  const loading = !catalogue || cups === null || (open && !gauntlet.current)
  const progress = sessionProgress(lines, { club: game.club.id, now, loading })

  if (lines.length === 0 && progress.total === 0)
    return null

  return (
    <section className="flex flex-col gap-1.5" aria-label="Ready now">
      <div className="flex items-baseline justify-between gap-2">
        <span className="pp-label">Ready now</span>
        {progress.total > 0 ? <span className="text-sm text-muted tabular-nums">{`${progress.done} of ${progress.total} done`}</span> : null}
      </div>
      {progress.total > 0
        ? <progress className="progress h-1.5 w-full progress-success" value={progress.done} max={progress.total} aria-label="Done this visit" />
        : null}
      {lines.length > 0
        ? (
            <ul className="flex flex-col bg-base-100 py-1 shadow-[inset_0_0_0_2px_var(--color-primary)] [&>li+li]:border-t-2 [&>li+li]:border-slate">
              {lines.map(line => (
                <li key={line.key}>
                  <Link to={line.to} className="flex min-h-11 items-center justify-between gap-3 px-3">
                    <span className={`min-w-0 truncate ${line.standing ? 'text-accent' : ''}`}>{line.label}</span>
                    <span className="shrink-0 text-primary" aria-hidden="true">›</span>
                  </Link>
                </li>
              ))}
            </ul>
          )
        : <span className="text-sm text-muted">All caught up for now.</span>}
    </section>
  )
}
