import type { GameConfig, GameResponse, Player } from '@ld/pixel-pitch-core'
import { collapseDuplicates, DEFAULT_CONFIG, FOOTBALLERS, parseConfig, upgradeState, withTeams } from '@ld/pixel-pitch-core'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useMemo } from 'react'
import { gameApi } from '../api/game-api'
import { gameKeys } from './game.keys'
import { takeAnswer } from './write-club'

/**
 * The club, caught up to now. Kept in the persisted cache, so the last known club shows at once (and offline) while
 * a fresh sync runs. `null` means no club yet: onboarding. The sync's answer goes through `takeAnswer`, as every
 * action's does: an answer older than the club an action has since written is not kept, and matches it played refresh
 * the results.
 */
export function useClub() {
  const client = useQueryClient()
  return useQuery<GameResponse | null>({
    queryKey: gameKeys.club(),
    queryFn: async () => takeAnswer(client, await gameApi.sync()),
    staleTime: 30_000,
    select: upgradeCached,
  })
}

const footballers = new Map(FOOTBALLERS.map(player => [player.id, player]))

/**
 * The club in the persisted cache can be from an older version of the app, without fields added since: it is shown
 * at once on opening, before the sync answers. It goes through `upgradeState`, as the server does with a saved club,
 * so a screen never reads a field that is not there, and its squad is folded to one card per footballer
 * (`collapseDuplicates`), as the server does with a squad from before copies stacked.
 */
function upgradeCached(game: GameResponse | null): GameResponse | null {
  if (!game)
    return game
  const upgraded = upgradeState(game.club.state, DEFAULT_CONFIG)
  const current = game.cards.every(card => typeof card.copies === 'number')
  const squad = collapseDuplicates({ cards: game.cards, lineup: upgraded.lineup, formation: upgraded.formation, players: id => footballers.get(id), config: DEFAULT_CONFIG })
  if (upgraded === game.club.state && current && !squad.changed)
    return game
  const state = squad.changed ? { ...upgraded, lineup: squad.lineup } : upgraded
  return { ...game, cards: squad.cards, club: { ...game.club, state } }
}

export function useCatalogue() {
  const config = useGameConfig()
  const query = useQuery<Player[]>({ queryKey: gameKeys.catalogue(), queryFn: gameApi.readCatalogue, staleTime: 60 * 60_000 })
  // Each player's album team, worked out as the server does, so chemistry here matches the match engine's.
  const data = useMemo(() => (query.data ? withTeams(query.data, config) : undefined), [query.data, config])
  const lookup = useMemo(() => {
    const byId = new Map((data ?? []).map(player => [player.id, player]))
    return (id: string) => byId.get(id)
  }, [data])
  return { ...query, data, lookup }
}

/** The live config, or the built-in defaults until it arrives. */
/**
 * The game's numbers. The answer is kept in the persisted cache, so after an update the first one seen can be from
 * the old version, without settings added since. It goes through the schema again here, which fills those with their
 * defaults, so a new game never reads a number that is not there.
 */
export function useGameConfig(): GameConfig {
  const query = useQuery<GameConfig>({ queryKey: gameKeys.config(), queryFn: gameApi.readConfig, staleTime: 10 * 60_000 })
  return useMemo(() => {
    if (!query.data)
      return DEFAULT_CONFIG
    try {
      return parseConfig(query.data)
    }
    catch {
      return DEFAULT_CONFIG
    }
  }, [query.data])
}

export function useFixtures(limit = 10) {
  return useQuery({ queryKey: [...gameKeys.fixtures(), limit], queryFn: () => gameApi.readFixtures(limit) })
}
