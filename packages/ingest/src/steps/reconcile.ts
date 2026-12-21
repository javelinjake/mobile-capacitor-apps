import type { Queryable } from '../db/db'
import type { Registry } from '../registry'
import type { Domain, MatchCandidate, RawEntity, StepContext, StepResult } from '../types'
import { inBatches } from '../db/db'
import { freeId, matchKey } from '../names'

interface Entity extends MatchCandidate {
  aliases: string[]
  /** The trust of the source whose name and details the entity carries. */
  trust: number
  sources: Set<string>
  dirty: boolean
}

const idKey = (source: string, externalId: string) => `${source}\n${externalId}`

class Index {
  readonly entities = new Map<string, Entity>()
  readonly external = new Map<string, string>()
  readonly names = new Map<string, Set<string>>()
  readonly newIds: Array<{ source: string, external_id: string, entity_id: string }> = []

  addName(id: string, name: string) {
    const key = matchKey(name)
    const set = this.names.get(key) ?? new Set()
    set.add(id)
    this.names.set(key, set)
  }

  link(source: string, externalId: string, entityId: string) {
    const key = idKey(source, externalId)
    if (this.external.has(key))
      return
    this.external.set(key, entityId)
    this.entities.get(entityId)!.sources.add(source)
    this.newIds.push({ source, external_id: externalId, entity_id: entityId })
  }
}

async function loadIndex(db: Queryable, trustOf: (id: string) => number): Promise<Index> {
  const index = new Index()
  const rows = await db.query<{ id: string, kind: string, name: string, aliases: string[], birth_date: string | null, meta: Record<string, unknown> }>(
    'select id, kind, name, aliases, birth_date::text as birth_date, meta from pipeline.entities',
  )
  for (const row of rows) {
    index.entities.set(row.id, { id: row.id, kind: row.kind, name: row.name, aliases: row.aliases, birthDate: row.birth_date, meta: row.meta, trust: Number(row.meta.trust ?? 1), sources: new Set(), dirty: false })
    index.addName(row.id, row.name)
    row.aliases.forEach(alias => index.addName(row.id, alias))
  }
  for (const row of await db.query<{ source: string, external_id: string, entity_id: string }>('select source, external_id, entity_id from pipeline.entity_external_ids')) {
    index.external.set(idKey(row.source, row.external_id), row.entity_id)
    const entity = index.entities.get(row.entity_id)!
    entity.sources.add(row.source)
    entity.trust = Math.max(entity.trust, trustOf(row.source))
  }
  return index
}

/** Adds what a record says to its entity. A more trusted source names it; any source fills gaps. */
function absorb(index: Index, entity: Entity, record: RawEntity, trust: number) {
  const aliases = new Set(entity.aliases)
  if (trust > entity.trust) {
    if (entity.name !== record.name)
      aliases.add(entity.name)
    entity.name = record.name
    entity.meta = { ...entity.meta, ...record.meta, country: record.country ?? entity.meta.country }
    entity.birthDate = record.birthDate ?? entity.birthDate
    entity.trust = trust
  }
  else {
    if (record.name !== entity.name)
      aliases.add(record.name)
    entity.meta = { ...record.meta, ...entity.meta, country: entity.meta.country ?? record.country }
    entity.birthDate = entity.birthDate ?? record.birthDate ?? null
  }
  record.aliases?.forEach(alias => aliases.add(alias))
  aliases.delete(entity.name)
  // Aliases a person took away stay away, whichever source gives them again.
  const dropped = Array.isArray(entity.meta.droppedAliases) ? entity.meta.droppedAliases as string[] : []
  dropped.forEach(alias => aliases.delete(alias))
  entity.aliases = [...aliases].sort()
  entity.meta.trust = entity.trust
  entity.dirty = true
  index.addName(entity.id, entity.name)
  entity.aliases.forEach(alias => index.addName(entity.id, alias))
}

type Outcome = { match: Entity } | { queue: Entity, score: number } | { create: true }

/** The order that matters: a shared id, then name with a birth date or country, then a person decides. */
function decide(index: Index, record: RawEntity, domain: Domain): Outcome {
  for (const [source, externalId] of Object.entries(record.otherIds ?? {})) {
    const id = index.external.get(idKey(source, externalId))
    if (id)
      return { match: index.entities.get(id)! }
  }
  const isPerson = domain.personKinds.includes(record.kind)
  const found = new Set<string>()
  for (const name of [record.name, ...(record.aliases ?? [])])
    index.names.get(matchKey(name))?.forEach(id => found.add(id))
  // A source never matches itself: two of its ids are two things.
  const candidates = [...found].map(id => index.entities.get(id)!).filter(e => e.kind === record.kind && !e.sources.has(record.source))
  if (candidates.length === 0)
    return { create: true }

  const named = candidates.filter(e => matchKey(e.name) === matchKey(record.name))
  if (domain.nameIsIdentity.includes(record.kind) && named.length === 1)
    return { match: named[0]! }
  const certain = named.filter(e => isPerson
    ? !!record.birthDate && e.birthDate === record.birthDate
    : !!record.country && e.meta.country === record.country)
  if (certain.length === 1)
    return { match: certain[0]! }

  const auto = domain.autoMatch?.(record, candidates)
  if (auto)
    return { match: index.entities.get(auto)! }

  // An alias alone is weak evidence (many players are "Smith"): only a shared full name, or an alias with the same
  // birth date, is worth a person's time.
  const near = named[0] ?? (isPerson && record.birthDate ? candidates.find(e => e.birthDate === record.birthDate) : undefined)
  if (!near)
    return { create: true }
  const score = isPerson && record.birthDate && near.birthDate === record.birthDate ? 0.8 : record.birthDate && near.birthDate ? 0.3 : 0.5
  return { queue: near, score }
}

