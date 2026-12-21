import type { SourceAdapter, WikidataClient } from '@ld/ingest'
import type { FullContext } from '../src/context'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { importFromWikidata, searchWikidata } from '../src/packs/football/wikidata-people'
import { addAnswer } from '../src/review/edit'
import { acceptLikely, agrees, decideMatches, listMatches } from '../src/review/matches'
import { createPerson, editPerson, getPerson } from '../src/review/people'
import { undo } from '../src/review/undo'
import { run } from '../src/steps/run'
import { LIST, SCOPE, worldContext } from './world'

/** A second source that names two people "Someone Else", like the game's own manager of that name. */
const namesakes: SourceAdapter = {
  id: 'namesakes',
  provides: ['entities'],
  isConfigured: () => true,
  async* load() {
    yield {
      entities: [
        { source: 'namesakes', externalId: 'X1', kind: 'person', name: 'Someone Else', birthDate: '1970-01-01', meta: { sitelinks: 50, article: 'Someone Else (manager)' } },
        { source: 'namesakes', externalId: 'X2', kind: 'person', name: 'Someone Else', birthDate: '1990-05-05', meta: { sitelinks: 2 } },
      ],
      facts: [],
      cursor: { done: true },
    }
  },
}

const again = (ctx: FullContext) => run(ctx, { scope: SCOPE, lists: [LIST] })

describe('possible duplicates', () => {
  let ctx: FullContext
  beforeAll(async () => {
    ctx = await worldContext({ extra: [namesakes] })
    await again(ctx)
  })
  afterAll(() => ctx.db.close())

  it('shows the known person beside every namesake, the likely one marked', async () => {
    const { total, groups } = await listMatches(ctx)
    expect(total).toBe(1)
    const [group] = groups
    expect(group!.candidate).toMatchObject({ id: 'someone-else', inGame: true })
    expect(group!.namesakes.map(n => [n.externalId, n.likely, n.status])).toEqual([['X1', true, 'pending'], ['X2', false, 'pending']])
    expect(group!.namesakes[0]).toMatchObject({ article: 'Someone Else (manager)', sitelinks: 50, birthDate: '1970-01-01', applied: false })
  })

  it('accepts the likely ones in bulk, each undoable', async () => {
    expect(await acceptLikely(ctx)).toBe(1)
    expect((await listMatches(ctx)).total).toBe(0)
    const [decided] = (await listMatches(ctx, { state: 'decided' })).groups
    expect(decided!.namesakes.map(n => n.status)).toEqual(['same', 'different'])
    await undo(ctx)
    expect((await listMatches(ctx)).groups[0]!.namesakes.map(n => n.status)).toEqual(['pending', 'pending'])
  })

  it('joins them up on the next rebuild, after which the decision is fixed', async () => {
    await decideMatches(ctx, 'someone-else', [{ source: 'namesakes', externalId: 'X1', status: 'same' }, { source: 'namesakes', externalId: 'X2', status: 'different' }])
    await again(ctx)
    const person = await getPerson(ctx, 'someone-else')
    expect(person.sources.map(s => `${s.source}:${s.externalId}`)).toContain('namesakes:X1')
    expect(person.birthDate).toBe('1970-01-01')
    const [other] = await ctx.db.query<{ id: string }>(`select entity_id as id from pipeline.entity_external_ids where source = 'namesakes' and external_id = 'X2'`)
    expect(other!.id).not.toBe('someone-else')
    await expect(decideMatches(ctx, 'someone-else', [{ source: 'namesakes', externalId: 'X1', status: 'different' }])).rejects.toThrow(/joined up/)
    await expect(undo(ctx)).rejects.toThrow(/joined these up/)
  })
})

describe('a game record that might be someone in the data', () => {
  let ctx: FullContext
  beforeAll(async () => {
    ctx = await worldContext()
    await again(ctx)
  })
  afterAll(() => ctx.db.close())

  /** Queues one of the game's people against Player Cington, as the matcher does when a name alone is not proof. */
  const queue = async (externalId: string, gameFame: number) => {
    await ctx.db.query(`insert into pipeline.source_records (source, external_id, kind, payload) values ('seed', $1, 'person', $2::jsonb)`, [externalId, JSON.stringify({ name: 'Player Cington', meta: { seedId: externalId, gameFame } })])
    await ctx.db.query(`insert into pipeline.match_review (source, external_id, candidate_id, score) values ('seed', $1, 'player-cington', 0.5)`, [externalId])
  }

  it('is likely only when the game\'s fame agrees with the data\'s', async () => {
    const [{ fame }] = await ctx.db.query<{ fame: number }>(`select fame from pipeline.entities where id = 'player-cington'`) as [{ fame: number }]
    await queue('cington-famous', fame + 5)
    let [group] = (await listMatches(ctx)).groups
    expect(group!.candidate.dataFame).toBe(fame)
    expect(group!.namesakes[0]).toMatchObject({ inGame: true, gameFame: fame + 5, likely: true })
    await ctx.db.query(`delete from pipeline.match_review where external_id = 'cington-famous'`)
    await queue('cington-other', fame + 40)
    ;[group] = (await listMatches(ctx)).groups
    expect(group!.namesakes[0]).toMatchObject({ gameFame: fame + 40, likely: false })
    expect(await acceptLikely(ctx)).toBe(0)
  })

  it('gives fame-free records no benefit of the doubt', () => {
    expect([agrees(60, 70), agrees(60, 85), agrees(undefined, 60), agrees(60, null)]).toEqual([true, false, false, false])
  })
})

