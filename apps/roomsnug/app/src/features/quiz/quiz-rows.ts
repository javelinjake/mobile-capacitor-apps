import type { QuizView } from '@ld/roomsnug-core'
import type { ResultRow } from '@/components/boxlid/score-rows'

export function quizRows(game: QuizView): ResultRow[] {
  return game.ranking.map(row => ({ playerId: row.playerId, rank: row.rank, value: row.score, detail: `${row.correct} of ${game.total} right` }))
}