function create(index: Index, record: RawEntity, trust: number): Entity {
  const id = freeId(record.name, index.entities, record.birthDate?.slice(0, 4))
  const entity: Entity = { id, kind: record.kind, name: record.name, aliases: [], birthDate: record.birthDate ?? null, meta: {}, trust: 0, sources: new Set(), dirty: true }
  index.entities.set(id, entity)
  absorb(index, entity, record, trust)
  return entity
}

async function save(db: Queryable, index: Index): Promise<void> {
  const dirty = [...index.entities.values()].filter(e => e.dirty).map(e => ({ id: e.id, kind: e.kind, name: e.name, aliases: e.aliases, birth_date: e.birthDate, meta: e.meta }))
  await inBatches(db, dirty, `insert into pipeline.entities (id, kind, name, aliases, birth_date, meta)
    select id, kind, name, array(select jsonb_array_elements_text(aliases)), birth_date::date, meta
    from jsonb_to_recordset($1::jsonb) as r(id text, kind text, name text, aliases jsonb, birth_date text, meta jsonb)
    on conflict (id) do update set name = excluded.name, aliases = excluded.aliases, birth_date = excluded.birth_date, meta = excluded.meta, updated_at = now()`)
  await inBatches(db, index.newIds, `insert into pipeline.entity_external_ids (source, external_id, entity_id)
    select * from jsonb_to_recordset($1::jsonb) as r(source text, external_id text, entity_id text) on conflict do nothing`)
}

/**
 * Gives every source record an entity, or queues it. Records are taken least trusted last, except that sources which
 * only point at others (the config's order decides) come after the ones they point at. Safe to run again.
 */
export async function reconcile(ctx: StepContext & { registry: Registry, domain: Domain }): Promise<StepResult> {
  const { db, log, registry, domain } = ctx
  const order = Object.keys(ctx.config.sources)
  const counts = { matched: 0, created: 0, queued: 0, updated: 0 }
  await db.transaction(async (tx) => {
    const index = await loadIndex(tx, registry.trustOf)
    const reviews = new Map((await tx.query<{ source: string, external_id: string, candidate_id: string | null, status: string }>('select source, external_id, candidate_id, status from pipeline.match_review'))
      .map(row => [idKey(row.source, row.external_id), row]))
    const records = await tx.query<{ source: string, payload: RawEntity }>('select source, payload from pipeline.source_records order by source, external_id')
    records.sort((a, b) => order.indexOf(a.source) - order.indexOf(b.source))
    const queue: Array<{ source: string, external_id: string, candidate_id: string, score: number }> = []
    const waiting = new Set<string>()

    for (const { source, payload: record } of records) {
      const trust = registry.trustOf(source)
      const key = idKey(source, record.externalId)
      const known = index.external.get(key)
      const review = reviews.get(key)
      let entity: Entity
      if (known) {
        entity = index.entities.get(known)!
        absorb(index, entity, record, trust)
        counts.updated += 1
      }
      else if (review?.status === 'same' && review.candidate_id) {
        entity = index.entities.get(review.candidate_id)!
        absorb(index, entity, record, trust)
        counts.matched += 1
      }
      else {
        const outcome: Outcome = review?.status === 'different' ? { create: true } : decide(index, record, domain)
        if ('queue' in outcome) {
          // A record that only follows one already waiting for a person waits with it: one question, asked once.
          if (Object.entries(record.otherIds ?? {}).some(([other, externalId]) => waiting.has(idKey(other, externalId))))
            continue
          waiting.add(key)
          queue.push({ source, external_id: record.externalId, candidate_id: outcome.queue.id, score: outcome.score })
          counts.queued += 1
          continue
        }
        if ('match' in outcome) {
          entity = outcome.match
          absorb(index, entity, record, trust)
          counts.matched += 1
        }
        else {
          entity = create(index, record, trust)
          counts.created += 1
        }
      }
      index.link(source, record.externalId, entity.id)
      for (const [other, externalId] of Object.entries(record.otherIds ?? {}))
        index.link(other, externalId, entity.id)
    }

    await save(tx, index)
    // A record matched since it was queued leaves the queue; a decision already made is kept.
    await tx.query(`delete from pipeline.match_review m where status = 'pending' and exists
      (select 1 from pipeline.entity_external_ids x where x.source = m.source and x.external_id = m.external_id)`)
    await inBatches(tx, queue, `insert into pipeline.match_review (source, external_id, candidate_id, score)
      select * from jsonb_to_recordset($1::jsonb) as r(source text, external_id text, candidate_id text, score numeric)
      on conflict (source, external_id) do update set candidate_id = excluded.candidate_id, score = excluded.score where pipeline.match_review.status = 'pending'`)
  })
  log(`Reconciled: ${counts.created} new, ${counts.matched} matched, ${counts.updated} already known, ${counts.queued} queued for review.`)
  return { step: 'reconcile', counts, notes: [] }
}
