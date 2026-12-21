import type { GameResponse } from '@ld/pixel-pitch-core'
import { FORMATIONS, leagueName, nextCupDayStart, tiesToday } from '@ld/pixel-pitch-core'
import { useToast } from '@ld/ui'
import { formatNumber } from '@ld/utils/number/format-number'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate } from 'react-router'
import { telemetry } from '@/lib/telemetry/telemetry'
import { formatError } from '@/utils/format-error'
import { gameApi } from '../../api/game-api'
import { ALL_COMERS_PAGE } from '../../lib/cup-watch'
import { useServerNow } from '../../lib/server-clock'
import { useGameAction } from '../../mutations/use-game-action'
import { gameKeys } from '../../queries/game.keys'
import { useGameConfig } from '../../queries/use-game'
import { RewardText } from '../RewardText'
import { NextTieIn } from './NextTieIn'

/**
 * The All-Comers Cup on the Cups tab, in brief: the week's rule, entering for the fee, last week's reward to claim,
 * and, once entered, the run so far and who is next, with the way into the cup's own page (the team, the opponent,
 * the ties and the board).
 */
export function AllComersCard({ game }: { game: GameResponse }) {
  const config = useGameConfig()
  const toast = useToast()
  const navigate = useNavigate()
  const client = useQueryClient()
  const view = useQuery({ queryKey: gameKeys.allComers(), queryFn: gameApi.readAllComers, staleTime: 30_000 })
  const refresh = () => void client.invalidateQueries({ queryKey: gameKeys.allComers() })
  const onError = (error: unknown) => toast.push(formatError(error), 'error')
  const enter = useGameAction(() => gameApi.enterAllComers())
  const claim = useGameAction((week: number) => gameApi.claimAllComers(week))
  const now = useServerNow(game)
  const { wins, losses, tiesPerDay } = config.cups.allComers

  if (view.isPending)
    return <section className="bg-base-100 p-3 text-muted shadow-[inset_0_0_0_2px_var(--color-slate)]" aria-label="All-Comers Cup">Loading the All-Comers Cup…</section>
  if (!view.data)
    return <section className="bg-base-100 p-3 text-muted shadow-[inset_0_0_0_2px_var(--color-slate)]" aria-label="All-Comers Cup">The All-Comers Cup needs a connection.</section>

  const { rule, run, fee, lastWeek, next } = view.data
  const entered = run !== null && game.club.state.allComers?.week === view.data.week
  const done = run !== null && (run.wins >= wins || run.losses >= losses)
  const left = run ? tiesPerDay - tiesToday(run, now, config) : 0

  return (
    <section className="flex flex-col gap-2 bg-base-100 p-3 shadow-[inset_0_0_0_2px_var(--color-accent)]" aria-label="All-Comers Cup" data-hint="all-comers">
      <div className="flex items-baseline justify-between gap-2">
        <span className="pp-label">All-Comers Cup</span>
        {run ? <span className="text-sm tabular-nums">{`${run.wins} W · ${run.losses} L`}</span> : null}
      </div>
      <section className="flex flex-col gap-0.5 bg-raised p-3" aria-label="This week's rule">
        <span className="font-display text-accent">{rule.name}</span>
        <span className="text-sm">{rule.text}</span>
      </section>

      {lastWeek
        ? (
            <section className="flex flex-col gap-1 bg-raised p-3" aria-label="Last week">
              <span>{`Last week: ${lastWeek.wins} wins.`}</span>
              <span className="flex flex-wrap gap-2">{lastWeek.reward.map(reward => <RewardText key={`${reward.kind}-${reward.amount}`} reward={reward} />)}</span>
              <button type="button" className="btn btn-primary min-h-11" disabled={claim.isPending} onClick={() => claim.mutate(lastWeek.week, { onError, onSuccess: refresh })}>Claim</button>
            </section>
          )
        : null}

      {!view.data.open
        ? <span className="text-muted">{`Opens in ${leagueName(config.cups.allComers.openTier, config)}.`}</span>
        : !entered
            ? (
                <>
                  <span className="text-sm text-muted">{`Against other players' cup teams. Play until ${losses} defeats or ${wins} wins, ${tiesPerDay} ties a day. Your league line-up is untouched.`}</span>
                  <button
                    type="button"
                    className="btn btn-accent min-h-12 font-display text-xs"
                    disabled={enter.isPending || game.club.state.coins < fee}
                    onClick={() => enter.mutate(undefined, {
                      onError,
                      onSuccess: () => {
                        telemetry.track('all_comers_entered', { rule: rule.id })
                        refresh()
                        navigate(ALL_COMERS_PAGE)
                      },
                    })}
                  >
                    {`Enter for ${fee.toLocaleString('en-GB')} coins`}
                  </button>
                </>
              )
            : (
                <>
                  {done
                    ? <span>{`Your run is over: ${run.wins} wins.${run.claimed ? '' : ' Claim your reward.'}`}</span>
                    : next
                      ? <span className="text-sm">{`Next: ${next.opponent.name} · ${FORMATIONS[next.opponent.formation].name} · strength ${formatNumber(next.opponent.rating, { decimals: 1, trim: true })}.${left > 0 ? ` ${left} ${left === 1 ? 'tie' : 'ties'} left today.` : ''}`}</span>
                      : left > 0 ? <span className="text-sm">{`${left} ${left === 1 ? 'tie' : 'ties'} left today.`}</span> : null}
                  {!done && left <= 0 ? <NextTieIn at={nextCupDayStart(now, config)} now={now} /> : null}
                  <Link to={ALL_COMERS_PAGE} className="btn btn-primary min-h-12 font-display text-xs">Go to the cup</Link>
                </>
              )}
    </section>
  )
}
