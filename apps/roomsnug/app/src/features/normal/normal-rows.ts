import type { NormalView } from '@ld/roomsnug-core'
import type { ResultRow } from '@/components/boxlid/score-rows'

export function normalRows(game: NormalView): ResultRow[] {
  return game.ranking.map(row => ({
    playerId: row.playerId,
    rank: row.rank,
    value: row.score,
    detail: row.accepted === 0 ? 'No missions counted' : `${row.accepted} ${row.accepted === 1 ? 'mission' : 'missions'} counted`,
  }))
}
