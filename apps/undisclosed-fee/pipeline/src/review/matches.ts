import type { Queryable } from '@ld/ingest'
import type { FeeContext } from '../context'
import { matchKey } from '@ld/ingest'
import { careerRelations } from '../pack'
import { record, ReviewError } from './log'
import { registerRestorer } from './undo'

// Possible duplicates: records a source gave that might be someone already known (usually one of the game's own
// people), queued because a name alone is not proof. A person says which, if any, is the same; the next rebuild joins
// the same ones and makes the rest people of their own.

export type MatchStatus = 'pending' | 'same' | 'different'

export interface Career {
  relation: string
  /** The club or country. */
  object: string
  start: number | null
  end: number | null
}

export interface Namesake {
  source: string
  externalId: string
  name: string
  aliases: string[]
  birthDate: string | null
  /** Where to read about them, when the source has a page. */
  url: string | null
  /** How sure the matcher was, 0 to 1. */
  score: number
  status: MatchStatus
  /** True once a rebuild has used the decision: it can no longer be changed here. */
  applied: boolean
  career: Career[]
  /** The English Wikipedia article, and how many Wikipedias have one: a rough sign of who is famous. */
  article: string | null
  sitelinks: number | null
  /** One of the game's own people. */
  inGame: boolean
  /** For one of the game's own people, the fame the game gives them. */
  gameFame: number | null
  /**
   * Almost certainly the same: the only one of this exact name with Wikipedia articles to show for it, or far better
   * known than the others. A game record has no articles, so it is likely only when the data's fame for the person
   * agrees with the game's.
   */
  likely: boolean
}

export interface MatchGroup {
  candidate: {
    id: string
    name: string
    aliases: string[]
    birthDate: string | null
    fame: number | null
    /** Fame from the data alone (Wikipedia), before any game figure: what a game record's fame is checked against. */
    dataFame: number | null
    role: string | null
    sources: Array<{ source: string, externalId: string, url: string | null }>
    career: Career[]
    inGame: boolean
  }
  namesakes: Namesake[]
}

const pageOf = (source: string, externalId: string) => (source === 'wikidata' && /^Q\d+$/.test(externalId) ? `https://www.wikidata.org/wiki/${externalId}` : null)

/** How far the game's fame for someone may be from the data's and still be the same person, on the 1 to 100 scale. */
export const FAME_AGREEMENT = 20

/** True when the game's fame and the data's are both known and close: a namesake would rarely be as famous. */
export function agrees(gameFame: number | undefined | null, dataFame: number | null): boolean {
  return typeof gameFame === 'number' && dataFame !== null && Math.abs(gameFame - dataFame) <= FAME_AGREEMENT
}

/** What a source's records say each person did, by the names of the clubs and countries. */
async function recordCareers(db: Queryable, relations: string[], keys: Array<{ source: string, externalId: string }>): Promise<Map<string, Career[]>> {
  if (keys.length === 0)
    return new Map()
  const rows = await db.query<{ source: string, subject: string, relation: string, object: string, start: number | null, end: number | null }>(`select f.source, f.subject_external_id as subject, f.relation,
      coalesce(e.name, r.payload->>'name', f.object_external_id) as object, f.start_year as start, f.end_year as "end"
    from pipeline.source_facts f
    join jsonb_to_recordset($1::jsonb) as k(source text, "externalId" text) on k.source = f.source and k."externalId" = f.subject_external_id
    left join pipeline.entity_external_ids x on x.source = f.source and x.external_id = f.object_external_id
    left join pipeline.entities e on e.id = x.entity_id
    left join pipeline.source_records r on r.source = f.source and r.external_id = f.object_external_id
    where f.relation = any($2::text[]) order by f.start_year nulls last`, [JSON.stringify(keys), relations])
  const out = new Map<string, Career[]>()
  for (const row of rows) {
    const key = `${row.source}\n${row.subject}`
    out.set(key, [...out.get(key) ?? [], { relation: row.relation, object: row.object, start: row.start, end: row.end }])
  }
  return out
}

async function entityCareers(db: Queryable, relations: string[], ids: string[]): Promise<Map<string, Career[]>> {
  const rows = await db.query<{ subject: string, relation: string, object: string, start: number | null, end: number | null }>(`select f.subject_id as subject, f.relation, o.name as object, f.start_year as start, f.end_year as "end"
    from pipeline.facts f join pipeline.entities o on o.id = f.object_id where f.subject_id = any($1::text[]) and f.relation = any($2::text[]) order by f.start_year nulls last`, [ids, relations])
  const out = new Map<string, Career[]>()
  for (const row of rows)
    out.set(row.subject, [...out.get(row.subject) ?? [], { relation: row.relation, object: row.object, start: row.start, end: row.end }])
  return out
}

