import type { PenaltiesView } from '@ld/roomsnug-core'
import type { ResultRow } from '@/components/boxlid/score-rows'

export function penaltyRows(game: PenaltiesView): ResultRow[] {
  return game.ranking.map(row => ({
    playerId: row.playerId,
    rank: row.rank,
    value: row.watched ? '–' : row.goals,
    detail: row.watched ? 'Watched this one' : `${row.goals} ${row.goals === 1 ? 'goal' : 'goals'}, ${row.saves} ${row.saves === 1 ? 'save' : 'saves'}`,
  }))
}
