import type { Topic } from '@ld/undisclosed-fee-core'
import type { FeeContext } from '../context'
import type { SportPack } from '../pack'
import type { Difficulty } from '../rules'
import type { AnswerKind } from '../templates/types'
import type { Editing } from './snapshot'
import { freeId, slug } from '@ld/ingest'
import { entityKindOf, topicIds } from '../pack'
import { answerRows, dataAnswers, MANUAL_TEMPLATE } from '../steps/generate'
import { answersWhere } from '../steps/questions'
import { EDITOR } from '../steps/verify'
import { record, ReviewError } from './log'
import { changeQuestion, settle, snapshot } from './snapshot'

// Every change a person makes to a question. Each one is a person's decision: no later run rebuilds the question, and
// every change can be undone.

/** Kinds of answer the game can take (the edition's roles), so the only ones a person can write a question for. */
export const writableKinds = (pack: SportPack) => pack.edition.roles.map(role => role.id)

export interface QuestionPatch {
  prompt?: string
  topic?: Topic
  difficulty?: Difficulty
  notes?: string | null
  /** Clubs, countries or people the question is about: the schedule keeps them apart. */
  slotEntities?: string[]
}

async function answerOf(editing: Editing, entityId: string) {
  const answers = (await answersWhere(editing.db, 'q.id = $1', [editing.question.id])).get(editing.question.id) ?? []
  const answer = answers.find(a => a.entityId === entityId)
  if (!answer)
    throw new ReviewError(`${entityId} is not an answer to this question.`, 404)
  return answer
}

async function entityName(editing: Editing, entityId: string, kind?: string): Promise<string> {
  const [entity] = await editing.db.query<{ name: string, kind: string }>('select name, kind from pipeline.entities where id = $1', [entityId])
  if (!entity)
    throw new ReviewError(`There is nobody with the id ${entityId}.`, 404)
  if (kind && entity.kind !== kind)
    throw new ReviewError(`${entity.name} is a ${entity.kind}, and this question wants a ${kind}.`)
  return entity.name
}

function checkPrompt(prompt: string): string {
  const clean = prompt.replace(/\s+/g, ' ').trim()
  if (clean.length < 10 || clean.length > 140)
    throw new ReviewError('A question needs 10 to 140 characters.')
  return clean
}

export async function editQuestion(ctx: FeeContext, id: string, patch: QuestionPatch): Promise<void> {
  await changeQuestion(ctx, id, 'edit', async ({ db }) => {
    const said: string[] = []
    if (patch.prompt !== undefined) {
      await db.query('update pipeline.questions set prompt = $2 where id = $1', [id, checkPrompt(patch.prompt)])
      said.push('reworded')
    }
    if (patch.topic !== undefined) {
      if (!topicIds(ctx.pack).includes(patch.topic))
        throw new ReviewError(`There is no topic ${patch.topic}.`)
      await db.query('update pipeline.questions set topic = $2 where id = $1', [id, patch.topic])
      said.push(`topic ${patch.topic}`)
    }
    if (patch.difficulty !== undefined) {
      if (patch.difficulty !== 'easy' && patch.difficulty !== 'medium')
        throw new ReviewError('Difficulty is easy or medium.')
      await db.query('update pipeline.questions set difficulty = $2 where id = $1', [id, patch.difficulty])
      said.push(patch.difficulty)
    }
    if (patch.notes !== undefined) {
      await db.query('update pipeline.questions set notes = $2 where id = $1', [id, patch.notes?.trim() || null])
      said.push('notes')
    }
    if (patch.slotEntities !== undefined) {
      const found = await db.query<{ id: string }>('select id from pipeline.entities where id = any($1::text[])', [patch.slotEntities])
      if (found.length !== new Set(patch.slotEntities).size)
        throw new ReviewError('One of the things this question is about is not known.')
      await db.query('update pipeline.questions set slot_entities = $2::text[] where id = $1', [id, [...new Set(patch.slotEntities)]])
      said.push('what it is about')
    }
    return said.length > 0 ? `Changed: ${said.join(', ')}` : 'No change'
  })
}

export interface NewAnswer {
  relevance?: number
  note?: string
}

/** Adds an answer the data does not give. It counts as checked by whoever added it. */
export async function addAnswer(ctx: FeeContext, id: string, entityId: string, options: NewAnswer = {}): Promise<void> {
  await changeQuestion(ctx, id, 'add-answer', async (editing) => {
    const name = await entityName(editing, entityId, entityKindOf(ctx.pack, editing.question.answerKind))
    const [had] = await editing.db.query('select 1 from pipeline.question_answers where question_id = $1 and entity_id = $2', [id, entityId])
    if (had)
      throw new ReviewError(`${name} is already an answer.`, 409)
    const relevance = checkRelevance(options.relevance ?? 3)
    await editing.db.query('delete from pipeline.question_exclusions where question_id = $1 and entity_id = $2', [id, entityId])
    await editing.db.query(`insert into pipeline.question_answers (question_id, entity_id, manual, note, relevance, relevance_source, backed_by, verified)
      values ($1, $2, true, $3, $4, 'manual', $5::text[], true)`, [id, entityId, options.note?.trim() || null, relevance, [EDITOR]])
    return `Added ${name}`
  })
}