describe('people', () => {
  let ctx: FullContext
  beforeAll(async () => {
    ctx = await worldContext()
    await again(ctx)
  })
  afterAll(() => ctx.db.close())

  it('keeps a new name, a dropped alias and a fame override through a rebuild', async () => {
    const [bington] = await ctx.db.query<{ id: string }>(`select id from pipeline.entities where name = 'Player Bington'`)
    const id = bington!.id
    const edited = await editPerson(ctx, id, { name: 'Bob Bington', fameOverride: 91 })
    expect(edited.aliases).toContain('Player Bington')
    await editPerson(ctx, id, { aliases: [] })
    await again(ctx)
    const after = await getPerson(ctx, id)
    expect(after).toMatchObject({ name: 'Bob Bington', aliases: [], droppedAliases: ['Player Bington'], fame: 91, fameOverride: 91 })
    expect(after.career.length).toBeGreaterThan(0)
    expect(after.questions.length).toBeGreaterThan(0)
    expect(after.history.map(h => h.action)).toEqual(['edit', 'edit'])
    await expect(editPerson(ctx, id, { fameOverride: 101 })).rejects.toThrow(/1 to 100/)
  })

  it('adds someone by hand, and undoes that only while nothing uses them', async () => {
    const id = await createPerson(ctx, { name: 'Hand Made', role: 'player', fame: 60, birthDate: '1975-02-03' })
    expect(await getPerson(ctx, id)).toMatchObject({ name: 'Hand Made', manual: true, role: 'player', fame: 60, birthDate: '1975-02-03' })
    await undo(ctx)
    await expect(getPerson(ctx, id)).rejects.toThrow(/nobody/)
    const again = await createPerson(ctx, { name: 'Hand Made', role: 'manager', fame: 40 })
    await addAnswer(ctx, 'played-for-both-northtown-southport-rovers', again)
    const log = await ctx.db.query<{ id: string }>(`select id from pipeline.review_log where kind = 'person' and target = $1 order by id desc`, [again])
    await expect(undo(ctx, Number(log[0]!.id))).rejects.toThrow(/answer to a question/)
  })
})

describe('adding from Wikidata', () => {
  let ctx: FullContext
  beforeAll(async () => {
    ctx = await worldContext()
    await again(ctx)
  })
  afterAll(() => ctx.db.close())

  const client: WikidataClient = {
    async query(sparql) {
      if (sparql.includes('GROUP BY ?person'))
        return [{ person: 'Q5000', label: 'Newly Found', birth: '1990-01-01T00:00:00Z', sport: 'Q21', sitelinks: '30', article: 'Newly Found' }]
      if (sparql.startsWith('SELECT ?person ?team'))
        return [{ person: 'Q5000', team: 'Q100', start: '2010-07-01T00:00:00Z', end: '2012-06-30T00:00:00Z', apps: '40' }, { person: 'Q5000', team: 'Q99999' }]
      return []
    },
  }

  it('finds people, saying who is already known', async () => {
    const http = { json: async <T>() => ({ search: [{ id: 'Q1000', label: 'Player Aington', description: 'English footballer' }, { id: 'Q5000', label: 'Newly Found' }] }) as T }
    const hits = await searchWikidata(ctx, http, 'Aington')
    expect(hits[0]).toMatchObject({ id: 'Q1000', known: { id: 'player-aington' } })
    expect(hits[1]).toMatchObject({ id: 'Q5000', known: null })
  })

  it('stores them with their spells at known clubs, and a rebuild joins them in', async () => {
    const done = await importFromWikidata(ctx, client, ['Q5000'])
    expect(done).toEqual({ people: [{ id: 'Q5000', name: 'Newly Found' }], spells: 1 })
    await again(ctx)
    const [found] = await ctx.db.query<{ id: string }>(`select entity_id as id from pipeline.entity_external_ids where source = 'wikidata' and external_id = 'Q5000'`)
    const person = await getPerson(ctx, found!.id)
    expect(person.career).toEqual([{ relation: 'played_for', object: 'Northtown', start: 2010, end: 2012 }])
    await expect(importFromWikidata(ctx, client, ['not-an-id'])).rejects.toThrow(/Wikidata ids/)
  })
})
