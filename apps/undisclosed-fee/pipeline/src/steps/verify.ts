import type { Registry, StepResult } from '@ld/ingest'
import type { FeeContext } from '../context'
import { inBatches, verifyFacts } from '@ld/ingest'
import { answersWhere, questionsWhere } from './questions'

const HAND_CHECKED = 3

export interface Backing { factIds: number[], listId: string | null, manual?: boolean }

/** Who backs an answer a person added. */
export const EDITOR = 'editor'

export interface Claimed {
  /** What the fact says, dates aside: subject, relation and object. */
  tie: string
  sources: string[]
}

/**
 * Who backs an answer. It rests on one or more ties (played for this club, and for that one), each held by a source
 * that asserts any spell of it. It is verified when every tie has `minSources` sources, or one checked by hand, and a list nobody has checked verifies nothing.
 */
export function backing(answer: Backing, claims: Map<number, Claimed>, lists: Map<string, string | null>, minSources: number, trustOf: (id: string) => number) {
  if (answer.manual)
    return { backedBy: [EDITOR], verified: true }
  if (answer.listId) {
    const checked = !!lists.get(answer.listId)
    return { backedBy: ['lists'], verified: checked && (minSources <= 1 || trustOf('lists') >= HAND_CHECKED) }
  }
  const ties = new Map<string, Set<string>>()
  for (const id of answer.factIds) {
    const claimed = claims.get(id)
    if (claimed)
      ties.set(claimed.tie, new Set([...ties.get(claimed.tie) ?? [], ...claimed.sources]))
  }
  const held = [...ties.values()]
  const [first, ...rest] = held
  const shared = [...first ?? []].filter(source => rest.every(sources => sources.has(source))).sort()
  // Each tie needs its own backing, but not from the same source: one may know where someone played and another what
  // they are.
  const verified = held.length > 0 && held.every(sources => sources.size >= minSources || [...sources].some(s => trustOf(s) >= HAND_CHECKED))
  return { backedBy: shared.length > 0 ? shared : [...new Set(held.flatMap(s => [...s]))].sort(), verified }
}

/** Asks the other sources about anything short of backing, then records who backs every answer. */
export async function verify(ctx: FeeContext & { registry: Registry }, options: { minSources?: number, question?: string } = {}): Promise<StepResult> {
  const minSources = options.minSources ?? ctx.config.verification.minSources
  // Backing is recorded on every answer. A lookup costs a request, so none is made for a question already turned down.
  const where = options.question ? 'q.id = $1' : `q.status not in ('retired', 'used')`
  const params = options.question ? [options.question] : []
  const questions = await questionsWhere(ctx.db, where, params)
  if (options.question && questions.length === 0)
    throw new Error(`No question ${options.question}.`)
  const answers = [...(await answersWhere(ctx.db, where, params)).values()].flat()

  const wanted = new Set(questions.filter(q => options.question || q.status !== 'rejected').map(q => q.id))
  const factIds = [...new Set(answers.filter(a => wanted.has(a.questionId)).flatMap(a => a.factIds))]
  const asked = await verifyFacts(ctx, { factIds, minSources })
  const claims = new Map<number, Claimed>()
  for (const row of await ctx.db.query<{ id: string, tie: string, source: string }>(`select f.id, f.subject_id || ' ' || f.relation || ' ' || f.object_id as tie, c.source
    from pipeline.fact_claims c join pipeline.facts f on f.id = c.fact_id where c.verdict = 'asserts'`)) {
    const had = claims.get(Number(row.id))
    if (had)
      had.sources.push(row.source)
    else
      claims.set(Number(row.id), { tie: row.tie, sources: [row.source] })
  }
  const lists = new Map((await ctx.db.query<{ id: string, checked: string | null }>('select id, checked_on::text as checked from pipeline.lists')).map(l => [l.id, l.checked]))
  const rows = answers.map(a => ({ question_id: a.questionId, entity_id: a.entityId, ...backing(a, claims, lists, minSources, ctx.registry.trustOf) }))
  await inBatches(ctx.db, rows.map(r => ({ question_id: r.question_id, entity_id: r.entity_id, backed_by: r.backedBy, verified: r.verified })), `update pipeline.question_answers q
    set backed_by = array(select jsonb_array_elements_text(r.backed_by)), verified = r.verified
    from jsonb_to_recordset($1::jsonb) as r(question_id text, entity_id text, backed_by jsonb, verified boolean) where q.question_id = r.question_id and q.entity_id = r.entity_id`)
  const counts = { answers: rows.length, verified: rows.filter(r => r.verified).length, asked: asked.counts.asked!, confirmed: asked.counts.confirmed!, denied: asked.counts.denied! }
  ctx.log(`Verified ${counts.verified} of ${counts.answers} answers (needing ${minSources} source${minSources === 1 ? '' : 's'}).`)
  return { step: 'verify', counts, notes: asked.notes }
}
