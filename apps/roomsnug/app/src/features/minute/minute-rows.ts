import type { MinuteView } from '@ld/roomsnug-core'
import type { ResultRow } from '@/components/boxlid/score-rows'

export function minuteRows(game: MinuteView): ResultRow[] {
  return game.ranking.map(row => ({
    playerId: row.playerId,
    rank: row.rank,
    value: row.score,
    detail: row.score === 0 ? 'Never closest' : `${row.score} ${row.score === 1 ? 'point' : 'points'} for reading the room`,
  }))
}