/** Takes an answer out. One the data gives is remembered as taken out, so a refresh does not bring it back. */
export async function removeAnswer(ctx: FeeContext, id: string, entityId: string, reason?: string): Promise<void> {
  await changeQuestion(ctx, id, 'remove-answer', async (editing) => {
    const answer = await answerOf(editing, entityId)
    await editing.db.query('delete from pipeline.question_answers where question_id = $1 and entity_id = $2', [id, entityId])
    if (!answer.manual)
      await editing.db.query('insert into pipeline.question_exclusions (question_id, entity_id, reason) values ($1, $2, $3) on conflict do nothing', [id, entityId, reason?.trim() || null])
    return `Removed ${answer.name}${reason ? `: ${reason}` : ''}`
  })
}

function checkRelevance(value: number): number {
  if (!Number.isInteger(value) || value < 1 || value > 5)
    throw new ReviewError('Relevance is a whole number from 1 to 5.')
  return value
}

/** How strongly an answer belongs, 1 to 5: the shares follow it. */
export async function setRelevance(ctx: FeeContext, id: string, entityId: string, relevance: number): Promise<void> {
  await changeQuestion(ctx, id, 'relevance', async (editing) => {
    const answer = await answerOf(editing, entityId)
    await editing.db.query(`update pipeline.question_answers set relevance = $3, relevance_source = 'manual' where question_id = $1 and entity_id = $2`, [id, entityId, checkRelevance(relevance)])
    return `${answer.name}: relevance ${relevance}`
  })
}

/** Sets an answer's share by hand, which no step then changes; null hands it back to the formula. */
export async function pinShare(ctx: FeeContext, id: string, entityId: string, share: number | null): Promise<void> {
  await changeQuestion(ctx, id, 'pin-share', async (editing) => {
    const answer = await answerOf(editing, entityId)
    if (share !== null && !(share > 0 && share < 1))
      throw new ReviewError('A share is more than 0% and less than 100%.')
    await editing.db.query(`update pipeline.question_answers set share = $3, share_source = $4 where question_id = $1 and entity_id = $2`, [id, entityId, share, share === null ? 'estimated' : 'manual'])
    return share === null ? `${answer.name}: share worked out again` : `${answer.name}: share set to ${(share * 100).toFixed(2)}%`
  })
}

export async function setAnswerNote(ctx: FeeContext, id: string, entityId: string, note: string | null): Promise<void> {
  await changeQuestion(ctx, id, 'answer-note', async (editing) => {
    const answer = await answerOf(editing, entityId)
    await editing.db.query('update pipeline.question_answers set note = $3 where question_id = $1 and entity_id = $2', [id, entityId, note?.trim() || null])
    return `${answer.name}: note`
  })
}

export type Decision = 'approved' | 'rejected' | 'retired'

/** Approves, rejects or retires a question. One on a matchday must come off it first. */
export async function decide(ctx: FeeContext, id: string, decision: Decision, reason?: string): Promise<void> {
  await changeQuestion(ctx, id, decision, async ({ db, question }) => {
    if (question.status === 'scheduled')
      throw new ReviewError('This question is on a matchday. Take it off the matchday first.', 409)
    if (decision === 'approved') {
      const [row] = await db.query<{ n: string }>('select count(*) as n from pipeline.question_answers where question_id = $1', [id])
      if (Number(row!.n) === 0)
        throw new ReviewError('A question needs at least one answer before it can be approved.')
    }
    const flags = decision === 'rejected' && reason?.trim() ? [...question.flags, `rejected:${reason.trim()}`] : question.flags.filter(f => !f.startsWith('rejected:'))
    await db.query('update pipeline.questions set status = $2, flags = array(select jsonb_array_elements_text($3::jsonb)) where id = $1', [id, decision, JSON.stringify(flags)])
    return { approved: 'Approved', rejected: `Rejected${reason?.trim() ? `: ${reason.trim()}` : ''}`, retired: 'Retired' }[decision]
  })
}

/**
 * Brings a decided question up to date with the data: answers the data now gives are added, ones it no longer gives
 * go, and everything a person did stays: answers they added, ones they took out, and their relevance and shares.
 */
