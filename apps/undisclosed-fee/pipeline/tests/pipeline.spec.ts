import type { LanguageModel, SourceAdapter } from '@ld/ingest'
import type { FullContext } from '../src/context'
import { mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { adapterProblems, ingest } from '@ld/ingest'
import { validateContent } from '@ld/undisclosed-fee-core'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { footballPack } from '../src/packs/football'
import { reviewQuestions } from '../src/review/review'
import { exportContent } from '../src/steps/export'
import { answersWhere, questionsWhere } from '../src/steps/questions'
import { run } from '../src/steps/run'
import { schedule } from '../src/steps/schedule'
import { adapters, count, LIST, SCOPE, SEED, worldContext } from './world'

const BOTH = 'played-for-both-northtown-southport-rovers'
const runWorld = (ctx: FullContext) => run(ctx, { scope: SCOPE, lists: [LIST] })

describe('the whole pipeline', () => {
  let ctx: FullContext
  beforeAll(async () => {
    ctx = await worldContext()
    await runWorld(ctx)
  })
  afterAll(() => ctx.db.close())

  it('goes from an empty database to approved questions with shares and backing', async () => {
    const answers = await answersWhere(ctx.db)
    const questions = await questionsWhere(ctx.db)
    const both = questions.filter(q => q.templateId === 'played-for-both')
    expect(both).toHaveLength(1)
    expect(both[0]).toMatchObject({ status: 'approved', flags: [] })
    const mine = answers.get(both[0]!.id)!
    expect(mine).toHaveLength(16)
    expect(mine.every(a => a.verified && a.backedBy.join() === 'wikidata' && a.share! > 0)).toBe(true)
    expect(mine.reduce((sum, a) => sum + a.share!, 0)).toBeLessThanOrEqual(0.85)
  })

  it('flags a list nobody has checked', async () => {
    const [list] = await questionsWhere(ctx.db, `q.template_id = 'famous-squad'`)
    expect(list!.status).toBe('flagged')
    expect(list!.flags).toContain('unchecked-list')
    expect(list!.sources).toEqual(['https://example.org/cup'])
  })

  it('keeps one person where the game and Wikidata both know them', async () => {
    expect(await count(ctx, `pipeline.entities where name = 'Player Aington'`)).toBe(1)
    const [row] = await ctx.db.query<{ fame: number, source: string }>(`select fame, fame_source as source from pipeline.entities where name = 'Player Aington'`)
    expect(row).toEqual({ fame: 99, source: 'seed' })
  })

  it('can be run again without duplicates', async () => {
    const tables = ['pipeline.entities', 'pipeline.facts', 'pipeline.fact_claims', 'pipeline.questions', 'pipeline.question_answers']
    const before = await Promise.all(tables.map(t => count(ctx, t)))
    await runWorld(ctx)
    expect(await Promise.all(tables.map(t => count(ctx, t)))).toEqual(before)
  })

  it('reviews a flagged question, saving the decision', async () => {
    const [target] = await questionsWhere(ctx.db, `q.status = 'flagged'`)
    const keys = ['e', 'relevance 1 4', '', 'a', 'q']
    await reviewQuestions(ctx, { say: () => {}, ask: async () => keys.shift() ?? null })
    const [after] = await questionsWhere(ctx.db, 'q.id = $1', [target!.id])
    expect(after).toMatchObject({ status: 'approved', decidedBy: 'review' })
    expect((await answersWhere(ctx.db, 'q.id = $1', [target!.id])).get(target!.id)!.some(a => a.relevanceSource === 'manual')).toBe(true)
    await runWorld(ctx)
    expect((await questionsWhere(ctx.db, 'q.id = $1', [target!.id]))[0]).toMatchObject({ status: 'approved', decidedBy: 'review' })
  })

  it('exports files that pass the game\'s own checks, keeping its people', async () => {
    await schedule(ctx, { days: 1, today: '2027-01-01' })
    const out = mkdtempSync(join(tmpdir(), 'fee-'))
    await exportContent(ctx, { out, seed: SEED })
    const read = (key: string) => JSON.parse(readFileSync(join(out, `${key}.json`), 'utf8'))[key]
    const bundle = { people: read('people'), questions: read('questions'), matchdays: read('matchdays') }
    expect(validateContent(bundle, footballPack.edition)).toEqual([])
    const ids = bundle.people.map((p: { id: string }) => p.id)
    expect(ids).toContain('player-aington')
    expect(ids).toContain('someone-else')
    expect(bundle.questions.map((q: { id: string }) => q.id)).toContain(BOTH)
    expect(bundle.questions.every((q: { answerType: string }) => q.answerType === 'player')).toBe(true)
  })
})

/** A second fact source that agrees about one club and puts one player's spell years out. */
const second: SourceAdapter = {
  id: 'second',
  provides: ['entities', 'facts'],
  isConfigured: () => true,
  async* load(_scope, cursor) {
    if (cursor?.done)
      return
    const people = [{ id: 'b', n: 1, name: 'Player Bington', start: 1979 }, { id: 'c', n: 2, name: 'Player Cington', start: 1990 }]
    yield {
      entities: [
        ...people.map(p => ({ source: 'second', externalId: p.id, kind: 'person', name: p.name, birthDate: `${1960 + p.n}-08-01` })),
        { source: 'second', externalId: 'north', kind: 'club', name: 'Northtown', country: 'Q21' },
      ],
      facts: people.map(p => ({ source: 'second', subject: { externalId: p.id }, relation: 'played_for', object: { externalId: 'north' }, startYear: p.start, endYear: p.id === 'b' ? 1989 : 2001 })),
      cursor: { done: true },
    }
  },
}

describe('which sources are on', () => {
  for (const off of ['seed', 'lists', 'pageviews', 'sitelinks']) {
    it(`runs with ${off} off`, async () => {
      const ctx = await worldContext({ off: [off] })
      await runWorld(ctx)
      expect(await count(ctx, 'pipeline.questions')).toBeGreaterThan(0)
      await ctx.db.close()
    })
  }

  it('stops with a clear message when no fact source is left', async () => {
    const ctx = await worldContext({ off: ['wikidata'] })
    await expect(runWorld(ctx)).rejects.toThrow(/No enabled source provides entities and facts/)
    await ctx.db.close()
  })

  it('marks what two sources agree and disagree on', async () => {
    const ctx = await worldContext({ extra: [second] })
    await runWorld(ctx)
    const statuses = await ctx.db.query<{ name: string, status: string }>(`select e.name, f.status from pipeline.facts f join pipeline.entities e on e.id = f.subject_id
      join pipeline.entities o on o.id = f.object_id where o.name = 'Northtown' and f.relation = 'played_for' and e.name in ('Player Bington', 'Player Cington') order by 1, 2`)
    expect(statuses).toContainEqual({ name: 'Player Bington', status: 'confirmed' })
    // A start nine years apart is a second spell by one source's account, not the same fact.
    expect(statuses.filter(s => s.name === 'Player Cington')).toHaveLength(2)
    const [both] = await questionsWhere(ctx.db, 'q.id = $1', [BOTH])
    expect(both!.flags).toEqual([])
    expect(both!.status).toBe('approved')
    await ctx.db.close()
  })

  it('every shipped adapter keeps the contract', async () => {
    for (const adapter of adapters())
      expect(await adapterProblems(adapter, SCOPE), adapter.id).toEqual([])
  })
})

describe('interrupted ingest', () => {
  it('carries on from the saved page', async () => {
    let fail = true
    const pages: number[] = []
    const flaky: SourceAdapter = {
      id: 'flaky',
      provides: ['entities', 'facts'],
      isConfigured: () => true,
      async* load(_scope, cursor) {
        for (let at = Number(cursor?.next ?? 0); at < 3; at++) {
          if (at === 2 && fail)
            throw new Error('the line dropped')
          pages.push(at)
          yield { entities: [{ source: 'flaky', externalId: `${at}`, kind: 'club', name: `Club ${at}` }], facts: [], cursor: { next: at + 1 } }
        }
      },
    }
    const ctx = await worldContext({ extra: [flaky] })
    await expect(ingest(ctx, { scope: SCOPE, source: 'flaky' })).rejects.toThrow('the line dropped')
    fail = false
    await ingest(ctx, { scope: SCOPE, source: 'flaky' })
    expect(pages).toEqual([0, 1, 2])
    await ctx.db.close()
  })
})

describe('the AI check', () => {
  it('sends a suspected gap to a person and never adds the answer', async () => {
    const model: LanguageModel = {
      name: 'fake',
      json: async <T>({ prompt }: { prompt: string }) => (prompt.includes('missing') ? { missing: ['Nobody Atall'] } : { ratings: [] }) as T,
    }
    const ctx = await worldContext({ ai: model })
    await runWorld(ctx)
    const [both] = await questionsWhere(ctx.db, 'q.id = $1', [BOTH])
    expect(both).toMatchObject({ status: 'flagged' })
    expect(both!.flags).toContain('possibly-missing:Nobody Atall')
    expect(await count(ctx, `pipeline.entities where name = 'Nobody Atall'`)).toBe(0)
    await ctx.db.close()
  })
})
