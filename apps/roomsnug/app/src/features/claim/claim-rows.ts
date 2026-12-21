import type { ClaimView } from '@ld/roomsnug-core'
import type { ResultRow } from '@/components/boxlid/score-rows'

export function claimRows(game: ClaimView): ResultRow[] {
  return game.ranking.map(row => ({
    playerId: row.playerId,
    rank: row.rank,
    value: row.score,
    detail: row.awards === 0 ? 'No awards' : `${row.awards} ${row.awards === 1 ? 'award' : 'awards'} won`,
  }))
}
