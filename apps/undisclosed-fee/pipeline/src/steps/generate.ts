import type { StepResult } from '@ld/ingest'
import type { FeeContext } from '../context'
import type { SportPack } from '../pack'
import type { Facts } from '../templates/facts'
import type { Answer, AnswerKind, Slot, SlotValues, StoredList, Template } from '../templates/types'
import type { QuestionRow } from './questions'
import { inBatches, slug } from '@ld/ingest'
import { entityKindOf } from '../pack'
import { loadFacts } from '../templates/facts'
import { answersWhere, questionsWhere } from './questions'

/** Fewer answers than this is no candidate at all: it is not even stored as rejected. */
const WORTH_KEEPING = 5

export interface Candidate {
  id: string
  templateId: string
  slotValues: SlotValues
  slotEntities: string[]
  prompt: string
  topic: string
  answerKind: AnswerKind
  listBased: boolean
  notes: string | null
  sources: string[]
  answers: Answer[]
}

function choices(pack: SportPack, slot: Slot, facts: Facts): Array<string | number> {
  if ('values' in slot)
    return slot.values
  const things = facts.things(entityKindOf(pack, slot.kind)).filter(t => (t.fame ?? 0) >= slot.minFame)
  return (pack.slotChoices ? pack.slotChoices(slot, things, facts) : things).map(t => t.id).sort()
}

function* combinations(pack: SportPack, template: Template, facts: Facts): Iterable<SlotValues> {
  const names = Object.keys(template.slots)
  const options = names.map(name => choices(pack, template.slots[name]!, facts))
  function* walk(at: number, values: SlotValues): Iterable<SlotValues> {
    if (at === names.length) {
      yield values
      return
    }
    const name = names[at]!
    for (const option of options[at]!) {
      if (Object.values(values).includes(option))
        continue
      const earlier = template.unordered?.includes(name) ? template.unordered.slice(0, template.unordered.indexOf(name)) : []
      if (earlier.some(other => String(values[other]) >= String(option)))
        continue
      yield* walk(at + 1, { ...values, [name]: option })
    }
  }
  yield* walk(0, {})
}

export function factCandidates(pack: SportPack, facts: Facts, templates: Template[] = pack.templates): Candidate[] {
  const out: Candidate[] = []
  for (const template of templates) {
    for (const values of combinations(pack, template, facts)) {
      if (template.allow && !template.allow(values, facts))
        continue
      const answers = template.answers(facts, values)
      if (answers.length < WORTH_KEEPING)
        continue
      out.push({
        id: [template.id, ...Object.values(values).map(v => slug(String(v)))].join('-'),
        templateId: template.id,
        slotValues: values,
        slotEntities: Object.entries(values).filter(([key]) => !['year', 'threshold'].includes(template.slots[key]!.kind)).map(([, v]) => String(v)),
        prompt: template.prompt(values, facts),
        topic: template.topic(values, answers, facts),
        answerKind: template.answerKind,
        listBased: !!template.listBased,
        notes: template.notes,
        sources: [],
        answers,
      })
    }
  }
  return out
}

/** Candidates from the facts, less any honour whose hand-kept list a person has checked: that list is the one asked. */
async function dataCandidates(ctx: FeeContext, templates: Template[]): Promise<Candidate[]> {
  const facts = await loadFacts(ctx.db)
  const checked = new Set((await ctx.db.query<{ id: string }>('select id from pipeline.lists where checked_on is not null')).map(l => l.id))
  const byId = new Map(templates.map(t => [t.id, t]))
  return factCandidates(ctx.pack, facts, templates).filter(c => !checked.has(byId.get(c.templateId)?.replacedBy?.(c.slotValues, facts) ?? ''))
}

async function listCandidates(ctx: FeeContext): Promise<Candidate[]> {
  const lists = await ctx.db.query<StoredList>(`select id, title, template_id as "templateId", subject, topic, source_url as "sourceUrl", notes, checked_on::text as "checkedOn" from pipeline.lists order by id`)
  const members = await ctx.db.query<{ list_id: string, entity_id: string, detail: { relevance?: number } }>('select list_id, entity_id, detail from pipeline.list_members order by list_id, entity_id')
  return lists.map((list) => {
    const template = ctx.pack.listTemplates[list.templateId]!
    return {
      id: `${list.templateId}-${list.id}`,
      templateId: list.templateId,
      slotValues: { list: list.id },
      slotEntities: [],
      prompt: template.prompt(list.subject),
      topic: list.topic,
      answerKind: template.answerKind,
      listBased: true,
      notes: list.notes,
      sources: [list.sourceUrl],
      answers: members.filter(m => m.list_id === list.id).map(m => ({ entityId: m.entity_id, factIds: [], listId: list.id, relevance: m.detail.relevance })),
    }
  })
}

/** Questions a person wrote. No template builds or rebuilds them. */
export const MANUAL_TEMPLATE = 'manual'

