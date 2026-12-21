import type { FeeContext } from '../context'
import type { AnswerRow, QuestionRow } from '../steps/questions'
import type { LogEntry } from './log'
import { difficultyOf } from '../rules'
import { answersWhere, questionsWhere } from '../steps/questions'
import { history, ReviewError } from './log'
import { problemsOf } from './snapshot'

// What the review screens read about questions. Nothing here changes anything.

export interface Spell {
  factId: number
  relation: string
  /** What the fact links the answer to, such as the club. */
  object: string
  start: number | null
  end: number | null
  appearances: number | null
  loan: boolean
  sources: Array<{ source: string, url: string | null }>
}

export interface AnswerView extends AnswerRow {
  /** The fee a player gets for this answer, in millions. */
  fee: number
  /** Why this answer is right: the facts it rests on. */
  spells: Spell[]
  list: { id: string, title: string, url: string, checked: boolean } | null
}

export interface QuestionView {
  question: QuestionRow & { generatedAt: string, checkedAt: string | null, matchday: string | null }
  answers: AnswerView[]
  excluded: Array<{ entityId: string, name: string, reason: string | null }>
  /** Rules the question fails as it stands, and reasons to look at it. */
  problems: string[]
  /** The difficulty the rules would give it. */
  suggestedDifficulty: 'easy' | 'medium'
  /** Why every question of its kind needs a person's eye, if they do. */
  alwaysReview: string | null
  /** The share of players who are expected to answer rightly, and what the shares add up to. */
  totalShare: number
  history: LogEntry[]
}

export function feeFor(bands: ReadonlyArray<{ minShare: number, fee: number }>, share: number | null): number {
  return (bands.find(b => (share ?? 0) >= b.minShare) ?? bands.at(-1)!).fee
}

async function spellsFor(ctx: FeeContext, factIds: number[]): Promise<Map<number, Spell>> {
  if (factIds.length === 0)
    return new Map()
  const rows = await ctx.db.query<{ id: string, relation: string, object: string, start: number | null, end: number | null, qualifiers: Record<string, unknown>, sources: Spell['sources'] }>(`select f.id, f.relation, o.name as object, f.start_year as start, f.end_year as end, f.qualifiers,
    coalesce((select jsonb_agg(jsonb_build_object('source', c.source, 'url', c.source_url) order by c.source) from pipeline.fact_claims c where c.fact_id = f.id and c.verdict = 'asserts'), '[]') as sources
    from pipeline.facts f join pipeline.entities o on o.id = f.object_id where f.id = any($1::bigint[])`, [factIds])
  return new Map(rows.map(r => [Number(r.id), {
    factId: Number(r.id),
    relation: r.relation,
    object: r.object,
    start: r.start,
    end: r.end,
    appearances: typeof r.qualifiers.appearances === 'number' ? r.qualifiers.appearances : null,
    loan: r.qualifiers.loan === true,
    sources: r.sources,
  }]))
}

export async function getQuestion(ctx: FeeContext, id: string): Promise<QuestionView> {
  const [question] = await questionsWhere(ctx.db, 'q.id = $1', [id])
  if (!question)
    throw new ReviewError(`There is no question ${id}.`, 404)
  const [extra] = await ctx.db.query<{ generatedAt: string, checkedAt: string | null, matchday: string | null }>(`select generated_at::text as "generatedAt", checked_at::text as "checkedAt",
    (select min(day)::text from pipeline.matchdays m where $1 = any(m.question_ids)) as matchday from pipeline.questions where id = $1`, [id])
  const answers = (await answersWhere(ctx.db, 'q.id = $1', [id])).get(id) ?? []
  const spells = await spellsFor(ctx, [...new Set(answers.flatMap(a => a.factIds))])
  const lists = new Map((await ctx.db.query<{ id: string, title: string, url: string, checked: boolean }>('select id, title, source_url as url, checked_on is not null as checked from pipeline.lists')).map(l => [l.id, l]))
  const excluded = await ctx.db.query<{ entityId: string, name: string, reason: string | null }>(`select x.entity_id as "entityId", e.name, x.reason from pipeline.question_exclusions x
    join pipeline.entities e on e.id = x.entity_id where x.question_id = $1 order by e.name`, [id])
  return {
    question: { ...question, ...extra! },
    answers: answers.map(a => ({ ...a, fee: feeFor(ctx.pack.edition.config.bands, a.share), spells: a.factIds.flatMap(f => spells.get(f) ?? []), list: a.listId ? lists.get(a.listId) ?? null : null })),
    excluded,
    problems: await problemsOf(ctx.db, ctx, question, answers),
    suggestedDifficulty: difficultyOf(answers.flatMap(a => a.fame ?? []), ctx.config),
    alwaysReview: ctx.pack.templates.find(t => t.id === question.templateId)?.alwaysReview ?? null,
    totalShare: answers.reduce((sum, a) => sum + (a.share ?? 0), 0),
    history: await history(ctx.db, 'question', id),
  }
}

