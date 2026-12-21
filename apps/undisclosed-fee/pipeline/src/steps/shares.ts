import type { LanguageModel, Queryable, StepResult } from '@ld/ingest'
import type { FeeConfig } from '../config'
import type { FeeContext } from '../context'
import type { SportPack } from '../pack'
import type { AnswerRow, QuestionRow } from './questions'
import { inBatches } from '@ld/ingest'
import { rateRelevance } from '../ai'
import { draftShares, gateShares } from '../rules'
import { answersWhere, questionsWhere, setStatus } from './questions'

/** Where relevance is neither in the data nor set: an even rating, marked as such. */
const UNKNOWN_RELEVANCE = 3

/** Drafts every share of a question, keeping any a person pinned, and says which share rules it then fails. */
export async function writeShares(ctx: { db: Queryable, config: FeeConfig }, question: Pick<QuestionRow, 'id' | 'difficulty'>, answers: AnswerRow[]): Promise<string[]> {
  const rated = answers.map(a => ({
    id: a.entityId,
    fame: a.fame ?? 1,
    relevance: a.relevance ?? UNKNOWN_RELEVANCE,
    source: a.relevance === null ? 'default' : a.relevanceSource ?? 'data',
    pinned: a.shareSource === 'manual' && a.share !== null ? a.share : undefined,
  }))
  const shares = draftShares(rated, question.difficulty ?? 'medium', ctx.config)
  await inBatches(ctx.db, rated.map(a => ({ entity_id: a.id, relevance: a.relevance, source: a.source, share: shares.get(a.id)!, share_source: a.pinned === undefined ? 'estimated' : 'manual' })), `update pipeline.question_answers q
    set relevance = r.relevance, relevance_source = r.source, share = r.share, share_source = r.share_source
    from jsonb_to_recordset($1::jsonb) as r(entity_id text, relevance int, source text, share numeric, share_source text) where q.question_id = $2 and q.entity_id = r.entity_id`, [question.id])
  return gateShares([...shares.values()], ctx.config)
}

/** A default rating stands in for a missing one, so a model, once there is one, may still replace it. */
async function askModel(model: LanguageModel, pack: SportPack, question: QuestionRow, answers: AnswerRow[]): Promise<AnswerRow[]> {
  const unrated = answers.filter(a => a.relevance === null || a.relevanceSource === 'default')
  if (unrated.length === 0)
    return answers
  const ratings = await rateRelevance(model, pack, question.prompt, unrated.map(a => a.name))
  return answers.map(a => (unrated.includes(a) && ratings.has(a.name) ? { ...a, relevance: ratings.get(a.name)!, relevanceSource: 'ai' } : a))
}

/** Drafts a share for every answer of each question that passed the first rules, then applies the share rules. */
export async function shares(ctx: FeeContext & { ai?: LanguageModel | null }): Promise<StepResult> {
  const where = `q.status = 'draft' and q.difficulty is not null and q.decided_by is null`
  const questions = await questionsWhere(ctx.db, where)
  const answers = await answersWhere(ctx.db, where)
  const counts: Record<string, number> = { passed: 0, rejected: 0, askedModel: 0 }
  for (const question of questions) {
    let mine = answers.get(question.id) ?? []
    if (ctx.ai && mine.some(a => a.relevance === null || a.relevanceSource === 'default')) {
      mine = await askModel(ctx.ai, ctx.pack, question, mine)
      counts.askedModel! += 1
    }
    const reasons = await writeShares(ctx, question, mine)
    if (reasons.length > 0)
      await setStatus(ctx.db, question.id, 'rejected', reasons)
    counts[reasons.length > 0 ? 'rejected' : 'passed']! += 1
    for (const reason of reasons)
      counts[reason] = (counts[reason] ?? 0) + 1
  }
  ctx.log(`Shares drafted for ${questions.length}: ${counts.passed} pass, ${counts.rejected} rejected.`)
  return { step: 'shares', counts, notes: [] }
}
