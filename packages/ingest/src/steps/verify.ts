import type { Queryable } from '../db/db'
import type { Registry } from '../registry'
import type { Claim, EntityRef, StepContext, StepResult } from '../types'

async function claimsFor(db: Queryable, factIds: number[]): Promise<Claim[]> {
  const rows = await db.query<{ id: string, relation: string, start_year: number | null, end_year: number | null, subject: EntityRef, object: EntityRef }>(
    `with refs as (select e.id, jsonb_build_object('id', e.id, 'kind', e.kind, 'name', e.name, 'meta', e.meta,
       'externalIds', coalesce((select jsonb_object_agg(x.source, x.external_id) from pipeline.entity_external_ids x where x.entity_id = e.id), '{}')) as ref from pipeline.entities e)
     select f.id, f.relation, f.start_year, f.end_year, s.ref as subject, o.ref as object from pipeline.facts f
     join refs s on s.id = f.subject_id join refs o on o.id = f.object_id where f.id in (select value::bigint from jsonb_array_elements_text($1::jsonb))`,
    [JSON.stringify(factIds)],
  )
  return rows.map(r => ({ factId: Number(r.id), relation: r.relation, subject: r.subject, object: r.object, startYear: r.start_year ?? undefined, endYear: r.end_year ?? undefined }))
}

/** Records a source's verdicts on facts and recounts who backs them. */
export async function recordVerdicts(db: Queryable, source: string, verdicts: Array<{ factId: number, verdict: 'confirms' | 'denies' }>): Promise<void> {
  for (const { factId, verdict } of verdicts) {
    await db.query(`insert into pipeline.fact_claims (fact_id, source, verdict) values ($1, $2, $3)
      on conflict (fact_id, source) do update set verdict = excluded.verdict, fetched_at = now()`, [factId, source, verdict === 'confirms' ? 'asserts' : 'denies'])
    await db.query(`update pipeline.facts f set source_count = c.asserts,
      status = case when c.denies > 0 or f.status = 'conflict' then 'conflict' when c.asserts > 1 then 'confirmed' else 'single' end
      from (select count(*) filter (where verdict = 'asserts') as asserts, count(*) filter (where verdict = 'denies') as denies from pipeline.fact_claims where fact_id = $1) c
      where f.id = $1`, [factId])
    // The verdict is kept as a source claim too, so rebuilding facts does not forget it.
    await db.query(`insert into pipeline.source_facts (source, subject_external_id, relation, object_external_id, start_year, end_year, verdict)
      select $2, s.external_id, f.relation, o.external_id, f.start_year, f.end_year, $3 from pipeline.facts f
      join pipeline.entity_external_ids s on s.entity_id = f.subject_id and s.source = $2
      join pipeline.entity_external_ids o on o.entity_id = f.object_id and o.source = $2
      where f.id = $1 on conflict (source, subject_external_id, relation, object_external_id, start_year) do update set verdict = excluded.verdict`, [factId, source, verdict === 'confirms' ? 'asserts' : 'denies'])
  }
}

/** Sends facts to every other source that can check them, a targeted lookup each. */
export async function verifyFacts(ctx: StepContext & { registry: Registry }, options: { factIds: number[], minSources: number }): Promise<StepResult> {
  const counts = { asked: 0, confirmed: 0, denied: 0 }
  const checkers = ctx.registry.active.filter(a => a.verify)
  for (const adapter of checkers) {
    // Only what is still short of backing, and only what this source has not already spoken on.
    const open = await ctx.db.query<{ id: string }>(
      `select f.id from pipeline.facts f where f.id in (select value::bigint from jsonb_array_elements_text($1::jsonb)) and f.source_count < $2
       and not exists (select 1 from pipeline.fact_claims c where c.fact_id = f.id and c.source = $3)`,
      [JSON.stringify(options.factIds), options.minSources, adapter.id],
    )
    if (open.length === 0)
      continue
    const claims = await claimsFor(ctx.db, open.map(r => Number(r.id)))
    const verdicts = await adapter.verify!(claims)
    counts.asked += claims.length
    const spoken = claims.flatMap((claim, i) => (verdicts[i] === 'confirms' || verdicts[i] === 'denies' ? [{ factId: claim.factId, verdict: verdicts[i] }] : []))
    counts.confirmed += spoken.filter(v => v.verdict === 'confirms').length
    counts.denied += spoken.filter(v => v.verdict === 'denies').length
    await recordVerdicts(ctx.db, adapter.id, spoken as Array<{ factId: number, verdict: 'confirms' | 'denies' }>)
  }
  return { step: 'verify', counts, notes: checkers.length === 0 ? ['No active source can check facts.'] : [] }
}
