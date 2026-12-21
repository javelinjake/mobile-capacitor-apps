import type { Registry } from '../registry'
import type { EntityRef, PipelineConfig, StepContext, StepResult } from '../types'
import { inBatches } from '../db/db'

/** A raw count on a log scale: `floor` and below reads 1, `ceiling` and above reads 100. */
export function scaleFame(raw: number, floor: number, ceiling: number): number {
  if (ceiling <= floor)
    return raw > floor ? 100 : 1
  const at = (Math.log(Math.max(raw, floor)) - Math.log(floor)) / (Math.log(ceiling) - Math.log(floor))
  return Math.round(1 + 99 * Math.min(1, Math.max(0, at)))
}

export interface FameOptions {
  /** Ask again for entities that already have a figure from the source. */
  refresh?: boolean
  /** Only these fame sources look anything up; the figures others gave before still count. */
  sources?: string[]
}

async function fetchFame(ctx: StepContext & { registry: Registry }, options: FameOptions, counts: Record<string, number>) {
  for (const adapter of ctx.registry.active.filter(a => a.loadFame && (!options.sources || options.sources.includes(a.id)))) {
    const entities = await ctx.db.query<{ id: string, kind: string, name: string, meta: Record<string, unknown>, ids: Record<string, string> }>(
      `select e.id, e.kind, e.name, e.meta, coalesce((select jsonb_object_agg(x.source, x.external_id) from pipeline.entity_external_ids x where x.entity_id = e.id), '{}') as ids
       from pipeline.entities e where $2 or not exists (select 1 from pipeline.fame_records f where f.entity_id = e.id and f.source = $1) order by e.id`,
      [adapter.id, !!options.refresh],
    )
    const refs: EntityRef[] = entities.map(e => ({ id: e.id, kind: e.kind, name: e.name, meta: e.meta, externalIds: e.ids }))
    if (refs.length === 0)
      continue
    ctx.log(`${adapter.id}: fame for ${refs.length} entities.`)
    // Saved batch by batch, so a stopped run carries on from the entities still without a figure.
    for await (const batch of adapter.loadFame!(refs)) {
      await inBatches(ctx.db, batch.map(r => ({ entity_id: r.entityId, raw: r.raw ?? null, fame: r.fame ?? null })), `insert into pipeline.fame_records (source, entity_id, raw, fame)
        select $2, entity_id, raw, fame from jsonb_to_recordset($1::jsonb) as r(entity_id text, raw numeric, fame int)
        on conflict (source, entity_id) do update set raw = excluded.raw, fame = excluded.fame, fetched_at = now()`, [adapter.id])
      counts.fetched! += batch.length
    }
  }
}

export async function applyFame(ctx: StepContext, config: PipelineConfig['fame'] = ctx.config.fame): Promise<number> {
  const rows = await ctx.db.query<{ entity_id: string, source: string, kind: string, raw: string | null, fame: number | null }>(
    'select f.entity_id, f.source, e.kind, f.raw, f.fame from pipeline.fame_records f join pipeline.entities e on e.id = f.entity_id',
  )
  const ceilings = new Map<string, number>()
  const raws = new Map<string, number[]>()
  for (const row of rows) {
    if (row.raw !== null)
      raws.set(`${row.source}\n${row.kind}`, [...raws.get(`${row.source}\n${row.kind}`) ?? [], Number(row.raw)])
  }
  for (const [key, values] of raws) {
    values.sort((a, b) => a - b)
    ceilings.set(key, values[Math.min(values.length - 1, Math.floor(values.length * config.ceilingQuantile))]!)
  }
  const rank = (source: string) => (config.priority.includes(source) ? config.priority.indexOf(source) : config.priority.length)
  const best = new Map<string, { id: string, fame: number, source: string }>()
  for (const row of rows) {
    const fame = row.fame ?? (row.raw === null ? null : scaleFame(Number(row.raw), config.floors?.[row.source] ?? config.floor, config.ceilings?.[row.source] ?? ceilings.get(`${row.source}\n${row.kind}`)!))
    const had = best.get(row.entity_id)
    if (fame !== null && (!had || rank(row.source) < rank(had.source)))
      best.set(row.entity_id, { id: row.entity_id, fame, source: row.source })
  }
  await inBatches(ctx.db, [...best.values()], `update pipeline.entities e set fame = r.fame, fame_source = r.source, updated_at = now()
    from jsonb_to_recordset($1::jsonb) as r(id text, fame int, source text) where e.id = r.id`)
  return best.size
}

/** Sets fame from 1 to 100 from whichever fame sources are on. A hand-set override is never touched. */
export async function loadFame(ctx: StepContext & { registry: Registry }, options: FameOptions = {}): Promise<StepResult> {
  const counts: Record<string, number> = { fetched: 0, famed: 0 }
  await fetchFame(ctx, options, counts)
  counts.famed = await applyFame(ctx)
  ctx.log(`Fame set on ${counts.famed} entities.`)
  return { step: 'fame', counts, notes: [] }
}
