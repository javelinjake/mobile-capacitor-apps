import type { StepResult } from '@ld/ingest'
import type { FeeContext } from '../context'
import { difficultyOf, gateAnswers } from '../rules'
import { answersWhere, questionsWhere, setStatus } from './questions'

// A question the rules decided on is judged again, approved or not: fame or answers may have changed since. Only a
// person's decision, or a place on a matchday, settles one.
export const OPEN = `(q.decided_by is null and q.status in ('draft', 'approved', 'rejected', 'flagged'))`

/** Applies the rules that need no shares, and sets difficulty. */
export async function score(ctx: FeeContext): Promise<StepResult> {
  const questions = await questionsWhere(ctx.db, OPEN)
  const answers = await answersWhere(ctx.db, OPEN)
  const counts: Record<string, number> = { passed: 0, rejected: 0 }
  await ctx.db.transaction(async (tx) => {
    for (const question of questions) {
      const fames = (answers.get(question.id) ?? []).map(a => a.fame)
      const reasons = gateAnswers(fames, ctx.config)
      const difficulty = difficultyOf(fames.filter(f => f !== null), ctx.config)
      await tx.query('update pipeline.questions set difficulty = $2 where id = $1', [question.id, difficulty])
      await setStatus(tx, question.id, reasons.length > 0 ? 'rejected' : 'draft', reasons)
      counts[reasons.length > 0 ? 'rejected' : 'passed']! += 1
      for (const reason of reasons)
        counts[reason] = (counts[reason] ?? 0) + 1
    }
  })
  ctx.log(`Scored ${questions.length}: ${counts.passed} pass, ${counts.rejected} rejected.`)
  return { step: 'score', counts, notes: [] }
}