export interface MatchFilter {
  /** `waiting`: groups with an undecided namesake. `decided`: decided, not yet applied. */
  state?: 'waiting' | 'decided' | 'all'
  search?: string
  limit?: number
  offset?: number
}

/** The game's person (or whoever the records might be), each beside every record that might be them. */
export async function listMatches(ctx: FeeContext, filter: MatchFilter = {}): Promise<{ total: number, groups: MatchGroup[] }> {
  const state = filter.state ?? 'waiting'
  const applied = `exists (select 1 from pipeline.entity_external_ids x where x.source = m.source and x.external_id = m.external_id)`
  const having = state === 'waiting'
    ? `bool_or(m.status = 'pending')`
    : state === 'decided' ? `bool_and(m.status <> 'pending') and bool_or(not ${applied})` : 'true'
  const params: unknown[] = [Math.min(100, filter.limit ?? 25), filter.offset ?? 0]
  let search = ''
  if (filter.search?.trim()) {
    params.push(filter.search.trim())
    search = `and (e.name ilike '%' || $3 || '%')`
  }
  const ids = await ctx.db.query<{ id: string, total: string }>(`select e.id, count(*) over () as total from pipeline.match_review m join pipeline.entities e on e.id = m.candidate_id
    where true ${search} group by e.id, e.name, e.fame, e.fame_override having ${having}
    order by coalesce(e.fame_override, e.fame) desc nulls last, e.name limit $1 offset $2`, params)
  if (ids.length === 0)
    return { total: 0, groups: [] }
  return { total: Number(ids[0]!.total), groups: await groupsFor(ctx.db, careerRelations(ctx.pack), ids.map(r => r.id)) }
}

export async function groupsFor(db: Queryable, relations: string[], candidateIds: string[]): Promise<MatchGroup[]> {
  const candidates = await db.query<{ id: string, name: string, aliases: string[], birthDate: string | null, fame: number | null, dataFame: number | null, role: string | null, sources: Array<{ source: string, externalId: string }> }>(`select e.id, e.name, e.aliases,
    e.birth_date::text as "birthDate", coalesce(e.fame_override, e.fame) as fame, case when e.fame_source = 'seed' then null else e.fame end as "dataFame", e.meta->>'role' as role,
    coalesce((select jsonb_agg(jsonb_build_object('source', x.source, 'externalId', x.external_id) order by x.source) from pipeline.entity_external_ids x where x.entity_id = e.id), '[]') as sources
    from pipeline.entities e where e.id = any($1::text[])`, [candidateIds])
  const records = await db.query<{ candidate: string, source: string, externalId: string, payload: { name: string, aliases?: string[], birthDate?: string, meta?: { article?: string, sitelinks?: number, gameFame?: number } }, score: string, status: MatchStatus, applied: boolean }>(`select m.candidate_id as candidate, m.source,
    m.external_id as "externalId", r.payload, m.score, m.status,
    exists (select 1 from pipeline.entity_external_ids x where x.source = m.source and x.external_id = m.external_id) as applied
    from pipeline.match_review m join pipeline.source_records r on r.source = m.source and r.external_id = m.external_id
    where m.candidate_id = any($1::text[]) order by m.score desc, m.external_id`, [candidateIds])
  const careers = await recordCareers(db, relations, records.map(r => ({ source: r.source, externalId: r.externalId })))
  const known = await entityCareers(db, relations, candidateIds)
  const byId = new Map(candidates.map(c => [c.id, c]))
  return candidateIds.flatMap((id) => {
    const c = byId.get(id)
    if (!c)
      return []
    const mine = records.filter(r => r.candidate === id)
    const sameName = mine.filter(r => matchKey(r.payload.name) === matchKey(c.name))
    const links = sameName.map(r => r.payload.meta?.sitelinks ?? 0).sort((a, b) => b - a)
    const best = links[0] ?? 0
    const standsOut = best > 0 && best >= 3 * (links[1] ?? 0)
    const likely = (r: (typeof mine)[number]) => {
      if (!sameName.includes(r))
        return false
      if (r.source === 'seed')
        return sameName.length === 1 && agrees(r.payload.meta?.gameFame, c.dataFame)
      return standsOut && (r.payload.meta?.sitelinks ?? 0) === best
    }
    return [{
      candidate: { ...c, sources: c.sources.map(s => ({ ...s, url: pageOf(s.source, s.externalId) })), career: known.get(id) ?? [], inGame: c.sources.some(s => s.source === 'seed') },
      namesakes: mine.map(r => ({
        source: r.source,
        externalId: r.externalId,
        name: r.payload.name,
        aliases: r.payload.aliases ?? [],
        birthDate: r.payload.birthDate ?? null,
        url: pageOf(r.source, r.externalId),
        score: Number(r.score),
        status: r.status,
        applied: r.applied,
        career: careers.get(`${r.source}\n${r.externalId}`) ?? [],
        article: r.payload.meta?.article ?? null,
        sitelinks: r.payload.meta?.sitelinks ?? null,
        inGame: r.source === 'seed',
        gameFame: r.payload.meta?.gameFame ?? null,
        likely: likely(r),
      })),
    }]
  })
}