export interface QuestionFilter {
  status?: string[]
  topic?: string
  difficulty?: string
  kind?: string
  template?: string
  /** A flag, or the start of one, such as "rejected:". */
  flag?: string
  /** Words in the prompt. */
  search?: string
  /** Only questions a person has (true) or has not (false) decided. */
  decided?: boolean
  limit?: number
  offset?: number
}

export interface QuestionSummary {
  id: string
  prompt: string
  topic: string
  difficulty: string | null
  status: string
  answerKind: string
  templateId: string
  flags: string[]
  decided: boolean
  answers: number
  /** The best-known answers, for a glance. */
  top: string[]
}

export async function listQuestions(ctx: FeeContext, filter: QuestionFilter = {}): Promise<{ total: number, rows: QuestionSummary[] }> {
  const where: string[] = []
  const params: unknown[] = []
  const add = (sql: (n: number) => string, value: unknown) => {
    params.push(value)
    where.push(sql(params.length))
  }
  if (filter.status?.length)
    add(n => `q.status = any($${n}::text[])`, filter.status)
  if (filter.topic)
    add(n => `q.topic = $${n}`, filter.topic)
  if (filter.difficulty)
    add(n => `q.difficulty = $${n}`, filter.difficulty)
  if (filter.kind)
    add(n => `q.answer_kind = $${n}`, filter.kind)
  if (filter.template)
    add(n => `q.template_id = $${n}`, filter.template)
  if (filter.flag)
    add(n => `exists (select 1 from unnest(q.flags) f where f like $${n} || '%')`, filter.flag)
  if (filter.search?.trim()) {
    for (const word of filter.search.trim().split(/\s+/).slice(0, 6))
      add(n => `q.prompt ilike '%' || $${n} || '%'`, word)
  }
  if (filter.decided !== undefined)
    where.push(filter.decided ? 'q.decided_by is not null' : 'q.decided_by is null')
  params.push(Math.min(200, filter.limit ?? 50), filter.offset ?? 0)
  const rows = await ctx.db.query<QuestionSummary & { total: string }>(`select q.id, q.prompt, q.topic, q.difficulty, q.status, q.answer_kind as "answerKind", q.template_id as "templateId", q.flags,
    q.decided_by is not null as decided, count(*) over () as total,
    (select count(*)::int from pipeline.question_answers a where a.question_id = q.id) as answers,
    array(select e.name from pipeline.question_answers a join pipeline.entities e on e.id = a.entity_id where a.question_id = q.id
      order by a.share desc nulls last, coalesce(e.fame_override, e.fame) desc nulls last limit 3) as top
    from pipeline.questions q ${where.length > 0 ? `where ${where.join(' and ')}` : ''}
    order by q.checked_at desc nulls last, q.id limit $${params.length - 1} offset $${params.length}`, params)
  return { total: Number(rows[0]?.total ?? 0), rows: rows.map(({ total: _, ...r }) => r) }
}

export interface EntityHit {
  id: string
  kind: string
  name: string
  aliases: string[]
  fame: number | null
  born: string | null
  /** A few clubs, for telling namesakes apart. */
  clubs: string[]
}

/** Finds people (or clubs, countries...) by name or alias, best known first. */
export async function searchEntities(ctx: FeeContext, query: string, options: { kind?: string, limit?: number } = {}): Promise<EntityHit[]> {
  const words = query.trim().split(/\s+/).filter(Boolean).slice(0, 5)
  if (words.length === 0)
    return []
  // The places someone spent their career, as the sport's main relations say: clubs, for football.
  const career = ctx.pack.edition.roles.map(role => ctx.pack.answerKinds[role.id]?.relations?.[0]).filter((r): r is string => !!r)
  const params: unknown[] = [options.kind ?? null, Math.min(50, options.limit ?? 15), query.trim(), career]
  const match = words.map((word) => {
    params.push(word)
    return `(e.name ilike '%' || $${params.length} || '%' or exists (select 1 from unnest(e.aliases) a where a ilike '%' || $${params.length} || '%'))`
  }).join(' and ')
  return ctx.db.query<EntityHit>(`select e.id, e.kind, e.name, e.aliases, coalesce(e.fame_override, e.fame) as fame, e.birth_date::text as born,
    array(select c.name from pipeline.facts f join pipeline.entities c on c.id = f.object_id where f.subject_id = e.id and f.relation = any($4::text[])
      group by c.name order by min(f.start_year) nulls last limit 6) as clubs
    from pipeline.entities e where ($1::text is null or e.kind = $1) and ${match}
    order by (lower(e.name) = lower($3)) desc, coalesce(e.fame_override, e.fame) desc nulls last, e.name limit $2`, params)
}
