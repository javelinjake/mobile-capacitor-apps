import type { GameConfig, GameResponse, SuperView } from '@ld/pixel-pitch-core'
import { crewsUnlocked } from '@ld/pixel-pitch-core'
import { useCrewClash, useCrewStatus, useCrewSuper, useCrewWaiting } from '../queries/use-crew'

export type CrewSuperWeek = SuperView['current']

/**
 * What waits for a player in a crew: this week's Super Computer go, an arcade-day go in the Clash, a chest to open.
 * Asked about only once crews are open and the player is in one.
 */
export function useCrewJobs(game: GameResponse | null | undefined, config: GameConfig, now: number) {
  const status = useCrewStatus()
  const inCrew = Boolean(game && crewsUnlocked(game.club.state.league.tier, config) && status.data?.crew)
  const superWeek = useCrewSuper(inCrew).data?.current
  const arcade = useCrewClash(inCrew).data?.current?.arcade
  const chest = useCrewWaiting(inCrew).any
  return {
    superGo: inCrew && superWeek?.canGo && superWeek.kickoffAt > now ? superWeek : null,
    clashGo: inCrew && arcade?.canGo && arcade.closesAt > now ? { cabinet: arcade.cabinet, closesAt: arcade.closesAt } : null,
    chest: inCrew && chest,
  }
}
