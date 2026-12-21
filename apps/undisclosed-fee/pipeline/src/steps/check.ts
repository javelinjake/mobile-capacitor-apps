import type { LanguageModel, Queryable, StepResult } from '@ld/ingest'
import type { FeeContext } from '../context'
import type { Facts } from '../templates/facts'
import type { Template } from '../templates/types'
import type { AnswerRow, QuestionRow } from './questions'
import { missingAnswers } from '../ai'
import { answersWhere, questionsWhere, setStatus } from './questions'

/** The things a list names someone at who is still waiting to be matched to a person: their answer is not there yet. */
export async function waitingAt(db: Queryable): Promise<Set<string>> {
  const rows = await db.query<{ id: string }>(`select distinct x.entity_id as id from pipeline.match_review m
    join pipeline.source_facts s on s.subject_external_id = m.external_id
    join pipeline.entity_external_ids x on x.source = s.source and x.external_id = s.object_external_id
    where m.status = 'pending'`)
  return new Set(rows.map(r => r.id))
}

export function ruleFlags(templates: Template[], question: QuestionRow, answers: AnswerRow[], conflicts: Set<number>, uncheckedLists: Set<string>, waiting: Set<string> = new Set()): string[] {
  const flags: string[] = []
  const template = templates.find(t => t.id === question.templateId)
  if (template?.completeList && question.slotEntities.some(id => waiting.has(id)))
    flags.push('waiting-on-duplicates')
  if (answers.some(a => a.factIds.some(id => conflicts.has(id))))
    flags.push('source-conflict')
  if (answers.some(a => !a.verified))
    flags.push('unverified-answers')
  if (answers.some(a => a.listId && uncheckedLists.has(a.listId)))
    flags.push('unchecked-list')
  if (template?.alwaysReview)
    flags.push('needs-review')
  if (template?.longList !== undefined && answers.length > template.longList)
    flags.push('long-list')
  return flags
}

/** Flags suspect answer lists for a person, and approves the rest. Run after shares and verify. */
export async function check(ctx: FeeContext & { ai?: LanguageModel | null, facts?: Facts }): Promise<StepResult> {
  const where = `q.status = 'draft' and q.decided_by is null and exists (select 1 from pipeline.question_answers s where s.question_id = q.id and s.share is not null)`
  const questions = await questionsWhere(ctx.db, where)
  const answers = await answersWhere(ctx.db, where)
  const conflicts = new Set((await ctx.db.query<{ id: string }>(`select id from pipeline.facts where status = 'conflict'`)).map(r => Number(r.id)))
  const unchecked = new Set((await ctx.db.query<{ id: string }>('select id from pipeline.lists where checked_on is null')).map(r => r.id))
  const waiting = await waitingAt(ctx.db)
  const counts: Record<string, number> = { approved: 0, flagged: 0, askedModel: 0 }
  for (const question of questions) {
    const mine = answers.get(question.id) ?? []
    const flags = ruleFlags(ctx.pack.templates, question, mine, conflicts, unchecked, waiting)
    if (ctx.ai) {
      const missing = await missingAnswers(ctx.ai, ctx.pack, question.prompt, question.notes, mine.map(a => a.name))
      flags.push(...missing.map(name => `possibly-missing:${name}`))
      counts.askedModel! += 1
    }
    await setStatus(ctx.db, question.id, flags.length > 0 ? 'flagged' : 'approved', flags)
    counts[flags.length > 0 ? 'flagged' : 'approved']! += 1
  }
  ctx.log(`Checked ${questions.length}: ${counts.approved} approved, ${counts.flagged} flagged${ctx.ai ? '' : ' (rules only, no AI)'}.`)
  return { step: 'check', counts, notes: [] }
}
