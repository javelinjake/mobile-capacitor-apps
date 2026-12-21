import type { PictureView } from '@ld/roomsnug-core'
import type { ResultRow } from '@/components/boxlid/score-rows'

export function pictureRows(game: PictureView): ResultRow[] {
  return game.ranking.map(row => ({
    playerId: row.playerId,
    rank: row.rank,
    value: row.score,
    detail: row.pulledOff === 0 ? 'No briefs pulled off' : `${row.pulledOff} ${row.pulledOff === 1 ? 'brief' : 'briefs'} pulled off`,
  }))
}
