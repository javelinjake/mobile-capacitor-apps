import type { Queryable } from '@ld/ingest'
import type { FeeConfig } from '../config'
import type { SportPack } from '../pack'
import type { AnswerRow, QuestionRow } from '../steps/questions'
import { gateAnswers, gateShares } from '../rules'
import { ruleFlags, waitingAt } from '../steps/check'
import { answersWhere, questionsWhere } from '../steps/questions'
import { writeShares } from '../steps/shares'
import { record, ReviewError } from './log'

/** A question with everything hanging off it, as stored: what undo puts back. */
export interface QuestionSnapshot {
  question: Record<string, unknown>
  answers: Array<Record<string, unknown>>
  exclusions: Array<Record<string, unknown>>
}

export async function snapshot(db: Queryable, id: string): Promise<QuestionSnapshot | null> {
  const [question] = await db.query<{ row: Record<string, unknown> }>('select to_jsonb(q) as row from pipeline.questions q where id = $1', [id])
  if (!question)
    return null
  const answers = await db.query<{ row: Record<string, unknown> }>('select to_jsonb(a) as row from pipeline.question_answers a where question_id = $1 order by entity_id', [id])
  const exclusions = await db.query<{ row: Record<string, unknown> }>('select to_jsonb(x) as row from pipeline.question_exclusions x where question_id = $1 order by entity_id', [id])
  return { question: question.row, answers: answers.map(a => a.row), exclusions: exclusions.map(x => x.row) }
}

/** Puts a question back exactly as a snapshot had it, or removes it when there was none. */
export async function restore(db: Queryable, id: string, saved: QuestionSnapshot | null): Promise<void> {
  await db.query('delete from pipeline.questions where id = $1', [id])
  if (!saved)
    return
  await db.query('insert into pipeline.questions select * from jsonb_populate_record(null::pipeline.questions, $1::jsonb)', [JSON.stringify(saved.question)])
  if (saved.answers.length > 0)
    await db.query('insert into pipeline.question_answers select * from jsonb_populate_recordset(null::pipeline.question_answers, $1::jsonb)', [JSON.stringify(saved.answers)])
  if (saved.exclusions.length > 0)
    await db.query('insert into pipeline.question_exclusions select * from jsonb_populate_recordset(null::pipeline.question_exclusions, $1::jsonb)', [JSON.stringify(saved.exclusions)])
}

/** What the rules need: the sport's numbers and its templates. */
export interface Rules { config: FeeConfig, pack: SportPack }

// Flags a person wrote, or a model raised, that no rule can work out again.
const KEPT_FLAGS = /^(?:rejected|possibly-missing):/

/** What the rules say about a question as it now stands: every gate it fails and every reason to look at it. */
export async function problemsOf(db: Queryable, rules: Rules, question: QuestionRow, answers: AnswerRow[]): Promise<string[]> {
  const conflicts = new Set((await db.query<{ id: string }>(`select id from pipeline.facts where status = 'conflict' and id = any($1::bigint[])`, [answers.flatMap(a => a.factIds)])).map(r => Number(r.id)))
  const unchecked = new Set((await db.query<{ id: string }>('select id from pipeline.lists where checked_on is null')).map(r => r.id))
  const gate = [...gateAnswers(answers.map(a => a.fame), rules.config), ...gateShares(answers.map(a => a.share ?? 0), rules.config)]
  return [...new Set([...gate, ...ruleFlags(rules.pack.templates, question, answers, conflicts, unchecked, await waitingAt(db)).filter(f => f !== 'needs-review')])]
}

export interface Editing {
  db: Queryable
  config: FeeConfig
  question: QuestionRow
  before: QuestionSnapshot
}

/**
 * Makes one change to a question in one transaction: checks it may be changed, applies `work`, marks the question as
 * a person's (so no later run rebuilds it), drafts the shares again, records what the rules now say, and logs the
 * change with what it replaced.
 */
export async function changeQuestion(
  ctx: Rules & { db: { transaction: <T>(work: (tx: Queryable) => Promise<T>) => Promise<T> } },
  id: string,
  action: string,
  work: (editing: Editing) => Promise<string>,
): Promise<void> {
  await ctx.db.transaction(async (db) => {
    const before = await snapshot(db, id)
    const [question] = await questionsWhere(db, 'q.id = $1', [id])
    if (!before || !question)
      throw new ReviewError(`There is no question ${id}.`, 404)
    if (question.status === 'used')
      throw new ReviewError('This question has already been played, so it cannot change.', 409)
    const summary = await work({ db, config: ctx.config, question, before })
    await settle(db, ctx, id)
    await record(db, { kind: 'question', target: id, action, summary, before, after: await snapshot(db, id) })
  })
}

/** After a change: the question is a person's, its shares are drafted again, and its flags say what the rules see. */
export async function settle(db: Queryable, rules: Rules, id: string): Promise<void> {
  const { config } = rules
  await db.query(`update pipeline.questions set decided_by = 'review', checked_at = now() where id = $1`, [id])
  const [question] = await questionsWhere(db, 'q.id = $1', [id])
  await writeShares({ db, config }, question!, (await answersWhere(db, 'q.id = $1', [id])).get(id) ?? [])
  const answers = (await answersWhere(db, 'q.id = $1', [id])).get(id) ?? []
  const flags = [...await problemsOf(db, rules, question!, answers), ...question!.flags.filter(f => KEPT_FLAGS.test(f))]
  await db.query('update pipeline.questions set flags = array(select jsonb_array_elements_text($2::jsonb)) where id = $1', [id, JSON.stringify(flags)])
}
