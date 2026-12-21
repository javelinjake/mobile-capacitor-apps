import type { Db } from '../src/db/db'
import type { ClaimRow } from '../src/steps/merge'
import type { Domain, PipelineConfig, RawEntity, StepContext } from '../src/types'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { migrate } from '../src/db/migrate'
import { ingestMigrations } from '../src/db/migrations'
import { buildRegistry } from '../src/registry'
import { applyFame, loadFame, scaleFame } from '../src/steps/fame'
import { storePage } from '../src/steps/ingest'
import { mergeClaims, mergeFacts } from '../src/steps/merge'
import { reconcile } from '../src/steps/reconcile'
import { recordVerdicts } from '../src/steps/verify'
import { memoryDb } from '../src/testing'

const config: PipelineConfig = { sources: { one: { enabled: true, trust: 2 }, two: { enabled: true, trust: 1 }, off: { enabled: false }, keyed: { enabled: true, keyEnv: 'KEY' } }, verification: { minSources: 1 }, fame: { priority: ['one', 'two'], floor: 100, ceilingQuantile: 0.999 } }
const domain: Domain = { personKinds: ['person'], nameIsIdentity: ['country'] }
const adapter = (id: string, configured = true) => ({ id, provides: [], isConfigured: () => configured })
const registry = buildRegistry([adapter('one'), adapter('two'), adapter('off'), adapter('keyed', false)], config, {})

const person = (source: string, externalId: string, name: string, birthDate?: string): RawEntity => ({ source, externalId, kind: 'person', name, birthDate })
const club = (source: string, externalId: string, name: string, country = 'england'): RawEntity => ({ source, externalId, kind: 'club', name, country })

let db: Db
let ctx: StepContext & { registry: typeof registry, domain: Domain }
beforeEach(async () => {
  db = memoryDb()
  await migrate(db, ingestMigrations)
  ctx = { db, config, log: () => {}, registry, domain }
})
afterEach(() => db.close())

const names = async () => (await db.query<{ name: string, n: string }>('select e.name, count(x.*) as n from pipeline.entities e join pipeline.entity_external_ids x on x.entity_id = e.id group by e.id, e.name order by e.id')).map(r => `${r.name} ${r.n}`)

describe('the registry', () => {
  it('skips what is off, unconfigured or missing, saying so', () => {
    expect(registry.active.map(a => a.id)).toEqual(['one', 'two'])
    expect(registry.notices.join('\n')).toMatch(/off is switched off[\s\S]*keyed is not configured \(set KEY\)/)
    expect(buildRegistry([], config, {}).notices).toHaveLength(4)
  })
})

describe('reconcile', () => {
  it('makes one entity of a person two sources know', async () => {
    await storePage(db, { entities: [person('one', '1', 'Alan Shearer', '1970-08-13'), person('two', 'x', 'Alan Shearer', '1970-08-13')], facts: [], cursor: {} })
    await reconcile(ctx)
    expect(await names()).toEqual(['Alan Shearer 2'])
  })

  it('keeps namesakes apart and queues what it cannot tell', async () => {
    await storePage(db, { entities: [person('one', '1', 'Gary Stevens', '1963-03-27'), person('one', '2', 'Gary Stevens', '1962-03-30'), person('two', 'x', 'Gary Stevens')], facts: [], cursor: {} })
    const result = await reconcile(ctx)
    expect(result.counts).toMatchObject({ created: 2, queued: 1 })
    expect((await db.query<{ id: string }>('select id from pipeline.entities order by id')).map(r => r.id)).toEqual(['gary-stevens', 'gary-stevens-1962'])
  })

  it('follows a person\'s decision, and is safe to run again', async () => {
    await storePage(db, { entities: [person('one', '1', 'Gary Stevens', '1963-03-27'), person('two', 'x', 'Gary Stevens')], facts: [], cursor: {} })
    await reconcile(ctx)
    await db.query(`update pipeline.match_review set status = 'same'`)
    await reconcile(ctx)
    await reconcile(ctx)
    expect(await names()).toEqual(['Gary Stevens 2'])
  })

  it('matches on a shared id before any name', async () => {
    await storePage(db, { entities: [person('one', '1', 'Edson Arantes', '1940-10-23'), { ...person('two', 'x', 'Pelé'), otherIds: { one: '1' } }], facts: [], cursor: {} })
    await reconcile(ctx)
    expect(await names()).toEqual(['Edson Arantes 2'])
  })
})

const claim = (source: string, start: number | null, end: number | null, verdict: ClaimRow['verdict'] = 'asserts'): ClaimRow => ({ source, subject_id: 's', relation: 'r', object_id: 'o', start_year: start, end_year: end, qualifiers: {}, verdict, source_url: null })

