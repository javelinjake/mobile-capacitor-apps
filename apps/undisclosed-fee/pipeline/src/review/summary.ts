import type { FeeConfig } from '../config'
import type { FeeContext } from '../context'
import type { SportPack } from '../pack'
import type { LogEntry } from './log'
import { SEED_TEMPLATE } from '../bundle'
import { topicIds } from '../pack'
import { recent } from './log'

// What the Studio home page and its filters read.

export interface Summary {
  questions: Record<string, number>
  /** Flagged questions no person has decided yet: the review queue. */
  waiting: number
  /** People who might be the game's own and need a person to say. */
  duplicates: number
  lists: { total: number, unchecked: number }
  matchdays: { total: number, first: string | null, last: string | null }
  /** Approved questions not yet on a matchday. */
  spare: number
  lastRun: { step: string, status: string, finishedAt: string | null } | null
  recent: LogEntry[]
}

export async function summary(ctx: FeeContext): Promise<Summary> {
  const count = async (sql: string) => Number((await ctx.db.query<{ n: string }>(sql))[0]?.n ?? 0)
  const statuses = await ctx.db.query<{ status: string, n: string }>('select status, count(*) as n from pipeline.questions group by 1')
  const [lists] = await ctx.db.query<{ total: string, unchecked: string }>('select count(*) as total, count(*) filter (where checked_on is null) as unchecked from pipeline.lists')
  const [days] = await ctx.db.query<{ total: string, first: string | null, last: string | null }>('select count(*) as total, min(day)::text as first, max(day)::text as last from pipeline.matchdays')
  const [run] = await ctx.db.query<{ step: string, status: string, finishedAt: string | null }>('select step, status, finished_at::text as "finishedAt" from pipeline.pipeline_runs order by id desc limit 1')
  return {
    questions: Object.fromEntries(statuses.map(s => [s.status, Number(s.n)])),
    waiting: await count(`select count(*) as n from pipeline.questions where status = 'flagged' and decided_by is null`),
    duplicates: await count(`select count(distinct (source, external_id)) as n from pipeline.match_review where status = 'pending'`),
    lists: { total: Number(lists?.total ?? 0), unchecked: Number(lists?.unchecked ?? 0) },
    matchdays: { total: Number(days?.total ?? 0), first: days?.first ?? null, last: days?.last ?? null },
    spare: await count(`select count(*) as n from pipeline.questions where status = 'approved'`),
    lastRun: run ?? null,
    recent: await recent(ctx.db, 12),
  }
}

export interface Facets {
  topics: readonly string[]
  templates: Array<{ id: string, label: string, count: number }>
  /** Flag names without their detail ("rejected:too easy" counts as "rejected"), most common first. */
  flags: Array<{ flag: string, count: number }>
  answerKinds: string[]
  /** What each flag and failed rule means, in words, with this configuration's numbers. */
  explain: Record<string, string>
  sport: Sport
}

/** The sport Studio is open on, in the words its screens use. */
export interface Sport {
  id: string
  /** The game's kinds of person, which are the kinds a person can write a question for. */
  roles: Array<{ id: string, singular: string, plural: string }>
  /** Every kind of answer, with the kind of entity that gives it. */
  kinds: Array<{ id: string, entity: string, label: string }>
  /** What a person's career is a list of ("clubs"), and what to say when there is none. */
  career: string
  noCareer: string
  examplePrompt: string
  /** Whether people can be looked up on an outside source and added with their careers. */
  lookup: boolean
  /** The api package whose `cms:import` loads an export. */
  api: string
  /** The sport's own jobs, as buttons on the home screen. */
  jobs: Array<{ id: string, label: string, about: string }>
}

export function sportOf(pack: SportPack): Sport {
  const words = pack.words ?? {}
  return {
    id: pack.id,
    roles: pack.edition.roles.map(role => ({ id: role.id, singular: role.singular, plural: role.plural })),
    kinds: Object.entries(pack.answerKinds).map(([id, spec]) => ({ id, entity: spec.entity, label: spec.label ?? `${id}s` })),
    career: words.career ?? 'career',
    noCareer: words.noCareer ?? 'Nothing on record.',
    examplePrompt: words.examplePrompt ?? `Name a ${pack.edition.roles[0]?.singular ?? 'person'} who...`,
    lookup: !!pack.people,
    api: pack.api,
    jobs: Object.entries(pack.jobs ?? {}).flatMap(([id, job]) => (job.button ? [{ id, ...job.button }] : [])),
  }
}

export function explanations(config: FeeConfig): Record<string, string> {
  const { gate } = config
  const pct = (share: number) => `${+(share * 100).toFixed(2)}%`
  return {
    'too-few-answers': `Fewer than ${gate.minAnswers} answers.`,
    'unknown-entity': 'An answer is not in the game\'s pool of people.',
    'no-obvious-answers': `Needs ${gate.obvious.count} answer${gate.obvious.count === 1 ? '' : 's'} with fame ${gate.obvious.fame} or more, so most players can get it.`,
    'no-marquee': `Needs ${gate.marquee.count} answers with a share of ${pct(gate.marquee.share)} or more.`,
    'no-long-tail': `Needs ${gate.longTail.count} answers with a share under ${pct(gate.longTail.share)}, for the big fees.`,
    'source-conflict': 'The sources disagree about a fact an answer rests on.',
    'unverified-answers': 'Some part of an answer has fewer sources than the config asks for.',
    'unchecked-list': 'An answer comes from a list nobody has checked against its source.',
    'waiting-on-duplicates': 'Someone this list names is still waiting under possible duplicates, so their answer is missing.',
    'needs-review': 'Every question of this kind needs a person to look at it.',
    'long-list': 'A very long list of answers: check it is what the question means.',
    'rejected': 'Rejected by a person, for the reason shown.',
    'possibly-missing': 'A check suggested an answer may be missing.',
  }
}

export async function facets(ctx: FeeContext): Promise<Facets> {
  const templates = await ctx.db.query<{ id: string, n: string }>('select template_id as id, count(*) as n from pipeline.questions group by 1 order by 2 desc')
  const flags = await ctx.db.query<{ flag: string, n: string }>(`select split_part(f, ':', 1) as flag, count(*) as n from pipeline.questions q, unnest(q.flags) f group by 1 order by 2 desc`)
  const kinds = await ctx.db.query<{ kind: string }>('select distinct answer_kind as kind from pipeline.questions order by 1')
  const labels = new Map(ctx.pack.templates.map(t => [t.id, t.id.replace(/-/g, ' ')]))
  return {
    topics: topicIds(ctx.pack),
    templates: templates.map(t => ({ id: t.id, label: t.id === 'manual' ? 'written by hand' : t.id === SEED_TEMPLATE ? 'from the content' : labels.get(t.id) ?? t.id.replace(/-/g, ' '), count: Number(t.n) })),
    flags: flags.map(f => ({ flag: f.flag, count: Number(f.n) })),
    answerKinds: kinds.map(k => k.kind),
    explain: explanations(ctx.config),
    sport: sportOf(ctx.pack),
  }
}
