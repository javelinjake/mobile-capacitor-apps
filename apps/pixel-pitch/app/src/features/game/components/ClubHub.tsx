import type { GameResponse } from '@ld/pixel-pitch-core'
import { canBuy, dayIndex, nextCalendarDay } from '@ld/pixel-pitch-core'
import { useQueryClient } from '@tanstack/react-query'
import { Fragment, useCallback } from 'react'
import { Link } from 'react-router'
import { firstVisit, hubShows } from '../lib/hub-stage'
import { wasWatched } from '../lib/watched'
import { gameKeys } from '../queries/game.keys'
import { useFixtures, useGameConfig } from '../queries/use-game'
import { AccountGiftCard } from './AccountGift'
import { AlertsPrompt } from './AlertsPrompt'
import { CloudSavePrompt } from './CloudSavePrompt'
import { ConsentCard } from './ConsentCard'
import { HubTiles } from './HubTiles'
import { MatchHero } from './MatchHero'
import { NextUp } from './NextUp'
import { PlayNow } from './PlayNow'
import { QuestCard } from './QuestCard'
import { ReadyNow } from './ReadyNow'
import { ScreenHelpRow } from './ScreenHelp'
import { StadiumCard } from './StadiumCard'
import { StreakStrip } from './StreakStrip'
import { NewsCard } from './welcome/NewsCard'
import { YourRoad } from './YourRoad'

/**
 * The home screen, in the order a returning player wants it: the club news from while they were away, what there is
 * to play now (Big Chances, today's challenge), what the stadium earned, the next match (the biggest thing on screen),
 * the other things to do, and the last result. Each reward is collected where it is earned; there is no Claim all.
 */
export function ClubHub({ game }: { game: GameResponse }) {
  const client = useQueryClient()
  const config = useGameConfig()
  const fixtures = useFixtures(1)
  const last = fixtures.data?.[0]
  const unwatched = last ? !wasWatched(last) : false
  const { state } = game.club
  const starter = config.shop.products.find(product => product.kind === 'starter')
  // A new club's first day brings the screen in a step at a time (`hubShows`).
  const shows = hubShows(game, config)
  const first = firstVisit(game, config)

  const sync = useCallback(() => {
    void client.invalidateQueries({ queryKey: gameKeys.club() })
  }, [client])

  const signingCard = state.signings.pending > 0
    ? (
        <Link to="/signing" className="flex items-center justify-between gap-3 border-2 border-accent bg-base-100 p-3">
          <span className="min-w-0 flex-1 text-lg">{state.signings.pending === 1 ? 'A Star Signing is waiting: pick your player' : `${state.signings.pending} Star Signings are waiting`}</span>
          <span className="shrink-0 font-display text-xs whitespace-nowrap text-accent">Choose ›</span>
        </Link>
      )
    : null
  const starterOffer = starter && state.league.fixtureNo > 0 && shows('shop') && canBuy(state, starter, config, game.now)
    ? (
        <Link to="/shop?from=starter-banner" className="flex items-center justify-between gap-3 border-2 border-warning bg-base-100 p-3">
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="text-lg text-warning">Starter offer</span>
            <span className="text-muted">A Star player of your choice, 300 gems and 5,000 coins. Once only.</span>
          </span>
          <span className="shrink-0 font-display text-xs whitespace-nowrap">See offer ›</span>
        </Link>
      )
    : null
  const lastResult = last
    ? (
        <Link to={`/match/${last.no}`} className={`flex min-h-14 items-center gap-3 bg-base-100 px-3 py-2 ${unwatched ? 'shadow-[inset_0_0_0_3px_var(--color-primary)]' : 'shadow-[inset_0_0_0_2px_var(--color-slate)]'}`}>
          <span className={`w-7 py-0.5 text-center font-bold ${last.result === 'win' ? 'bg-success text-success-content' : last.result === 'loss' ? 'bg-error text-error-content' : 'bg-warning text-warning-content'}`} aria-label={last.result}>
            {last.result[0].toUpperCase()}
          </span>
          <span className="flex min-w-0 flex-1 flex-col">
            <span className={`text-sm ${unwatched ? 'text-primary' : 'text-muted'}`}>{unwatched ? 'New result · watch the match' : last.no === -1 ? 'First match' : last.no < 0 ? 'Last match: a friendly' : 'Last result · report'}</span>
            <span className="truncate">{`${last.goalsFor}–${last.goalsAgainst} v ${last.rival.name}`}</span>
          </span>
          <span className="text-muted" aria-hidden="true">›</span>
        </Link>
      )
    : null
  const readyNow = <ReadyNow game={game} toWatch={last && unwatched ? last.no : null} />
  const streak = nextCalendarDay(state.calendar, dayIndex(game.now, config)) !== null ? <StreakStrip game={game} compact /> : null
  const stadium = <StadiumCard game={game} />
  const match = <MatchHero game={game} onKickoff={sync} />
  const prompts = (
    <>
      <AlertsPrompt game={game} />
      <CloudSavePrompt game={game} />
      <ConsentCard />
    </>
  )

  if (first) {
    // A new club on the guided steps: the step first, the card it is about straight under it, then the match, so the
    // one thing to do is on the first screen. The rest follows, all still reachable.
    const focused = { match, streak, stadium }
    const rest = (['match', 'streak', 'stadium'] as const).filter(key => key !== first.focus)
    return (
      <div className="flex flex-col gap-3">
        <NewsCard game={game} />
        {signingCard}
        <AccountGiftCard game={game} />
        <QuestCard game={game} />
        {first.focus ? focused[first.focus] : null}
        {rest.map(key => <Fragment key={key}>{focused[key]}</Fragment>)}
        {readyNow}
        <PlayNow game={game} />
        <YourRoad game={game} />
        {starterOffer}
        {prompts}
        <HubTiles game={game} />
        {lastResult}
        <NextUp game={game} />
        <ScreenHelpRow id="club" label="How your club works" />
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-3">
      <NewsCard game={game} />
      {readyNow}
      {signingCard}
      <AccountGiftCard game={game} />
      <QuestCard game={game} />
      <PlayNow game={game} />
      <YourRoad game={game} />
      {streak}
      {starterOffer}
      {prompts}
      {stadium}
      {match}
      <HubTiles game={game} />
      {lastResult}
      <NextUp game={game} />

      <ScreenHelpRow id="club" label="How your club works" />
    </div>
  )
}
