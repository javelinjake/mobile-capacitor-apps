import type { WaitView } from '@ld/roomsnug-core'
import type { ResultRow } from '@/components/boxlid/score-rows'
import { DEFAULT_CONFIG } from '@ld/roomsnug-core'

export function waitRows(game: WaitView): ResultRow[] {
  return game.ranking.map(row => ({
    playerId: row.playerId,
    rank: row.rank,
    value: row.score,
    detail: `${row.score} of ${game.rounds * DEFAULT_CONFIG.wait.perfectPoints} for timing and chaos`,
  }))
}