export interface MatchDecision {
  source: string
  externalId: string
  status: MatchStatus
}

type Saved = Array<{ source: string, externalId: string, status: MatchStatus }>

/**
 * Says which records are the candidate and which are someone else (or back to undecided). Nothing joins until the
 * next rebuild, so a decision can be changed or undone until then.
 */
export async function decideMatches(ctx: FeeContext, candidateId: string, decisions: MatchDecision[]): Promise<MatchGroup> {
  if (decisions.length === 0)
    throw new ReviewError('Say which records are the same and which are not.')
  return ctx.db.transaction(async (db) => {
    const [group] = await groupsFor(db, careerRelations(ctx.pack), [candidateId])
    if (!group)
      throw new ReviewError(`There is nobody with the id ${candidateId}.`, 404)
    const said: string[] = []
    for (const decision of decisions) {
      const namesake = group.namesakes.find(n => n.source === decision.source && n.externalId === decision.externalId)
      if (!namesake)
        throw new ReviewError(`${decision.source}:${decision.externalId} is not waiting against ${group.candidate.name}.`, 404)
      if (!['pending', 'same', 'different'].includes(decision.status))
        throw new ReviewError('A decision is same, different or pending.')
      if (namesake.applied)
        throw new ReviewError(`${namesake.name} (${namesake.externalId}) has been joined up by a rebuild already.`, 409)
      if (namesake.status !== decision.status)
        said.push(decision.status === 'same' ? `${namesake.externalId} is them` : decision.status === 'different' ? `${namesake.externalId} is someone else` : `${namesake.externalId} undecided`)
    }
    const before: Saved = group.namesakes.map(n => ({ source: n.source, externalId: n.externalId, status: n.status }))
    for (const decision of decisions)
      await db.query('update pipeline.match_review set status = $3 where source = $1 and external_id = $2', [decision.source, decision.externalId, decision.status])
    const [after] = await groupsFor(db, careerRelations(ctx.pack), [candidateId])
    if (said.length > 0) {
      await record(db, {
        kind: 'match',
        target: candidateId,
        action: 'decide',
        summary: `${group.candidate.name}: ${said.join(', ')}`,
        before,
        after: after!.namesakes.map(n => ({ source: n.source, externalId: n.externalId, status: n.status })),
      })
    }
    return after!
  })
}

registerRestorer('match', async (db, _target, before) => {
  for (const row of before as Saved) {
    const [applied] = await db.query('select 1 from pipeline.entity_external_ids where source = $1 and external_id = $2', [row.source, row.externalId])
    if (applied)
      throw new ReviewError('A rebuild has joined these up already, so the decision cannot be undone here.', 409)
    await db.query('update pipeline.match_review set status = $3 where source = $1 and external_id = $2', [row.source, row.externalId, row.status])
  }
})

/**
 * Says "the same" for every waiting group with a likely match (and "someone else" for the rest of that group). Each
 * group is its own change, so each can be undone. Returns how many groups it decided.
 */
export async function acceptLikely(ctx: FeeContext): Promise<number> {
  const waiting: MatchGroup[] = []
  for (let offset = 0; ; offset += 100) {
    const { groups } = await listMatches(ctx, { state: 'waiting', limit: 100, offset })
    waiting.push(...groups)
    if (groups.length < 100)
      break
  }
  let decided = 0
  for (const group of waiting.filter(g => g.namesakes.filter(n => n.status === 'pending' && n.likely).length === 1)) {
    const decisions = group.namesakes.filter(n => n.status === 'pending').map(n => ({ source: n.source, externalId: n.externalId, status: (n.likely ? 'same' : 'different') as MatchStatus }))
    await decideMatches(ctx, group.candidate.id, decisions)
    decided++
  }
  return decided
}
