import type { Queryable } from '../db/db'
import type { Registry } from '../registry'
import type { Page, Scope, StepContext, StepResult } from '../types'
import { inBatches } from '../db/db'
import { finishRun, saveCursor, startRun } from '../runs'

export interface IngestOptions {
  scope: Scope
  /** Only this source. */
  source?: string
  /** Start again instead of resuming an unfinished run. */
  fresh?: boolean
}

export async function storePage(db: Queryable, page: Page): Promise<void> {
  const entities = [...new Map(page.entities.map(e => [`${e.source}\n${e.externalId}`, { source: e.source, external_id: e.externalId, kind: e.kind, payload: e }])).values()]
  await inBatches(db, entities, `insert into pipeline.source_records (source, external_id, kind, payload)
    select source, external_id, kind, payload from jsonb_to_recordset($1::jsonb) as r(source text, external_id text, kind text, payload jsonb)
    on conflict (source, external_id) do update set kind = excluded.kind, fetched_at = now(),
    payload = source_records.payload || excluded.payload || jsonb_build_object('meta', coalesce(source_records.payload->'meta', '{}') || coalesce(excluded.payload->'meta', '{}'))`)
  const facts = [...new Map(page.facts.map(f => [[f.source, f.subject.externalId, f.relation, f.object.externalId, f.startYear ?? ''].join('\n'), {
    source: f.source,
    subject_external_id: f.subject.externalId,
    relation: f.relation,
    object_external_id: f.object.externalId,
    start_year: f.startYear ?? null,
    end_year: f.endYear ?? null,
    qualifiers: f.qualifiers ?? {},
    source_url: f.sourceUrl ?? null,
  }])).values()]
  await inBatches(db, facts, `insert into pipeline.source_facts (source, subject_external_id, relation, object_external_id, start_year, end_year, qualifiers, source_url)
    select * from jsonb_to_recordset($1::jsonb) as r(source text, subject_external_id text, relation text, object_external_id text, start_year int, end_year int, qualifiers jsonb, source_url text)
    on conflict (source, subject_external_id, relation, object_external_id, start_year)
    do update set end_year = excluded.end_year, qualifiers = excluded.qualifiers, source_url = excluded.source_url, fetched_at = now()`)
}

/** Runs every active adapter that loads, and stores what it says. A page and its cursor are saved together. */
export async function ingest(ctx: StepContext & { registry: Registry }, options: IngestOptions): Promise<StepResult> {
  const { db, log, registry } = ctx
  const notes = [...registry.notices]
  notes.forEach(log)
  if (!registry.active.some(a => a.provides.includes('entities') && a.provides.includes('facts')))
    throw new Error('No enabled source provides entities and facts. Switch one on in the pipeline config.')
  const adapters = registry.active.filter(a => a.load && (!options.source || a.id === options.source))
  if (options.source && adapters.length === 0)
    throw new Error(`Source ${options.source} is not active or loads nothing.`)

  const counts: Record<string, number> = { entities: 0, facts: 0, pages: 0, failedSources: 0 }
  for (const adapter of adapters) {
    const run = await startRun(db, { step: 'ingest', source: adapter.id, scope: options.scope.name }, options)
    if (run.resumeFrom)
      log(`${adapter.id}: resuming where it stopped.`)
    const mine = { entities: 0, facts: 0, pages: 0 }
    try {
      for await (const page of adapter.load!(options.scope, run.resumeFrom)) {
        await db.transaction(async (tx) => {
          await storePage(tx, page)
          mine.entities += page.entities.length
          mine.facts += page.facts.length
          mine.pages += 1
          await saveCursor(tx, run.id, page.cursor, mine)
        })
        log(`${adapter.id}: page ${mine.pages}, ${page.entities.length} entities, ${page.facts.length} facts.`)
      }
      await finishRun(db, run.id, mine)
    }
    catch (error) {
      await finishRun(db, run.id, mine, error instanceof Error ? error.message : String(error))
      throw error
    }
    finally {
      counts.entities! += mine.entities
      counts.facts! += mine.facts
      counts.pages! += mine.pages
    }
  }
  return { step: 'ingest', counts, notes }
}