/** What the data says a question's answers are now: its template asked again. Null for a question a person wrote. */
export async function dataAnswers(ctx: FeeContext, question: Pick<QuestionRow, 'templateId' | 'slotValues'>, facts?: Facts): Promise<Answer[] | null> {
  const template = ctx.pack.templates.find(t => t.id === question.templateId)
  if (template)
    return template.answers(facts ?? await loadFacts(ctx.db), question.slotValues)
  if (!(question.templateId in ctx.pack.listTemplates))
    return null
  const members = await ctx.db.query<{ entity_id: string, detail: { relevance?: number } }>('select entity_id, detail from pipeline.list_members where list_id = $1 order by entity_id', [String(question.slotValues.list)])
  return members.map(m => ({ entityId: m.entity_id, factIds: [], listId: String(question.slotValues.list), relevance: m.detail.relevance }))
}

export function answerRows(c: Pick<Candidate, 'id' | 'answers'>) {
  return c.answers.map(a => ({
    question_id: c.id,
    entity_id: a.entityId,
    fact_ids: a.factIds,
    list_id: a.listId ?? null,
    relevance: a.relevance ?? null,
    // A list's relevance is whoever drafted it saying so; the data cannot.
    relevance_source: a.relevance === undefined ? null : a.listId ? 'ai' : 'data',
  }))
}

/**
 * Stores every new candidate, and refreshes the answers of one whose data has changed. A question a person decided on,
 * or one already scheduled, is left exactly as it is.
 */
export async function generate(ctx: FeeContext, options: { template?: string, limit?: number } = {}): Promise<StepResult> {
  const { templates: all, listTemplates } = ctx.pack
  const templates = options.template ? all.filter(t => t.id === options.template) : all
  const isList = !!options.template && options.template in listTemplates
  if (options.template && templates.length === 0 && !isList)
    throw new Error(`Unknown template ${options.template}. Known: ${[...all.map(t => t.id), ...Object.keys(listTemplates)].join(', ')}.`)
  const candidates = [
    ...isList ? [] : await dataCandidates(ctx, templates),
    ...(await listCandidates(ctx)).filter(c => !options.template || c.templateId === options.template),
  ]
  const existing = new Map((await questionsWhere(ctx.db)).map(q => [`${q.templateId}\n${JSON.stringify(Object.entries(q.slotValues).sort())}`, q]))
  const answers = await answersWhere(ctx.db)
  const counts = { added: 0, refreshed: 0, unchanged: 0 }
  const fresh: Candidate[] = []
  const changed: Candidate[] = []
  for (const candidate of candidates) {
    const had = existing.get(`${candidate.templateId}\n${JSON.stringify(Object.entries(candidate.slotValues).sort())}`)
    if (!had) {
      if (options.limit !== undefined && fresh.length >= options.limit)
        continue
      fresh.push(candidate)
      continue
    }
    const before = (answers.get(had.id) ?? []).map(a => `${a.entityId}:${[...a.factIds].sort((x, y) => x - y)}`).sort().join()
    const after = candidate.answers.map(a => `${a.entityId}:${[...a.factIds].sort((x, y) => x - y)}`).sort().join()
    const settled = had.decidedBy === 'review' || had.status === 'scheduled' || had.status === 'used' || had.status === 'retired'
    if (settled || (before === after && had.prompt === candidate.prompt))
      counts.unchanged += 1
    else
      changed.push({ ...candidate, id: had.id })
  }
  counts.added = fresh.length
  counts.refreshed = changed.length

  await ctx.db.transaction(async (tx) => {
    const rows = [...fresh, ...changed].map(c => ({ id: c.id, template_id: c.templateId, slot_values: c.slotValues, slot_entities: c.slotEntities, prompt: c.prompt, topic: c.topic, answer_kind: c.answerKind, list_based: c.listBased, notes: c.notes, sources: c.sources }))
    await inBatches(tx, rows, `insert into pipeline.questions (id, template_id, slot_values, slot_entities, prompt, topic, answer_kind, list_based, notes, sources)
      select id, template_id, slot_values, array(select jsonb_array_elements_text(slot_entities)), prompt, topic, answer_kind, list_based, notes, array(select jsonb_array_elements_text(sources))
      from jsonb_to_recordset($1::jsonb) as r(id text, template_id text, slot_values jsonb, slot_entities jsonb, prompt text, topic text, answer_kind text, list_based boolean, notes text, sources jsonb)
      on conflict (id) do update set prompt = excluded.prompt, topic = excluded.topic, notes = excluded.notes, sources = excluded.sources,
      status = 'draft', difficulty = null, flags = '{}', decided_by = null`)
    await inBatches(tx, changed.map(c => ({ id: c.id })), 'delete from pipeline.question_answers where question_id in (select id from jsonb_to_recordset($1::jsonb) as r(id text))')
    await inBatches(tx, [...fresh, ...changed].flatMap(answerRows), `insert into pipeline.question_answers (question_id, entity_id, fact_ids, list_id, relevance, relevance_source)
      select question_id, entity_id, array(select jsonb_array_elements_text(fact_ids)::bigint), list_id, relevance, relevance_source
      from jsonb_to_recordset($1::jsonb) as r(question_id text, entity_id text, fact_ids jsonb, list_id text, relevance int, relevance_source text)`)
  })
  ctx.log(`Generated: ${counts.added} new questions, ${counts.refreshed} refreshed, ${counts.unchanged} unchanged.`)
  return { step: 'generate', counts, notes: [] }
}
