import type { CupTie, GameResponse, TiePlayed } from '@ld/pixel-pitch-core'
import { cupTieKey, cupView, lineupForMatch, nextCupDayStart, tieFixture } from '@ld/pixel-pitch-core'
import { useToast } from '@ld/ui'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { telemetry } from '@/lib/telemetry/telemetry'
import { formatError } from '@/utils/format-error'
import { gameApi } from '../../api/game-api'
import { useCupWatch } from '../../lib/cup-watch'
import { useServerNow } from '../../lib/server-clock'
import { useGameAction } from '../../mutations/use-game-action'
import { useCatalogue, useGameConfig } from '../../queries/use-game'
import { RewardText } from '../RewardText'
import { AllComersCard } from './AllComersCard'
import { NextTieIn } from './NextTieIn'

const DAY = 24 * 60 * 60 * 1000
/** A cup day (days since 1970 in UK time) as a date. */
const dateOf = (day: number) => new Date(day * DAY + 12 * 60 * 60 * 1000).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short', timeZone: 'UTC' })

/** "2–1", with the shoot-out after a level game. */
function tieScore(tie: Pick<CupTie, 'goalsFor' | 'goalsAgainst' | 'shootout'>) {
  const score = `${tie.goalsFor}–${tie.goalsAgainst}`
  if (tie.shootout === 'ratings')
    return `${score}, on ratings`
  return tie.shootout ? `${score} (${tie.shootout.for}–${tie.shootout.against} pens)` : score
}

/**
 * The level cup: one tie a day against a computer side a little stronger each round, a shoot-out the player takes
 * after a level game, and the ties they miss played for them at the end of the day. Play the tie tells it as a match
 * (`/cup/tie`), as a league match is told; a level game goes on to the shoot-out from there.
 */
