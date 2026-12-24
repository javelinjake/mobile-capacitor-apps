import type { GameResponse } from '@ld/pixel-pitch-core'
import { canBuy, kickoffIsFree } from '@ld/pixel-pitch-core'
import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useState } from 'react'
import { Link } from 'react-router'
import { firstVisit, hubShows } from '../lib/hub-stage'
import { gameKeys } from '../queries/game.keys'
import { useFixtures, useGameConfig } from '../queries/use-game'
import { AlertsPrompt } from './AlertsPrompt'
import { CloudSavePrompt } from './CloudSavePrompt'
import { ConsentCard } from './ConsentCard'
import { CollectCard } from './home/CollectCard'
import { TodoList } from './home/TodoList'
import { HubTiles } from './HubTiles'
import { MatchHero } from './MatchHero'
import { NextUp } from './NextUp'
import { QuestCard, QuestRow } from './QuestCard'
import { ScreenHelpRow } from './ScreenHelp'
import { StreakStrip } from './StreakStrip'
import { YourRoad } from './YourRoad'

function StarterOffer({ game }: { game: GameResponse }) {
  const config = useGameConfig()
  const { state } = game.club
  const starter = config.shop.products.find(product => product.kind === 'starter')
  if (!starter || state.league.fixtureNo <= 0 || !hubShows(game, config)('shop') || !canBuy(state, starter, config, game.now))
    return null
  return (
    <Link to="/shop?from=starter-banner" className="flex items-center justify-between gap-3 bg-base-100 p-3 shadow-[inset_0_0_0_2px_var(--color-slate)]">
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="font-semibold">Starter offer</span>
        <span className="text-sm text-muted">A Star player of your choice, 300 gems and 5,000 coins. Once only.</span>
      </span>
      <span className="shrink-0 text-accent" aria-hidden="true">See ›</span>
    </Link>
  )
}

/**
 * The questions the game has for the player, one at a time and never above what there is to do: alerts, saving the club,
 * usage data, and last the starter offer, which waits until the others have been answered. Each decides for itself
 * whether it is wanted; the first that is shows, and the rest stay out of the way.
 */
function Prompts({ game }: { game: GameResponse }) {
  return (
    <div className="empty:hidden [&>*:not(:first-child)]:hidden">
      <AlertsPrompt game={game} />
      <CloudSavePrompt game={game} />
      <ConsentCard />
      <StarterOffer game={game} />
    </div>
  )
}

/**
 * The home screen, one job to each part: what the club earned (one button, always first), the next match, and one list
 * of everything there is to do. Under them, quietly, the quest, one question at a time, the rest of the game and what
 * is coming. One button on the screen is filled yellow: Collect, or Kick off now while that is free.
 */
export function ClubHub({ game }: { game: GameResponse }) {
  const client = useQueryClient()
  const config = useGameConfig()
  const last = useFixtures(1).data?.[0]
  const first = firstVisit(game, config)
  // What happened while away keeps its place at the top for as long as this screen is open, seen or not.
  const [away, setAway] = useState(false)
  if (game.club.state.news !== null && !away)
    setAway(true)

  const sync = useCallback(() => {
    void client.invalidateQueries({ queryKey: gameKeys.club() })
  }, [client])

  const collect = <CollectCard key="collect" game={game} tone={kickoffIsFree(game.club.state, config) ? 'btn-accent' : 'btn-primary'} />
  const match = <MatchHero key="match" game={game} last={last} onKickoff={sync} />

  if (first) {
    // A new club on the guided steps: the step first, the card it is about straight under it, then the rest, so the
    // one thing to do is on the first screen. What happened while away comes before even that, once, after a gap.
    const streak = first.focus === 'streak'
    const rest = first.focus === 'stadium' ? [collect, match] : [match, collect]
    return (
      <div className="flex flex-col gap-3">
        {away ? collect : null}
        <QuestCard game={game} />
        {streak ? <StreakStrip game={game} compact /> : null}
        {away ? match : rest}
        <TodoList game={game} last={last} questCard streakCard={streak} />
        <YourRoad game={game} />
        <Prompts game={game} />
        <HubTiles game={game} />
        <NextUp game={game} />
        <ScreenHelpRow id="club" label="How your club works" />
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-3">
      {collect}
      {match}
      <TodoList game={game} last={last} />
      <QuestRow game={game} />
      <Prompts game={game} />
      <YourRoad game={game} />
      <HubTiles game={game} />
      <NextUp game={game} />
      <ScreenHelpRow id="club" label="How your club works" />
    </div>
  )
}