describe('merge', () => {
  it('reads one source as single and two as confirmed', () => {
    expect(mergeClaims([claim('one', 1996, 2006)])[0]).toMatchObject({ status: 'single', source_count: 1 })
    expect(mergeClaims([claim('one', 1996, 2006), claim('two', 1997, 2006)])).toMatchObject([{ status: 'confirmed', source_count: 2, start_year: 1996 }])
  })

  it('calls a denial, or dates over a year apart, a conflict', () => {
    expect(mergeClaims([claim('one', 1996, 2006), claim('two', 1996, 2006, 'denies')])[0]!.status).toBe('conflict')
    expect(mergeClaims([claim('one', 1996, 2006), claim('two', 1996, 2001)])[0]!.status).toBe('conflict')
  })

  it('keeps a fact\'s id when rebuilt, and remembers a later verdict', async () => {
    await storePage(db, { entities: [person('one', '1', 'A Person', '1970-01-01'), club('one', 'c', 'A Club'), person('two', 'x', 'A Person', '1970-01-01'), club('two', 'y', 'A Club')], facts: [{ source: 'one', subject: { externalId: '1' }, relation: 'played_for', object: { externalId: 'c' }, startYear: 1990 }], cursor: {} })
    await reconcile(ctx)
    await mergeFacts(ctx)
    const [before] = await db.query<{ id: string }>('select id from pipeline.facts')
    await recordVerdicts(db, 'two', [{ factId: Number(before!.id), verdict: 'confirms' }])
    await mergeFacts(ctx)
    expect(await db.query('select id, status, source_count from pipeline.facts')).toEqual([{ id: before!.id, status: 'confirmed', source_count: 2 }])
  })
})

describe('fame', () => {
  it('scales counts on a log scale from 1 to 100', () => {
    expect([50, 100, 1000, 10000, 99999].map(n => scaleFame(n, 100, 10000))).toEqual([1, 1, 50, 100, 100])
  })

  it('takes the preferred source and never touches a hand-set figure', async () => {
    await storePage(db, { entities: [person('one', '1', 'A Person'), person('one', '2', 'B Person')], facts: [], cursor: {} })
    await reconcile(ctx)
    await db.query(`insert into pipeline.fame_records (source, entity_id, fame) values ('two', 'a-person', 10), ('one', 'a-person', 90), ('two', 'b-person', 40)`)
    await db.query(`update pipeline.entities set fame_override = 7 where id = 'b-person'`)
    await applyFame(ctx)
    expect(await db.query('select fame, fame_source, fame_override from pipeline.entities order by id')).toEqual([{ fame: 90, fame_source: 'one', fame_override: null }, { fame: 40, fame_source: 'two', fame_override: 7 }])
  })

  it('asks only the sources named, while every stored figure still counts', async () => {
    await storePage(db, { entities: [person('one', '1', 'A Person')], facts: [], cursor: {} })
    await reconcile(ctx)
    await db.query(`insert into pipeline.fame_records (source, entity_id, fame) values ('two', 'a-person', 30)`)
    const asked: string[] = []
    const famous = (id: string) => ({ ...adapter(id), provides: ['fame' as const], async* loadFame(refs: Array<{ id: string }>) {
      asked.push(id)
      yield refs.map(r => ({ entityId: r.id, fame: 60 }))
    } })
    const both = { ...ctx, registry: buildRegistry([famous('one'), famous('two')], config, {}) }
    await loadFame(both, { sources: ['two'] })
    expect(asked).toEqual([])
    await loadFame(both, { sources: ['one'] })
    expect(asked).toEqual(['one'])
    expect(await db.query('select fame, fame_source from pipeline.entities')).toEqual([{ fame: 60, fame_source: 'one' }])
  })
})

describe('a source that settles', () => {
  it('has its dates and details taken where sources disagree, and that is no conflict', () => {
    const claims = [claim('one', 1996, 1997), { ...claim('two', 1996, 2006), qualifiers: { appearances: 90 } }]
    expect(mergeClaims(claims)[0]).toMatchObject({ status: 'conflict' })
    expect(mergeClaims(claims, new Set(['two']))).toMatchObject([{ status: 'single', source_count: 2, start_year: 1996, end_year: 2006, qualifiers: { appearances: 90 } }])
    expect(mergeClaims([claim('one', 1996, 2006), claim('two', 1996, 2006)], new Set(['two']))).toMatchObject([{ status: 'confirmed' }])
  })

  it('leaves a spell it holds open as open, and settles no dates it does not give', () => {
    const open = { ...claim('two', 2019, 2019), end_year: null }
    expect(mergeClaims([claim('one', 2019, 2022), open], new Set(['two']))[0]).toMatchObject({ start_year: 2019, end_year: null })
    const undated = { ...claim('two', 0, 0), start_year: null, end_year: null }
    expect(mergeClaims([claim('one', 1996, 2006), undated], new Set(['two']))[0]).toMatchObject({ start_year: 1996, end_year: 2006 })
  })
})

describe('a record that only follows another', () => {
  it('waits with it rather than asking a person twice, and keeps what an earlier page said', async () => {
    await storePage(db, { entities: [person('two', 'seeded', 'Sam Hill')], facts: [], cursor: {} })
    await reconcile(ctx)
    await storePage(db, { entities: [person('one', 'Q1', 'Sam Hill', '1970-01-01'), { ...person('two', 'w1', 'Sam Hill'), otherIds: { one: 'Q1' } }], facts: [], cursor: {} })
    await reconcile(ctx)
    expect(await db.query('select source, external_id from pipeline.match_review')).toEqual([{ source: 'one', external_id: 'Q1' }])
    await storePage(db, { entities: [person('one', 'Q1', 'Sam Hill')], facts: [], cursor: {} })
    expect(await db.query(`select payload->>'birthDate' as born from pipeline.source_records where external_id = 'Q1'`)).toEqual([{ born: '1970-01-01' }])
  })
})