export function CupsTab({ game }: { game: GameResponse }) {
  const config = useGameConfig()
  const toast = useToast()
  const play = useGameAction(() => gameApi.playCupTie())
  const skip = useGameAction(() => gameApi.skipShootout())
  const [played, setPlayed] = useState<TiePlayed | null>(null)
  const navigate = useNavigate()
  const { lookup } = useCatalogue()
  const show = useCupWatch(store => store.show)
  const now = useServerNow(game)
  const view = cupView(game.club.state, game.now, config)
  const { run, cup, today, next } = view
  const onError = (error: unknown) => toast.push(formatError(error), 'error')

  return (
    <div className="flex flex-col gap-3">
      {run && cup
        ? (
            <section className="flex flex-col gap-2 bg-base-100 p-3 shadow-[inset_0_0_0_2px_var(--color-slate)]" aria-label={cup.name}>
              <div className="flex items-baseline justify-between gap-2">
                <span className="pp-label">{cup.name}</span>
                <span className="text-sm text-muted">
                  {run.status === 'won' ? 'Winners' : run.status === 'out' ? `Out in round ${run.ties.length}` : `Round ${run.ties.length + 1} of ${view.rounds}`}
                </span>
              </div>

              {played
                ? (
                    <section className="flex flex-col gap-1 bg-raised p-3" aria-label="Tie result">
                      <span className="font-display text-lg tabular-nums">{`${game.club.name} ${played.outcome.goalsFor}–${played.outcome.goalsAgainst} ${played.opponent.name}`}</span>
                      <span>{played.tie ? (played.tie.result === 'win' ? `Through to ${played.round >= view.rounds ? 'glory: cup winners!' : `round ${played.round + 1}, tomorrow`}` : 'Knocked out.') : 'Level at full time: it goes to penalties.'}</span>
                      {played.rewards.length > 0 ? <span className="flex flex-wrap gap-2">{played.rewards.map(reward => <RewardText key={`${reward.kind}-${reward.amount}`} reward={reward} />)}</span> : null}
                    </section>
                  )
                : null}

              {today && !played
                ? (
                    <section className="flex flex-col gap-2 bg-raised p-3" aria-label="Today's tie">
                      <span className="text-sm text-muted">{`Today · round ${today.round}`}</span>
                      <span className="font-display">{`${today.opponent.name} · ${today.opponent.rating}`}</span>
                      {today.opponent.club ? <span className="text-sm text-muted">Another player's club, with the line-up it had when the cup began.</span> : null}
                      {today.shootout
                        ? (
                            <>
                              <span>{`Level at ${today.shootout.goalsFor}–${today.shootout.goalsAgainst}: penalties. Take five, then save five.`}</span>
                              {today.shootout.started && game.club.state.ticket?.kind !== 'shootout'
                                ? <span className="text-sm text-muted">You started the shoot-out and left it, so it is settled on ratings.</span>
                                : <Link to="/cup/shootout" className="btn btn-accent min-h-12 font-display text-xs">{today.shootout.started ? 'Back to the shoot-out' : 'Take the shoot-out'}</Link>}
                              <button type="button" className="btn btn-ghost min-h-11" disabled={skip.isPending} onClick={() => skip.mutate(undefined, { onError, onSuccess: response => toast.push(response.tie.result === 'win' ? 'Through on ratings.' : 'Out on ratings.', response.tie.result === 'win' ? 'success' : 'info') })}>
                                Settle it on ratings
                              </button>
                            </>
                          )
                        : (
                            <button
                              type="button"
                              className="btn btn-primary min-h-12 font-display text-xs"
                              data-hint="cup-play"
                              disabled={play.isPending}
                              onClick={() => play.mutate(undefined, {
                                onError,
                                onSuccess: (response) => {
                                  telemetry.track('cup_tie_played', { cup: cup.id, round: response.round, result: response.tie?.result ?? 'level' })
                                  setPlayed(response)
                                  // Told as a match: the side as it played (the league line-up), theirs as drawn.
                                  const { state } = game.club
                                  const lineup = lineupForMatch(state, game.cards, lookup, config)
                                  const ours = { formation: lineup.formation, players: [...lineup.players], names: [...(lineup.names ?? [])], bonus: lineup.bonus ?? 0 }
                                  const opponent = { name: response.opponent.name, rating: response.opponent.rating, formation: response.opponent.lineup.formation, names: response.opponent.lineup.names, ...(response.opponent.club ? { club: response.opponent.club } : {}) }
                                  const last = response.round >= view.rounds
                                  show({
                                    reportId: cupTieKey(run, response.round),
                                    fixture: tieFixture({ key: cupTieKey(run, response.round), ours, opponent, outcome: response.outcome, tier: state.league.tier, at: response.now }),
                                    label: `${cup.name} · round ${response.round}`,
                                    opponent,
                                    headline: !response.tie ? 'Level at full time: penalties' : response.tie.result === 'win' ? (last ? 'Cup winners!' : `Through to round ${response.round + 1}`) : 'Knocked out',
                                    detail: !response.tie ? 'Take five, then save five.' : response.tie.result === 'win' && !last ? 'The next tie is tomorrow.' : undefined,
                                    rewards: response.rewards,
                                    next: response.tie ? { to: '/league?tab=cups', label: 'Back to the cups' } : { to: '/cup/shootout', label: 'Take the shoot-out' },
                                  })
                                  navigate('/cup/tie')
                                },
                              })}
                            >
                              Play the tie
                            </button>
                          )}
                      <span className="text-sm text-muted">
                        {`Winning it pays ${(cup.roundCoins * today.round).toLocaleString('en-GB')} coins${today.round >= view.rounds ? ', and the winner\'s prize' : ''}. ${today.shootout ? 'Left today, it is settled on ratings tonight.' : 'Not played today, it is played for you tonight.'}`}
                      </span>
                    </section>
                  )
                : null}

              {played && !played.tie ? <Link to="/cup/shootout" className="btn btn-accent min-h-12 font-display text-xs">Take the shoot-out</Link> : null}

              {run.ties.length > 0
                ? (
                    <ul className="flex flex-col gap-1" aria-label="Results">
                      {run.ties.map(tie => (
                        <li key={tie.round} className="flex min-h-11 items-center gap-2 bg-base-200 px-3 text-sm">
                          <span className={`w-6 text-center font-bold ${tie.result === 'win' ? 'text-success' : 'text-error'}`}>{tie.result === 'win' ? 'W' : 'L'}</span>
                          <span className="min-w-0 flex-1">{`R${tie.round} v ${tie.opponent}`}</span>
                          <span className="tabular-nums">{tieScore(tie)}</span>
                          {tie.auto ? <span className="text-xs text-muted">auto</span> : null}
                        </li>
                      ))}
                    </ul>
                  )
                : null}

              {run.status === 'playing' && !today ? <NextTieIn at={nextCupDayStart(now, config)} now={now} /> : null}
              <span className="flex flex-wrap items-center gap-x-2 text-sm">
                <span className="text-muted">Winning the final pays</span>
                {cup.winner.map(reward => <RewardText key={`${reward.kind}-${reward.amount}`} reward={reward} />)}
                <span className="text-muted">and a trophy.</span>
              </span>
            </section>
          )
        : null}

      {next
        ? (
            <section className="flex flex-col gap-1 bg-base-100 p-3 shadow-[inset_0_0_0_2px_var(--color-slate)]" aria-label="Next cup">
              <span className="pp-label">{`Next: ${next.cup.name}`}</span>
              <span>{`${next.cup.weekly ? 'Starts' : 'Kicks off'} ${dateOf(next.day)}. ${next.cup.rounds} rounds, one tie a day.`}</span>
            </section>
          )
        : null}

      {!run && !next ? <span className="text-muted">Your first cup starts tomorrow.</span> : null}

      <AllComersCard game={game} />

      <section className="flex flex-col gap-1 bg-base-100 p-3 text-sm shadow-[inset_0_0_0_2px_var(--color-slate)]" aria-label="How cups work">
        <span className="pp-label">How cups work</span>
        <span>{`Each league level has a cup: ${config.cups.levels.map(entry => `the ${entry.name}${entry.weekly ? '' : ' (once)'}`).join(', ')}. Weekly cups start on Monday. One tie a day, each side a little stronger: other players' clubs where there are some near your strength, computer sides where not. Skills count, as in crew games.`}</span>
        <span>A level game goes to penalties you take yourself: five kicks, then five saves. Still level, the stronger side goes through.</span>
      </section>
    </div>
  )
}
