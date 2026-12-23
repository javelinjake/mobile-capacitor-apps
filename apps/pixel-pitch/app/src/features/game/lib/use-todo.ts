import type { FixtureResult, GameResponse } from '@ld/pixel-pitch-core'
import { gauntletOpen } from '@ld/pixel-pitch-core'
import { useMemo } from 'react'
import { useHintSettings } from '@/hooks/use-hint-settings'
import { useAuthStore } from '@/stores/auth.store'
import { useCatalogue, useGameConfig } from '../queries/use-game'
import { useCrewJobs } from './crew-jobs'
import { useCupTies } from './cup-ties'
import { questNow } from './quests'
import { useServerNow } from './server-clock'
import { todoList } from './todo'
import { useGauntletView } from './use-gauntlet-view'
import { wasWatched } from './watched'

/** Whether a new account's welcome gift is there to open. */
export function useGiftWaiting(game: GameResponse) {
  const { onboarding } = useGameConfig()
  const signedUp = useAuthStore(state => Boolean(state.user) && !state.user!.isAnonymous)
  return signedUp && !game.club.state.accountBonusClaimed && onboarding.accountBonus.length > 0
}

/**
 * The club screen's To do list, from the club and the caches it needs. `ready` is false while the squad or the cups are
 * still loading, so an empty list is not taken for nothing to do. `questCard` and `streakCard` say that the quest or
 * the streak has a card of its own on screen, and so is not listed as well.
 */
export function useTodo(game: GameResponse, { last, questCard = false, streakCard = false }: { last?: FixtureResult, questCard?: boolean, streakCard?: boolean }) {
  const config = useGameConfig()
  const { data: catalogue } = useCatalogue()
  const now = useServerNow(game)
  const cups = useCupTies(game, now, config)
  const crew = useCrewJobs(game, config, now)
  const open = gauntletOpen(game.club.state.league.tier, config)
  const gauntlet = useGauntletView(game, { enabled: open, staleTime: 60_000 })
  const gift = useGiftWaiting(game)
  const hints = useHintSettings()
  const met = useMemo(() => (hints.off ? null : new Set(hints.tapped)), [hints])
  const toWatch = last && !wasWatched(last) ? { no: last.no, rival: last.rival.name } : null
  const todos = todoList({ game, config, catalogue: catalogue ?? [], now, cups, crew, toWatch, gauntlet: gauntlet.current, quest: questCard ? null : questNow(game, config), gift, streakCard, met })
  return { todos, ready: catalogue !== undefined && cups !== null }
}
