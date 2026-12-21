import type { AllComersTie, FormationId, GameResponse } from '@ld/pixel-pitch-core'
import { albumPower, allComersReplies, allComersSnapshot, allComersTieKey, cupStrength, FORMATIONS, nextCupDayStart, scoreLineup, tieFixture, tiesToday } from '@ld/pixel-pitch-core'
import { LoadingState, useToast } from '@ld/ui'
import { formatNumber, formatPercent, formatSignedDiff } from '@ld/utils/number/format-number'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useMemo } from 'react'
import { Link, useNavigate } from 'react-router'
import { telemetry } from '@/lib/telemetry/telemetry'
import { formatError } from '@/utils/format-error'
import { gameApi } from '../../api/game-api'
import { kitOf, squadCards } from '../../lib/club'
import { ALL_COMERS_PAGE, useCupWatch } from '../../lib/cup-watch'
import { useServerNow } from '../../lib/server-clock'
import { useGameAction } from '../../mutations/use-game-action'
import { gameKeys } from '../../queries/game.keys'
import { useCatalogue, useGameConfig } from '../../queries/use-game'
import { RewardText } from '../RewardText'
import { Crest } from '../sprites'
import { LineupPitch } from '../squad/LineupPitch'
import { NextTieIn } from './NextTieIn'

const tieWords = (tie: AllComersTie) => `${tie.goalsFor}–${tie.goalsAgainst}${tie.onRatings ? ', on ratings' : ''}`

/**
 * The All-Comers Cup on a page of its own, once entered: the week's rule; the cup team on the pitch (set for the whole
 * run, changed on its own page); who the next tie is against, drawn ahead of time, with the best formation to meet
 * them and one tap to use it; the tie itself, told as a match; the run so far, the rewards and the board.
 */