export async function refreshQuestion(ctx: FeeContext, id: string): Promise<void> {
  const [question] = await ctx.db.query<{ template_id: string, slot_values: Record<string, string | number> }>('select template_id, slot_values from pipeline.questions where id = $1', [id])
  if (!question)
    throw new ReviewError(`There is no question ${id}.`, 404)
  const fresh = await dataAnswers(ctx, { templateId: question.template_id, slotValues: question.slot_values })
  if (!fresh)
    throw new ReviewError('A question a person wrote has no data to refresh from.')
  await changeQuestion(ctx, id, 'refresh', async ({ db }) => {
    const excluded = new Set((await db.query<{ entity_id: string }>('select entity_id from pipeline.question_exclusions where question_id = $1', [id])).map(r => r.entity_id))
    const current = (await answersWhere(db, 'q.id = $1', [id])).get(id) ?? []
    const wanted = fresh.filter(a => !excluded.has(a.entityId))
    const gone = current.filter(a => !a.manual && !wanted.some(w => w.entityId === a.entityId))
    const added = wanted.filter(w => !current.some(a => a.entityId === w.entityId))
    for (const answer of gone)
      await db.query('delete from pipeline.question_answers where question_id = $1 and entity_id = $2', [id, answer.entityId])
    for (const answer of wanted.filter(w => current.some(a => a.entityId === w.entityId && !a.manual)))
      await db.query('update pipeline.question_answers set fact_ids = $3::bigint[] where question_id = $1 and entity_id = $2', [id, answer.entityId, answer.factIds])
    for (const row of answerRows({ id, answers: added })) {
      await db.query(`insert into pipeline.question_answers (question_id, entity_id, fact_ids, list_id, relevance, relevance_source) values ($1, $2, $3::bigint[], $4, $5, $6)`, [row.question_id, row.entity_id, row.fact_ids, row.list_id, row.relevance, row.relevance_source])
    }
    return `Refreshed from the data: ${added.length} added, ${gone.length} gone`
  })
}

export interface NewQuestion {
  prompt: string
  topic: Topic
  answerKind: AnswerKind
  difficulty?: Difficulty
  notes?: string
  slotEntities?: string[]
}

/** A question a person writes. It starts with no answers, waiting for them to be added. Returns its id. */
export async function createQuestion(ctx: FeeContext, input: NewQuestion): Promise<string> {
  const prompt = checkPrompt(input.prompt)
  if (!topicIds(ctx.pack).includes(input.topic))
    throw new ReviewError(`There is no topic ${input.topic}.`)
  const writable = writableKinds(ctx.pack)
  if (!writable.includes(input.answerKind))
    throw new ReviewError(`The game takes only ${writable.join(' or ')} as answers.`)
  return ctx.db.transaction(async (db) => {
    const taken = new Set((await db.query<{ id: string }>(`select id from pipeline.questions where id like 'manual-%'`)).map(r => r.id))
    const id = `manual-${freeId(prompt, { has: s => taken.has(`manual-${s}`) })}`
    await db.query(`insert into pipeline.questions (id, template_id, slot_values, slot_entities, prompt, topic, answer_kind, difficulty, status, decided_by, notes)
      values ($1, $2, $3::jsonb, $4::text[], $5, $6, $7, $8, 'flagged', 'review', $9)`, [id, MANUAL_TEMPLATE, JSON.stringify({ id: slug(prompt) }), input.slotEntities ?? [], prompt, input.topic, input.answerKind, input.difficulty ?? 'medium', input.notes?.trim() || null])
    await settle(db, ctx, id)
    await record(db, { kind: 'question', target: id, action: 'create', summary: 'Written by hand', before: null, after: await snapshot(db, id) })
    return id
  })
}

/** Puts back an answer the data gives that a person took out, with what backs it. */
export async function restoreAnswer(ctx: FeeContext, id: string, entityId: string): Promise<void> {
  const [question] = await ctx.db.query<{ template_id: string, slot_values: Record<string, string | number> }>('select template_id, slot_values from pipeline.questions where id = $1', [id])
  if (!question)
    throw new ReviewError(`There is no question ${id}.`, 404)
  const fresh = (await dataAnswers(ctx, { templateId: question.template_id, slotValues: question.slot_values }))?.find(a => a.entityId === entityId)
  if (!fresh)
    throw new ReviewError('The data no longer gives that answer. Add it by hand instead.', 409)
  await changeQuestion(ctx, id, 'restore-answer', async ({ db }) => {
    const deleted = await db.query<{ entity_id: string }>('delete from pipeline.question_exclusions where question_id = $1 and entity_id = $2 returning entity_id', [id, entityId])
    if (deleted.length === 0)
      throw new ReviewError('That answer was not taken out.', 409)
    const [row] = answerRows({ id, answers: [fresh] })
    await db.query(`insert into pipeline.question_answers (question_id, entity_id, fact_ids, list_id, relevance, relevance_source) values ($1, $2, $3::bigint[], $4, $5, $6)`, [row!.question_id, row!.entity_id, row!.fact_ids, row!.list_id, row!.relevance, row!.relevance_source])
    const [entity] = await db.query<{ name: string }>('select name from pipeline.entities where id = $1', [entityId])
    return `Put back ${entity?.name ?? entityId}`
  })
}
