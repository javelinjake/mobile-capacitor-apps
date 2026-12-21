import type { GameConfig } from './config'
import type { Place } from './games/module'
import type { PlayerId, Room } from './types'
import { moduleOf } from './games/registry'
import { isSeated } from './players'

/**
 * Room points. Every game (each in `GAME_KINDS`, all scored differently) adds up to one board, so points go by
 * finishing place, not by each game's own score: first gets the first number in `config.leaderboard.points`, second
 * the next, and everyone further down the last one. Players level on a place share it.
 */

/** Where each player in the game that just finished came in. Players who sat out score nothing. */
export function finishingPlaces(room: Room, config: GameConfig): Place[] {
  const game = room.game
  return game ? moduleOf(game.kind).places(game, room, config) : []
}

export function pointsForPlace(rank: number, config: GameConfig): number {
  const table = config.leaderboard.points
  return table[Math.min(rank, table.length) - 1] ?? 0
}

/** The room with the points for the game that just finished added to the board. */
export function awardRoomPoints(room: Room, config: GameConfig): Room {
  const seated = new Set(room.players.filter(isSeated).map(player => player.id))
  const gain: Record<PlayerId, number> = {}
  const scores = { ...room.scores }
  for (const { playerId, rank } of finishingPlaces(room, config)) {
    if (!seated.has(playerId))
      continue
    gain[playerId] = pointsForPlace(rank, config)
    scores[playerId] = (scores[playerId] ?? 0) + gain[playerId]
  }
  return { ...room, scores, lastGain: gain, gamesPlayed: room.gamesPlayed + 1 }
}