export function AllComersScreen({ game }: { game: GameResponse }) {
  const config = useGameConfig()
  const toast = useToast()
  const navigate = useNavigate()
  const client = useQueryClient()
  const { lookup } = useCatalogue()
  const show = useCupWatch(store => store.show)
  const view = useQuery({ queryKey: gameKeys.allComers(), queryFn: gameApi.readAllComers, staleTime: 30_000 })
  const refresh = () => void client.invalidateQueries({ queryKey: gameKeys.allComers() })
  const onError = (error: unknown) => toast.push(formatError(error), 'error')
  const play = useGameAction((round: number) => gameApi.playAllComers(round))
  const claim = useGameAction((week: number) => gameApi.claimAllComers(week))
  const applyReply = useGameAction((input: { formation: FormationId, lineup: Array<string | null> }) => gameApi.setAllComersLineup(input.formation, input.lineup))
  const now = useServerNow(game)
  const { state } = game.club
  const cup = state.allComers
  const squad = useMemo(() => squadCards(game, lookup, config), [game, lookup, config])
  const byId = useMemo(() => new Map(squad.map(entry => [entry.card.id, entry])), [squad])
  const ours = useMemo(() => allComersSnapshot({ state, cards: game.cards, players: lookup, config }), [state, game.cards, lookup, config])
  const next = view.data?.next ?? null
  const rule = view.data ? view.data.rule : null
  const replies = useMemo(() => (next && rule ? allComersReplies({ cards: game.cards, players: lookup, album: state.album, rule, opponent: next.opponent, config }) : []), [next, rule, game.cards, lookup, state.album, config])

  if (view.isPending)
    return <LoadingState message="Loading the All-Comers Cup…" />
  if (!view.data)
    return <span className="text-muted">The All-Comers Cup needs a connection.</span>

  const { run, rewards, board } = view.data
  const { wins, losses, tiesPerDay } = config.cups.allComers
  const entered = run !== null && cup?.week === view.data.week
  if (!entered || !cup || !ours) {
    return (
      <section className="flex flex-col gap-3 bg-base-100 p-3 shadow-[inset_0_0_0_2px_var(--color-slate)]" aria-label="All-Comers Cup">
        <span>Enter this week's All-Comers Cup from the Cups tab first.</span>
        <Link to="/league?tab=cups" className="btn btn-primary min-h-11">Back to the cups</Link>
      </section>
    )
  }

  const done = run.wins >= wins || run.losses >= losses
  const playedToday = tiesToday(run, now, config)
  const outToday = playedToday >= tiesPerDay
  const strength = cupStrength(ours, config)
  // Worked out from the numbers as shown (to one place), so "strength 82" against "88.6" reads "−6.6 weaker".
  const gap = next ? formatSignedDiff(next.opponent.rating, strength, { decimals: 1 }) : '0.0'
  const score = scoreLineup(cup.formation, ours.players, config, albumPower(state, config))
  const best = replies[0] ?? null
  const current = replies.find(reply => reply.formation === cup.formation) ?? null
  const bestIsCurrent = best !== null && best.formation === cup.formation && best.lineup.every((id, at) => id === cup.lineup[at])

  const playTie = () => play.mutate(run.ties.length + 1, {
    onError,
    onSuccess: (response) => {
      telemetry.track('all_comers_played', { result: response.tie.result, wins: response.run.wins })
      refresh()
      const over = response.run.wins >= wins || response.run.losses >= losses
      const won = response.tie.result === 'win'
      show({
        reportId: allComersTieKey(run.week, response.tie.round),
        fixture: tieFixture({ key: allComersTieKey(run.week, response.tie.round), ours, opponent: response.opponent, outcome: response.outcome, tier: state.league.tier, at: response.now }),
        label: `All-Comers Cup · tie ${response.tie.round}`,
        opponent: response.opponent,
        headline: `${won ? 'Won' : 'Lost'} ${tieWords(response.tie)}`,
        detail: over
          ? `Your run is over: ${response.run.wins} wins. Claim your reward on the cup page.`
          : `${response.run.wins} W · ${response.run.losses} L. Play until ${losses} defeats or ${wins} wins.`,
        rewards: [],
        next: { to: ALL_COMERS_PAGE, label: 'Back to the cup' },
      })
      navigate('/cup/tie')
    },
  })

  return (
    <div className="flex flex-col gap-3">
      <section className="flex flex-col gap-0.5 bg-raised p-3" aria-label="This week's rule">
        <div className="flex items-baseline justify-between gap-2">
          <span className="font-display text-accent">{view.data.rule.name}</span>
          <span className="tabular-nums">{`${run.wins} W · ${run.losses} L`}</span>
        </div>
        <span className="text-sm">{view.data.rule.text}</span>
        <span className="text-sm text-muted">{`Play until ${losses} defeats or ${wins} wins, ${tiesPerDay} ties a day.`}</span>
      </section>

      <section className="flex flex-col gap-2 bg-base-100 p-3 shadow-[inset_0_0_0_2px_var(--color-slate)]" aria-label="Your cup team">
        <div className="flex items-baseline justify-between gap-2">
          <span className="pp-label">Your cup team</span>
          <span className="text-sm text-muted">{`${FORMATIONS[cup.formation].name} · strength ${formatNumber(strength, { decimals: 1, trim: true })}`}</span>
        </div>
        <LineupPitch formation={cup.formation} lineup={cup.lineup} byId={byId} score={score} kit={kitOf(game)} onSlot={() => navigate('/cup/all-comers/lineup')} />
        <span className="text-sm text-muted">Set for the whole run. Your league line-up is untouched.</span>
        {done ? null : <Link to="/cup/all-comers/lineup" className="btn btn-outline min-h-11">Change the cup team</Link>}
      </section>

      {!done && next
        ? (
            <section className="flex flex-col gap-2 bg-base-100 p-3 shadow-[inset_0_0_0_3px_var(--color-accent)]" aria-label="Next opponent">
              <span className="pp-label">{`Tie ${next.round} · next opponent`}</span>
              <div className="flex items-center gap-3">
                {next.opponent.club ? <Crest crest={next.opponent.club.crest} kit={[next.opponent.club.kitPrimary, next.opponent.club.kitSecondary]} scale={2} /> : null}
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="font-display">{next.opponent.name}</span>
                  <span className="text-sm text-muted">{`${FORMATIONS[next.opponent.formation].name} · strength ${formatNumber(next.opponent.rating, { decimals: 1, trim: true })}`}</span>
                </div>
                <span className={`text-sm font-bold ${gap === '0.0' ? 'text-warning' : next.opponent.rating > strength ? 'text-error' : 'text-success'}`}>
                  {gap === '0.0' ? 'Even' : `${gap} ${next.opponent.rating > strength ? 'stronger' : 'weaker'}`}
                </span>
              </div>
              {next.opponent.names.some(Boolean)
                ? (
                    <ul className="grid grid-cols-1 gap-0.5 text-sm" aria-label="Their side">
                      {FORMATIONS[next.opponent.formation].roles.map((role, at) => (
                        <li key={`${role}-${String(at)}`} className="flex gap-2">
                          <span className="w-9 text-muted">{role}</span>
                          <span className="truncate">{next.opponent.names[at] ?? '—'}</span>
                        </li>
                      ))}
                    </ul>
                  )
                : null}
              {next.opponent.club ? <span className="text-sm text-muted">Another player's club, with its cup team as it was when drawn.</span> : <span className="text-sm text-muted">A computer side near your strength. If a club near your strength enters before you play, you meet them instead.</span>}

              {best && current
                ? (
                    <section className="flex flex-col gap-1.5 bg-raised p-2.5" aria-label="Tactics">
                      <span className="text-sm">
                        {`Your ${FORMATIONS[cup.formation].name}: ${formatPercent(current.through)} to go through.`}
                      </span>
                      {bestIsCurrent
                        ? (
                            <span className="text-sm text-success">{`That is your best reply to their ${FORMATIONS[next.opponent.formation].name}.`}</span>
                          )
                        : (
                            <>
                              <span className="text-sm text-success">{`Best reply to their ${FORMATIONS[next.opponent.formation].name}: ${FORMATIONS[best.formation].name}, ${formatPercent(best.through)}.`}</span>
                              <button
                                type="button"
                                className="btn btn-accent btn-sm min-h-11"
                                disabled={applyReply.isPending}
                                onClick={() => applyReply.mutate({ formation: best.formation, lineup: best.lineup }, { onError, onSuccess: () => toast.push(`Cup team: ${FORMATIONS[best.formation].name}, best picked.`, 'success') })}
                              >
                                {`Use ${FORMATIONS[best.formation].name}, best picked`}
                              </button>
                            </>
                          )}
                    </section>
                  )
                : null}
            </section>
          )
        : null}

      {done
        ? (
            <section className="flex flex-col gap-2 bg-raised p-3" aria-label="Run over">
              <span>{`Your run is over: ${run.wins} wins.`}</span>
              {!run.claimed
                ? (
                    <>
                      <span className="flex flex-wrap gap-2">{(rewards[Math.min(run.wins, rewards.length - 1)] ?? []).map(reward => <RewardText key={`${reward.kind}-${reward.amount}`} reward={reward} />)}</span>
                      <button type="button" className="btn btn-accent min-h-11" disabled={claim.isPending} onClick={() => claim.mutate(run.week, { onError, onSuccess: refresh })}>Claim your reward</button>
                    </>
                  )
                : <span className="text-sm text-muted">Reward claimed. A new cup next week.</span>}
            </section>
          )
        : outToday
          ? <NextTieIn at={nextCupDayStart(now, config)} now={now} />
          : (
              <button type="button" className="btn btn-primary min-h-12 font-display text-xs" disabled={play.isPending} onClick={playTie}>
                {`Play the next tie (${tiesPerDay - playedToday} left today)`}
              </button>
            )}

      {run.ties.length > 0
        ? (
            <ul className="flex flex-col gap-1" aria-label="All-Comers results">
              {run.ties.map(tie => (
                <li key={tie.round} className="flex min-h-11 items-center gap-2 bg-base-200 px-3 text-sm">
                  <span className={`w-6 text-center font-bold ${tie.result === 'win' ? 'text-success' : 'text-error'}`}>{tie.result === 'win' ? 'W' : 'L'}</span>
                  <span className="min-w-0 flex-1">{`v ${tie.opponent} · ${tie.rating}`}</span>
                  <span className="tabular-nums">{tieWords(tie)}</span>
                </li>
              ))}
            </ul>
          )
        : null}

      <details className="text-sm">
        <summary className="min-h-11 cursor-pointer py-2">Rewards by wins</summary>
        <ul className="flex flex-col gap-1">
          {rewards.map((reward, count) => reward.length > 0
            ? (
                <li key={`wins-${String(count)}`} className="flex flex-wrap items-center gap-2">
                  <span className="w-16 text-muted">{`${count} ${count === 1 ? 'win' : 'wins'}`}</span>
                  {reward.map(each => <RewardText key={`${each.kind}-${each.amount}`} reward={each} />)}
                </li>
              )
            : null)}
        </ul>
      </details>

      {board.length > 0
        ? (
            <ol className="flex flex-col gap-1" aria-label="All-Comers board">
              {board.slice(0, 10).map(row => (
                <li key={`${row.rank}-${row.clubName}`} className={`flex min-h-11 items-center gap-2 px-3 text-sm ${row.you ? 'bg-raised shadow-[inset_0_0_0_2px_var(--color-primary)]' : 'bg-base-200'}`}>
                  <span className="w-6 text-muted tabular-nums">{row.rank}</span>
                  <span className="min-w-0 flex-1 truncate">{row.clubName}</span>
                  <span className="tabular-nums">{`${row.wins}–${row.losses}`}</span>
                </li>
              ))}
            </ol>
          )
        : null}
    </div>
  )
}
