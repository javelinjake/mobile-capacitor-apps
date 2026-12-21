import type { SoundsView } from '@ld/roomsnug-core'
import type { ResultRow } from '@/components/boxlid/score-rows'

export function soundsRows(game: SoundsView): ResultRow[] {
  return game.ranking.map(row => ({
    playerId: row.playerId,
    rank: row.rank,
    value: row.score,
    detail: row.found === 0 ? 'Found nobody' : `Found ${row.found} ${row.found === 1 ? 'match' : 'matches'}`,
  }))
}
