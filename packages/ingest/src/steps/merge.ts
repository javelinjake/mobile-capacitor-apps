import type { Queryable } from '../db/db'
import type { StepContext, StepResult } from '../types'
import { inBatches } from '../db/db'

export interface ClaimRow {
  source: string
  subject_id: string
  relation: string
  object_id: string
  start_year: number | null
  end_year: number | null
  qualifiers: Record<string, unknown>
  verdict: 'asserts' | 'denies'
  source_url: string | null
}

export interface MergedFact {
  subject_id: string
  relation: string
  object_id: string
  start_year: number | null
  end_year: number | null
  qualifiers: Record<string, unknown>
  source_count: number
  status: 'single' | 'confirmed' | 'conflict'
  claims: ClaimRow[]
}

const apart = (a: number | null, b: number | null) => a !== null && b !== null && Math.abs(a - b) > 1

/** Appearances and the like add up when one source lists two stints that merge into one fact. */
function combine(claims: ClaimRow[]): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  for (const claim of claims) {
    for (const [key, value] of Object.entries(claim.qualifiers))
      out[key] = typeof value === 'number' ? Math.max(value, Number(out[key] ?? 0)) : out[key] ?? value
  }
  return out
}

/**
 * Claims about one subject, relation and object, grouped into facts. Two are the same fact when their start years are
 * within one year, or either has none. A source that says nothing has denied nothing.
 */
export function mergeClaims(claims: ClaimRow[], settles: ReadonlySet<string> = new Set()): MergedFact[] {
  const sorted = [...claims].sort((a, b) => (a.start_year ?? Infinity) - (b.start_year ?? Infinity) || a.source.localeCompare(b.source))
  const groups: ClaimRow[][] = []
  for (const claim of sorted) {
    const group = groups.find(g => g.some(c => c.start_year === null || claim.start_year === null || Math.abs(c.start_year - claim.start_year) <= 1))
    if (group)
      group.push(claim)
    else
      groups.push([claim])
  }
  return groups.map((group) => {
    // One claim a source: its assertions fold together, and a denial outranks them.
    const bySource = new Map<string, ClaimRow>()
    for (const claim of group) {
      const had = bySource.get(claim.source)
      bySource.set(claim.source, !had ? claim : { ...had, verdict: had.verdict === 'denies' || claim.verdict === 'denies' ? 'denies' : 'asserts', end_year: had.end_year ?? claim.end_year, start_year: had.start_year ?? claim.start_year, qualifiers: combine([had, claim]) })
    }
    const all = [...bySource.values()]
    const asserting = all.filter(c => c.verdict === 'asserts')
    const differ = asserting.some(a => asserting.some(b => apart(a.start_year, b.start_year) || apart(a.end_year, b.end_year)))
    const settling = asserting.filter(c => settles.has(c.source))
    const conflict = all.some(c => c.verdict === 'denies') || (differ && settling.length === 0)
    const first = group[0]!
    // A settling source's dates are taken whole: a spell it leaves open is open. One that gives no dates settles none.
    const dated = settling.filter(c => c.start_year !== null || c.end_year !== null)
    const telling = dated.length > 0 ? dated : asserting
    const starts = telling.map(c => c.start_year).filter(y => y !== null)
    const ends = telling.map(c => c.end_year).filter(y => y !== null)
    // Its details win too; the others only fill what it does not say.
    const qualifiers = settling.length > 0 ? { ...combine(asserting), ...combine(settling) } : combine(asserting)
    return {
      subject_id: first.subject_id,
      relation: first.relation,
      object_id: first.object_id,
      start_year: starts.length > 0 ? Math.min(...starts) : null,
      end_year: ends.length > 0 ? Math.max(...ends) : null,
      qualifiers,
      source_count: asserting.length,
      // Settled but not agreed is one source's word.
      status: conflict ? 'conflict' : asserting.length > 1 && !differ ? 'confirmed' : 'single',
      claims: all,
    }
  })
}

const factKey = (f: { subject_id: string, relation: string, object_id: string, start_year: number | null }) => [f.subject_id, f.relation, f.object_id, f.start_year ?? ''].join('\n')

async function write(tx: Queryable, facts: MergedFact[]): Promise<void> {
  await inBatches(tx, facts.map(({ claims: _, ...fact }) => fact), `insert into pipeline.facts (subject_id, relation, object_id, start_year, end_year, qualifiers, source_count, status)
    select * from jsonb_to_recordset($1::jsonb) as r(subject_id text, relation text, object_id text, start_year int, end_year int, qualifiers jsonb, source_count int, status text)
    on conflict (subject_id, relation, object_id, start_year) do update set end_year = excluded.end_year, qualifiers = excluded.qualifiers, source_count = excluded.source_count, status = excluded.status`)
  const ids = new Map((await tx.query<{ id: string, subject_id: string, relation: string, object_id: string, start_year: number | null }>('select id, subject_id, relation, object_id, start_year from pipeline.facts'))
    .map(row => [factKey(row), Number(row.id)]))
  const stale = new Set(ids.keys())
  facts.forEach(fact => stale.delete(factKey(fact)))
  await inBatches(tx, [...stale].map(key => ({ id: ids.get(key)! })), 'delete from pipeline.facts where id in (select id from jsonb_to_recordset($1::jsonb) as r(id bigint))')
  await tx.query('delete from pipeline.fact_claims')
  await inBatches(tx, facts.flatMap(fact => fact.claims.map(c => ({ fact_id: ids.get(factKey(fact))!, source: c.source, verdict: c.verdict, start_year: c.start_year, end_year: c.end_year, qualifiers: c.qualifiers, source_url: c.source_url }))), `insert into pipeline.fact_claims (fact_id, source, verdict, start_year, end_year, qualifiers, source_url)
    select * from jsonb_to_recordset($1::jsonb) as r(fact_id bigint, source text, verdict text, start_year int, end_year int, qualifiers jsonb, source_url text)`)
}

/** Rebuilds facts and their backing from what the sources said. A fact keeps its id while it still holds. */
export async function mergeFacts(ctx: StepContext): Promise<StepResult> {
  const counts = { facts: 0, single: 0, confirmed: 0, conflict: 0, unmatchedClaims: 0 }
  await ctx.db.transaction(async (tx) => {
    const rows = await tx.query<ClaimRow>(`select f.source, s.entity_id as subject_id, f.relation, o.entity_id as object_id, f.start_year, f.end_year, f.qualifiers, f.verdict, f.source_url
      from pipeline.source_facts f
      join pipeline.entity_external_ids s on s.source = f.source and s.external_id = f.subject_external_id
      join pipeline.entity_external_ids o on o.source = f.source and o.external_id = f.object_external_id`)
    const [total] = await tx.query<{ n: string }>('select count(*) as n from pipeline.source_facts')
    counts.unmatchedClaims = Number(total!.n) - rows.length
    const triples = new Map<string, ClaimRow[]>()
    for (const row of rows) {
      const key = [row.subject_id, row.relation, row.object_id].join('\n')
      const list = triples.get(key)
      if (list)
        list.push(row)
      else
        triples.set(key, [row])
    }
    const settles = new Set(Object.entries(ctx.config.sources).filter(([, s]) => s.settles).map(([id]) => id))
    const facts = [...triples.values()].flatMap(claims => mergeClaims(claims, settles))
    for (const fact of facts)
      counts[fact.status] += 1
    counts.facts = facts.length
    await write(tx, facts)
  })
  ctx.log(`Merged ${counts.facts} facts: ${counts.confirmed} confirmed, ${counts.single} single, ${counts.conflict} in conflict.`)
  return { step: 'merge', counts, notes: [] }
}
