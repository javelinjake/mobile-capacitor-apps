import type { ClubNews, GameResponse } from '@ld/pixel-pitch-core'
import { BottomSheet } from '@ld/mobile-ui'
import { idleToCollect, stadiumRate, withPrestige } from '@ld/pixel-pitch-core'
import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { play } from '@/lib/sound/sound'
import { telemetry } from '@/lib/telemetry/telemetry'
import { gameApi } from '../../api/game-api'
import { promotionWords } from '../../lib/league-names'
import { reportPromotion } from '../../lib/promoted'
import { rewardWords } from '../../lib/reward-words'
import { useServerNow } from '../../lib/server-clock'
import { countdownWords } from '../../lib/time-words'
import { useGameAction } from '../../mutations/use-game-action'
import { gameKeys } from '../../queries/game.keys'
import { useGameConfig } from '../../queries/use-game'
import { NewsDetail } from '../welcome/NewsDetail'
import { CollectButton } from './CollectButton'

const HOUR = 60 * 60 * 1000

/** How the stadium is filling: a bar, and when it stops earning. Opens the stadium page. */
function StadiumFill({ game }: { game: GameResponse }) {
  const config = useGameConfig()
  const now = useServerNow(game)
  const { state } = game.club
  const capHours = state.idle.hasPass ? config.stadium.capHoursWithPass : config.stadium.capHours
  const cap = withPrestige(Math.floor(stadiumRate(state.idle, config) * capHours), state.league.tier, config)
  const { coins } = idleToCollect(state, config, now)
  const fullAt = state.idle.stadiumCollectedAt + capHours * HOUR
  const full = now >= fullAt
  return (
    <Link to="/stadium" data-hint="stadium-link" className="flex min-h-14 min-w-0 flex-1 flex-col justify-center gap-1" aria-label="Your stadium: build the stands">
      <span className="flex items-baseline justify-between gap-2">
        <span className="font-bold">Stadium</span>
        <span className="text-muted" aria-hidden="true">›</span>
      </span>
      <span className="block h-2 bg-base-200" role="progressbar" aria-label="Stadium: how full" aria-valuenow={Math.min(coins, cap)} aria-valuemin={0} aria-valuemax={cap}>
        <span className={`block h-2 ${full ? 'bg-warning' : 'bg-primary'}`} style={{ width: `${Math.min(100, (coins / Math.max(1, cap)) * 100)}%` }} />
      </span>
      <span className="truncate text-sm text-muted tabular-nums">{full ? 'Full: not earning' : `Full in ${countdownWords(fullAt - now)}`}</span>
    </Link>
  )
}

/** The short card after a gap: how the matches went, the news that changes something, and See all for the rest. */
function WhileAway({ game, news, tone, onSeen, onClose }: { game: GameResponse, news: ClubNews, tone: string, onSeen: () => void, onClose: () => void }) {
  const config = useGameConfig()
  const now = useServerNow(game)
  const [all, setAll] = useState(false)
  const { matches, promotions, comeback, cup, seasonEnd } = news
  const { state } = game.club
  const { coinsWorth, tokensWorth } = idleToCollect(state, config, now)
  // Whether this card had something to collect when it opened: it keeps its Collect button then, and only a card with
  // nothing to take has a plain Got it.
  const [collects] = useState(coinsWorth || tokensWorth)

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
    <section className="flex flex-col gap-2 bg-base-100 p-3 shadow-[inset_0_0_0_2px_var(--color-slate)]" aria-label="While you were away">
      <div className="-my-1.5 flex items-center justify-between gap-2">
        <span className="pp-label">While you were away</span>
        <button type="button" className="flex min-h-11 items-center text-sm text-accent" onClick={() => setAll(true)}>See all ›</button>
      </div>
      {promotions.length > 0 ? <span className="text-lg text-primary">{promotionWords(promotions.at(-1)!.tier, config, promotions.some(promotion => promotion.champion))}</span> : null}
      {comeback ? <span className="text-warning">{`A gift for coming back: ${comeback.rewards.map(rewardWords).join(', ')}`}</span> : null}
      {cup?.status === 'won' ? <span className="text-primary">{`${cup.cup} won: the trophy is in the cabinet`}</span> : null}
      {matches
        ? (
            <span className="tabular-nums">
              {`${matches.played} ${matches.played === 1 ? 'match' : 'matches'}: `}
              <span className="text-success">{`${matches.won} W`}</span>
              {' · '}
              <span className="text-warning">{`${matches.drawn} D`}</span>
              {' · '}
              <span className="text-error">{`${matches.lost} L`}</span>
            </span>
          )
        : promotions.length === 0 && !comeback && cup?.status !== 'won'
          ? <span>{seasonEnd.length > 0 ? 'The season ended' : (news.built?.length ?? 0) > 0 ? 'A build finished' : 'Your club has news'}</span>
          : null}
      {collects
        ? <CollectButton game={game} tone={tone} wide onCollected={onSeen} />
        : <button type="button" className="btn btn-outline min-h-12 w-full" onClick={onClose}>Got it</button>}
      <BottomSheet
        open={all}
        title="While you were away"
        onClose={() => {
          setAll(false)
          onSeen()
        }}
      >
        <NewsDetail game={game} news={news} onOpen={onSeen} />
      </BottomSheet>
    </section>
  )
}

/**
 * The first thing on the club screen, always in the same place: what the club earned while the player was away, and the
 * one button that takes it. After a gap it says how the matches went as well; the rest of the news is behind See all.
 * The news lives on the club (`state.news`), so no later answer can lose it, and it is the same on every device.
 */
export function CollectCard({ game, tone = 'btn-primary' }: { game: GameResponse, tone?: string }) {
  const client = useQueryClient()
  const { news } = game.club.state
  // Seen news leaves the club at once, but the card stays while the player is on this screen: collecting from it must
  // not pull the screen from under the next tap.
  const [kept, setKept] = useState(news)
  if (news && news !== kept)
    setKept(news)
  const showing = news ?? kept
  const seen = useGameAction((at: number) => gameApi.markNewsSeen(at))
  // Gone at once: the server is told, and news that arrives meanwhile comes back with its answer.
  const markSeen = () => {
    if (!news)
      return
    client.setQueryData<GameResponse | null>(gameKeys.club(), current => current ? { ...current, club: { ...current.club, state: { ...current.club.state, news: null } } } : current)
    seen.mutate(news.at)
  }

  if (showing) {
    const close = () => {
      markSeen()
      setKept(null)
    }
    return <WhileAway key={showing.since} game={game} news={showing} tone={tone} onSeen={markSeen} onClose={close} />
  }
  return (
    <section className="flex items-center gap-3 bg-base-100 px-3 py-2 shadow-[inset_0_0_0_2px_var(--color-slate)]" aria-label="Collect">
      <StadiumFill game={game} />
      <CollectButton game={game} tone={tone} className="w-44 shrink-0" />
    </section>
  )
}
