import type { RoastieView } from '@ld/roomsnug-core'
import type { ResultRow } from '@/components/boxlid/score-rows'

export function roastieRows(game: RoastieView): ResultRow[] {
  return game.ranking.map(row => ({
    playerId: row.playerId,
    rank: row.rank,
    value: row.score,
    detail: row.alone === 0 ? 'No dish alone' : `${row.alone} ${row.alone === 1 ? 'dish' : 'dishes'} alone`,
  }))
}
