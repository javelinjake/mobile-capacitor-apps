import type { ClubNews, GameResponse, Reward } from '@ld/pixel-pitch-core'
import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef } from 'react'
import { Link } from 'react-router'
import { play } from '@/lib/sound/sound'
import { telemetry } from '@/lib/telemetry/telemetry'
import { gameApi } from '../../api/game-api'
import { art } from '../../lib/art'
import { buildName } from '../../lib/grounds'
import { promotionWords } from '../../lib/league-names'
import { reportPromotion } from '../../lib/promoted'
import { wasWatched } from '../../lib/watched'
import { useGameAction } from '../../mutations/use-game-action'
import { gameKeys } from '../../queries/game.keys'
import { useFixtures, useGameConfig } from '../../queries/use-game'
import { Milestones } from '../full-time/Milestones'
import { RewardText } from '../RewardText'
import { WelcomeMatches } from './WelcomeMatches'

/** Adds up rewards of the same kind (and kit), for one line. */
function totalRewards(rewards: readonly Reward[]): Reward[] {
  const totals = new Map<string, Reward>()
  for (const reward of rewards) {
    const key = `${reward.kind}-${reward.id ?? ''}`
    const seen = totals.get(key)
    totals.set(key, seen ? { ...seen, amount: seen.amount + reward.amount } : reward)
  }
  return [...totals.values()]
}

function RewardLine({ rewards }: { rewards: readonly Reward[] }) {
  return (
    <span className="flex flex-wrap gap-x-3">
      {totalRewards(rewards).map(reward => <RewardText key={`${reward.kind}-${reward.id ?? ''}`} reward={reward} />)}
    </span>
  )
}

/**
 * What happened while the player was away, at the top of the club screen until they say they have seen it: the
 * return gift, promotions, the matches played (each opening its report), cup ties, the end of a season and Big
 * Chances banked. It lives on the club (`state.news`), so no later answer can lose it, and it is the same on every
 * device. What waits to be collected is in the stadium card below; this is only what has already happened.
 */
export function NewsCard({ game }: { game: GameResponse }) {
  const news = game.club.state.news
  return news ? <News key={news.since} game={game} news={news} /> : null
}

function News({ game, news }: { game: GameResponse, news: ClubNews }) {
  const config = useGameConfig()
  const client = useQueryClient()
  const fixtures = useFixtures(10)
  const { state } = game.club
  const seen = useGameAction(() => gameApi.markNewsSeen(news.at))
  // Gone at once: the server is told, and news that arrives meanwhile comes back with its answer.
  const dismiss = () => {
    client.setQueryData<GameResponse | null>(gameKeys.club(), current => current ? { ...current, club: { ...current.club, state: { ...current.club.state, news: null } } } : current)
    seen.mutate(undefined)
  }

  const { matches, promotions, cup, comeback, seasonEnd } = news
  const built = news.built ?? []
  const played = matches ? (fixtures.data ?? []).filter(fixture => fixture.no >= matches.fromNo && fixture.no <= matches.toNo) : []
  const toWatch = [...played].sort((a, b) => b.kickoffAt - a.kickoffAt).find(fixture => !wasWatched(fixture))
  const chances = state.chances.length
  const champion = promotions.some(promotion => promotion.champion)

  const shown = useRef(false)
  useEffect(() => {
    if (shown.current)
      return
    shown.current = true
    play(promotions.length > 0 ? 'promoted' : 'notification', 0.7)
    telemetry.track('welcome_back_shown', { awayHours: Math.round((news.at - news.since) / 3_600_000), gift: Boolean(comeback) })
    for (const promotion of promotions)
      reportPromotion(promotion.tier)
  }, [promotions, comeback, news.at, news.since])

  return (
    <section className="flex flex-col items-center gap-3 border-2 border-primary bg-base-100 p-4" aria-label="Club news">
      <img src={art('text/banner_welcome_back.png')} alt="Welcome back" className="pixel h-auto w-40" />

      {comeback
        ? (
            <div className="flex w-full flex-col gap-1 bg-raised p-3 shadow-[inset_0_0_0_3px_var(--color-warning)]" role="group" aria-label="Welcome-back gift">
              <span className="text-lg text-warning">{`${comeback.days} days away. A gift for coming back:`}</span>
              <RewardLine rewards={comeback.rewards} />
              <span className="text-sm text-muted">Already in your club.</span>
            </div>
          )
        : null}

      {promotions.length > 0
        ? (
            <div className="flex w-full flex-col gap-1" role="group" aria-label="Promotion">
              <span className="text-lg text-primary">{`${promotionWords(promotions.at(-1)!.tier, config, champion)}${promotions.length > 1 ? ` (${promotions.length} moves up)` : ''}`}</span>
              {champion ? <span className="text-sm text-success">Top of the table when you went up: the title rewards are in too.</span> : null}
              <RewardLine rewards={promotions.flatMap(promotion => promotion.rewards)} />
            </div>
          )
        : null}

      {matches ? <WelcomeMatches fixtures={played} chances={state.chances} event={matches} onOpen={dismiss} /> : null}

      <Milestones milestones={news.milestones ?? []} onOpen={dismiss} />

      {cup
        ? (
            <div className="flex w-full flex-col gap-1" role="group" aria-label="Cup">
              <span className="text-primary">{`${cup.cup}: ${cup.played} ${cup.played === 1 ? 'tie' : 'ties'} played for you, ${cup.won} won.`}</span>
              <span className="text-sm text-muted">{cup.status === 'won' ? 'You won the cup: the trophy is in the cabinet.' : cup.status === 'out' ? 'Knocked out. The next cup starts on Monday.' : 'Still in: today\'s tie is yours to play.'}</span>
            </div>
          )
        : null}

      {built.length > 0
        ? (
            <div className="flex w-full flex-col gap-1" role="group" aria-label="Built">
              <span className="text-primary">{built.length === 1 ? 'A build finished:' : 'Builds finished:'}</span>
              {built.map(done => <span key={`${done.kind}-${done.id}-${done.level}`} className="text-sm">{buildName(done, config)}</span>)}
            </div>
          )
        : null}

      {seasonEnd.length > 0
        ? (
            <div className="flex w-full flex-col gap-1" role="group" aria-label="Season end">
              <span className="text-primary">The season ended. Rewards you had reached but not claimed, now paid:</span>
              <RewardLine rewards={seasonEnd} />
            </div>
          )
        : null}

      {chances > 0
        ? (
            <div className="flex w-full flex-col gap-2">
              <Link to="/chances" onClick={dismiss} className="btn btn-accent min-h-12 w-full font-display text-xs">{chances === 1 ? 'Play the Big Chance' : `Play ${chances} Big Chances`}</Link>
              <span className="text-center text-sm text-muted">A draw or a one-goal loss leaves a Big Chance. Score it to move the result up.</span>
            </div>
          )
        : null}
      {toWatch
        ? <Link to={`/match/${toWatch.no}`} onClick={dismiss} className={`btn min-h-12 w-full ${chances > 0 ? 'btn-outline' : 'btn-primary font-display text-xs'}`}>{played.length === 1 ? 'Watch the match' : 'Watch the latest match'}</Link>
        : null}
      <button type="button" className={`btn min-h-11 w-full ${chances > 0 || toWatch ? 'btn-ghost' : 'btn-primary font-display text-xs'}`} onClick={dismiss}>Got it</button>
    </section>
  )
}
