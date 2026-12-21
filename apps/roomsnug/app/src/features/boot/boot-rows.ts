import type { BootView } from '@ld/roomsnug-core'
import type { ResultRow } from '@/components/boxlid/score-rows'

export function bootRows(game: BootView): ResultRow[] {
  return game.ranking.map(row => ({
    playerId: row.playerId,
    rank: row.rank,
    value: row.score,
    detail: row.below === 0 ? 'Nothing below the lid' : `${row.below} ${row.below === 1 ? 'thing' : 'things'} below the lid`,
  }))
}
