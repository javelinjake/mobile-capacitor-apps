import type { GameConfig, GameResponse } from '@ld/pixel-pitch-core'
import type { QueryClient } from '@tanstack/react-query'
import { telemetry } from '@/lib/telemetry/telemetry'
import { gameKeys } from './game.keys'

/**
 * Which club to keep, the cached one or an answer just in. Answers can arrive out of order (a poll sent before an
 * action and answered after it), and the club's `version` goes up with every save, so an answer for the same club with
 * a lower version is older: its club is dropped. What is kept is the cached club at the answer's server time (the
 * clock is measured from when an answer arrives, so the time must be the one that just came), without the matches and
 * news the cached answer already brought. Another club (a different account) or no club always wins.
 */
export function newerClub(cached: GameResponse | null | undefined, incoming: GameResponse | null): GameResponse | null {
  if (!cached || !incoming || cached.club.id !== incoming.club.id || incoming.club.version >= cached.club.version)
    return incoming
  return { club: cached.club, cards: cached.cards, fixtures: [], events: [], now: Math.max(cached.now, incoming.now), configVersion: Math.max(cached.configVersion, incoming.configVersion) }
}

/**
 * Whether an answer was made with a newer config than the cached one. Only newer: the api keeps its config for a short
 * while, so an answer can carry an older version than the config just read, and asking again then would go round.
 */
export function configBehind(cached: Pick<GameConfig, 'version'> | null | undefined, incoming: Pick<GameResponse, 'configVersion'> | null) {
  return Boolean(cached && incoming && incoming.configVersion > cached.version)
}

/**
 * What every game answer does besides the club: the results list is read again when it played or changed matches,
 * and the game's numbers when it was made with a newer config. Returns the club to keep.
 */
export function takeAnswer(client: QueryClient, incoming: GameResponse | null): GameResponse | null {
  const previous = client.getQueryData<GameResponse | null>(gameKeys.club())
  if (incoming && previous && incoming.club.id === previous.club.id && incoming.club.version > previous.club.version) {
    const count = (incoming.club.state.projects?.done.length ?? 0) - (previous.club.state.projects?.done.length ?? 0)
    if (count > 0)
      telemetry.track('project_completed', { count })
  }
  const played = Boolean(incoming && (incoming.fixtures.length > 0 || (incoming.changedFixtures?.length ?? 0) > 0))
  if (played)
    void client.invalidateQueries({ queryKey: gameKeys.fixtures() })
  // Saved reports: read again on screen when the answer changed one (a match played or changed, a moment played or
  // let go), and marked stale after any other, for the next screen that shows one.
  if (incoming)
    void client.invalidateQueries({ queryKey: gameKeys.reports(), refetchType: played || incoming.reportsChanged ? 'active' : 'none' })
  if (configBehind(client.getQueryData<GameConfig>(gameKeys.config()), incoming))
    void client.invalidateQueries({ queryKey: gameKeys.config() })
  return newerClub(client.getQueryData<GameResponse | null>(gameKeys.club()), incoming)
}

/**
 * The one way a game answer reaches the cached club: actions, purchases, ads and polls. The club query's own sync goes
 * through `takeAnswer` and returns the club kept. An older answer never overwrites a newer club.
 */
export function writeClub(client: QueryClient, incoming: GameResponse | null) {
  const kept = takeAnswer(client, incoming)
  client.setQueryData(gameKeys.club(), kept)
  return kept
}
