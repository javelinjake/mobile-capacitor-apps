import type { GameResponse } from '@ld/pixel-pitch-core'
import { challengeCabinet, challengePlayed } from '@ld/pixel-pitch-core'
import { Link } from 'react-router'
import { CABINETS } from '../lib/cabinets'
import { CHANCE_NAME } from '../lib/chances'
import { kickoffWords } from '../lib/crew-words'
import { hubShows } from '../lib/hub-stage'
import { useServerNow } from '../lib/server-clock'
import { useCrewStatus, useCrewSuper } from '../queries/use-crew'
import { useGameConfig } from '../queries/use-game'
import { ChanceStakes } from './ChanceStakes'

const cardClass = 'relative flex min-h-16 items-center gap-3 bg-base-100 p-3'

/** The crew's Super Computer when there is something to do: the week's arcade go, or a chest to open. */
function useSuperNow() {
  const status = useCrewStatus()
  const inCrew = Boolean(status.data?.crew)
  const view = useCrewSuper(inCrew).data
  if (!inCrew || !view)
    return null
  if (view.current.claim === 'ready' || view.previous?.claim === 'ready')
    return { kind: 'chest' as const, week: view.current }
  return view.current.canGo ? { kind: 'go' as const, week: view.current } : null
}

/**
 * The things to play right now, at the top of the club screen so they are never lost: the Big Chances banked from
 * missed matches (with what the first one would do), today's challenge while it is unplayed, and the crew's Super
 * Computer go or chest. Nothing when none of them.
 */
export function PlayNow({ game }: { game: GameResponse }) {
  const config = useGameConfig()
  const now = useServerNow(game)
  const superNow = useSuperNow()
  const { state } = game.club
  const first = state.chances[0]
  // Today's challenge comes in at its Getting started step on a new club's first day.
  const challengeReady = !challengePlayed(state, now, config) && hubShows(game, config)('challenge')
  if (!first && !challengeReady && !superNow)
    return null
  const superGame = superNow ? CABINETS.find(entry => entry.cabinet === superNow.week.cabinet) : undefined

  const challengeGame = CABINETS.find(entry => entry.cabinet === challengeCabinet(now, config))
  return (
    <section className="flex flex-col gap-2" aria-label="Play now">
      <span className="pp-label">Play now</span>
      {first
        ? (
            <Link to="/chances" data-hint="chances-link" className={`${cardClass} shadow-[inset_0_0_0_3px_var(--color-accent)]`}>
              <span className="flex min-w-0 flex-1 flex-col gap-1.5">
                <span className="font-bold text-accent">
                  {state.chances.length === 1 ? 'Big Chance' : `${state.chances.length} Big Chances`}
                  <span className="font-normal text-muted">{` · ${CHANCE_NAME[first.kind].toLowerCase()} first`}</span>
                </span>
                <ChanceStakes chance={first} state={state} size="small" />
              </span>
              <span className="btn btn-accent min-h-11 shrink-0 px-4 font-display text-xs" aria-hidden="true">Play</span>
            </Link>
          )
        : null}
      {superNow
        ? (
            <Link to={superNow.kind === 'go' ? '/crew/super/play' : '/league?view=crew'} className={`${cardClass} shadow-[inset_0_0_0_3px_var(--color-accent)]`}>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="font-bold text-accent">{superNow.kind === 'go' ? `Super Computer ${superNow.week.markName}` : 'Super Computer chest'}</span>
                <span className="text-sm text-muted">{superNow.kind === 'go' ? `Your ${superGame?.name ?? 'arcade'} go for ${kickoffWords(superNow.week.kickoffAt)}` : 'Your crew beat it: your chest is waiting'}</span>
              </span>
              <span className="btn btn-accent min-h-11 shrink-0 px-4 font-display text-xs" aria-hidden="true">{superNow.kind === 'go' ? 'Play' : 'Open'}</span>
            </Link>
          )
        : null}
      {challengeReady
        ? (
            <Link to="/challenge" className={`${cardClass} shadow-[inset_0_0_0_3px_var(--color-warning)]`}>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="font-bold text-warning">Daily challenge</span>
                <span className="text-sm text-muted">{`${challengeGame?.name ?? 'Today\'s game'} · one go, on the leaderboard`}</span>
              </span>
              <span className="btn btn-warning min-h-11 shrink-0 px-4 font-display text-xs" aria-hidden="true">Play</span>
            </Link>
          )
        : null}
    </section>
  )
}
