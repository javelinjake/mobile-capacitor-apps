import type { Lead, WikipediaClient } from '@ld/ingest/wikipedia'
import type { WikipediaScope } from '../src/packs/football/sources/wikipedia/adapter'
import { adapterProblems, mergeFacts, reconcile } from '@ld/ingest'
import { links, splitParams, wikipediaClient } from '@ld/ingest/wikipedia'
import { describe, expect, it } from 'vitest'
import { wikipediaAdapter } from '../src/packs/football/sources/wikipedia/adapter'
import { inCharge, notSenior, parseCareer, years } from '../src/packs/football/sources/wikipedia/infobox'
import { loadWikipedia } from '../src/packs/football/steps/wikipedia'
import { run } from '../src/steps/run'
import { ANCELOTTI, ATKINSON, GIGGS, MAGUIRE, SMITH } from './fixtures/wikipedia'
import { CLUBS, LIST, PLAYERS, SCOPE, worldContext } from './world'

describe('reading wikitext', () => {
  it('splits a template on its own pipes only', () => {
    expect(splitParams('x| a = [[B|b]] | c = {{d|e}} <ref>{{cite|f}}</ref><!-- g | h --> | i = 1')).toHaveLength(4)
  })

  it('reads links as article titles', () => {
    expect(links('→ [[wigan_Athletic F.C.#History|Wigan]] (loan) [[File:x.png|20px]]')).toEqual([{ target: 'Wigan Athletic F.C.', label: 'Wigan' }])
  })

  it('reads years as written in an infobox', () => {
    expect(years('1981–1986')).toEqual({ start: 1981, end: 1986 })
    expect(years('1999')).toEqual({ start: 1999, end: 1999 })
    expect(years('2019–')).toEqual({ start: 2019, end: undefined })
    expect(years('–1956')).toEqual({ start: undefined, end: 1956 })
    expect(years('1999–00<ref>x</ref>')).toEqual({ start: 1999, end: 2000 })
    expect(years('~')).toEqual({})
  })
})

describe('a football infobox', () => {
  it('gives a managerial career Wikidata does not have', () => {
    const career = parseCareer(ATKINSON)!
    expect(career.born).toBe('1939-03-18')
    expect(career.clubs).toMatchObject([{ target: 'Oxford United F.C.', label: 'Oxford United', start: 1959, end: 1971, apps: 560, goals: 21, loan: false }])
    expect(career.managed.map(s => [s.target, s.start, s.end])).toEqual([
      ['West Bromwich Albion F.C.', 1978, 1981],
      ['Manchester United F.C.', 1981, 1986],
      ['Aston Villa F.C.', 1991, 1994],
      ['Nottingham Forest F.C.', 1999, 1999],
    ])
  })

  it('tells who was in charge from who assisted', () => {
    const managed = parseCareer(GIGGS)!.managed
    expect(managed.map(s => [s.start, inCharge(s.note)])).toEqual([[2014, 'caretaker'], [2014, null], [2018, 'manager']])
    expect(inCharge('')).toBe('manager')
    expect(inCharge('player-manager')).toBe('manager')
    expect(inCharge('joint caretaker')).toBe('caretaker')
    expect(inCharge('coach')).toBeNull()
    expect(inCharge('u21 manager')).toBeNull()
  })

  it('marks loans, and reads counts through comments and links', () => {
    expect(parseCareer(MAGUIRE)!.clubs.map(s => [s.label, s.start, s.end, s.apps, s.loan])).toEqual([
      ['Hull City', 2014, 2017, 54, false],
      ['Wigan Athletic', 2015, 2015, 16, true],
      ['Manchester United', 2019, undefined, 202, false],
    ])
    expect(parseCareer(GIGGS)!.clubs[0]).toMatchObject({ apps: 672, goals: 114 })
    expect(parseCareer(SMITH)!.national[0]).toMatchObject({ apps: 117, goals: 46 })
  })

  it('leaves out a row whose label means a side its link does not', () => {
    expect(parseCareer(ANCELOTTI)!.national.map(s => s.label)).toEqual(['Italy'])
    expect(notSenior('Real Madrid B')).toBe(true)
    expect(notSenior('A.C. Milan')).toBe(false)
    expect(notSenior('Boca Juniors')).toBe(true)
  })

  it('answers null for an article with no football infobox', () => {
    expect(parseCareer('{{Infobox person|name=x}} Some text.')).toBeNull()
  })
})

const UNITED = { id: 'Q18656', title: 'Manchester United F.C.', name: 'Manchester United', aliases: ['Man Utd'] }
const ARSENAL = { id: 'Q9617', title: 'Arsenal F.C.', name: 'Arsenal', aliases: [] }
const MILAN = { id: 'Q1543', title: 'AC Milan', name: 'Milan', aliases: ['AC Milan'] }
const CHELSEA = { id: 'Q9616', title: 'Chelsea F.C.', name: 'Chelsea', aliases: [] }
const ARTICLES: Record<string, { qid: string, text: string }> = {
  'Ron Atkinson': { qid: 'Q344875', text: ATKINSON },
  'Ryan Giggs': { qid: 'Q10524', text: GIGGS.replace('[[Manchester United F.C.|Manchester United]]\n| caps1', '[[Manchester United|Man Utd]]\n| caps1') },
  'Kelly Smith': { qid: 'Q9675', text: SMITH },
  'Carlo Ancelotti': { qid: 'Q174614', text: ANCELOTTI },
  'Harry Maguire': { qid: 'Q999', text: MAGUIRE },
}
/** What Wikipedia would say each link is: a redirect to the club, or its women's side. */
const ITEMS: Record<string, string> = { 'Manchester United': 'Q18656', 'Arsenal L.F.C.': 'Q-arsenal-women', 'Arsenal W.F.C.': 'Q-arsenal-women' }

function fakeClient(calls: { leads: string[][], items: string[][] } = { leads: [], items: [] }): WikipediaClient {
  return {
    async leads(titles) {
      calls.leads.push(titles)
      return new Map(titles.filter(t => ARTICLES[t]).map(t => [t, { title: t, qid: ARTICLES[t]!.qid, revision: 7, text: ARTICLES[t]!.text } satisfies Lead]))
    },
    pages: async () => new Map(),
    resolve: async () => new Map(),
    async items(titles) {
      calls.items.push(titles)
      return new Map(titles.filter(t => ITEMS[t]).map(t => [t, ITEMS[t]!]))
    },
  }
}

function scope(people: WikipediaScope['people']) {
  return {
    name: 'wikipedia',
    wikipedia: {
      people,
      clubs: [UNITED, ARSENAL, MILAN, CHELSEA],
      countries: [{ id: 'Q25', name: 'Wales' }, { id: 'Q21', name: 'England' }, { id: 'Q38', name: 'Italy' }],
    } satisfies WikipediaScope,
  }
}
const PEOPLE = [
  { id: 'Q344875', title: 'Ron Atkinson', name: 'Ron Atkinson' },
  { id: 'Q10524', title: 'Ryan Giggs', name: 'Ryan Giggs' },
  { id: 'Q9675', title: 'Kelly Smith', name: 'Kelly Smith' },
  { id: 'Q174614', title: 'Carlo Ancelotti', name: 'Carlo Ancelotti' },
  { id: 'Q165772', title: 'Harry Maguire', name: 'Harry Maguire' },
  { id: 'Q1', title: 'Nobody Here', name: 'Nobody Here' },
]

describe('the wikipedia adapter', () => {
  const facts = async (calls?: { leads: string[][], items: string[][] }) => {
    const out = []
    for await (const page of wikipediaAdapter({ client: fakeClient(calls), batch: 4 }).load!(scope(PEOPLE)))
      out.push(...page.facts)
    return out.map(f => [f.subject.externalId, f.relation, f.object.externalId, f.startYear, f.endYear, f.qualifiers] as const)
  }

  it('keeps the contract', async () => {
    expect(await adapterProblems(wikipediaAdapter({ client: fakeClient(), batch: 2 }), scope(PEOPLE))).toEqual([])
  })

  it('has nothing to do in a scope that names no articles', async () => {
    const pages = []
    for await (const page of wikipediaAdapter({ client: fakeClient() }).load!({ name: 'england' }))
      pages.push(page)
    expect(pages).toEqual([])
  })

  it('gives managers their clubs, with caretakers marked and assistants left out', async () => {
    const all = await facts()
    expect(all.filter(f => f[1] === 'managed')).toEqual([
      ['Q344875', 'managed', 'Q18656', 1981, 1986, {}],
      ['Q10524', 'managed', 'Q18656', 2014, 2014, { caretaker: true }],
      ['Q174614', 'managed', 'Q9616', 2009, 2011, {}],
    ])
  })

  it('follows a redirect to a club, and refuses a women\'s side that shares its name', async () => {
    const calls = { leads: [], items: [] }
    const all = await facts(calls)
    expect(all.filter(f => f[1] === 'played_for')).toEqual([
      ['Q10524', 'played_for', 'Q18656', 1990, 2014, { appearances: 672, goals: 114 }],
      ['Q174614', 'played_for', 'Q1543', 1987, 1992, { appearances: 112, goals: 10 }],
    ])
    // Only the links that could be a known club are asked about, and each once.
    expect(calls.items.flat().sort()).toEqual(['Arsenal L.F.C.', 'Arsenal W.F.C.', 'Manchester United'])
  })

  it('gives the senior national side only, and only countries it knows', async () => {
    expect((await facts()).filter(f => f[1] === 'played_for_country')).toEqual([
      ['Q10524', 'played_for_country', 'Q25', 1991, 2007, { appearances: 64, goals: 12 }],
      ['Q174614', 'played_for_country', 'Q38', 1981, 1991, { appearances: 26 }],
    ])
  })

  it('reads nothing from an article that is now about someone else', async () => {
    expect((await facts()).some(f => f[0] === 'Q165772')).toBe(false)
  })
})

describe('the wikipedia client', () => {
  it('follows tidied titles and redirects back to what was asked, across continuations', async () => {
    const asked: URLSearchParams[] = []
    const answers = [
      { continue: { rvcontinue: 'x' }, query: { normalized: [{ from: 'ron atkinson', to: 'Ron atkinson' }], redirects: [{ from: 'Ron atkinson', to: 'Ron Atkinson' }], pages: [{ title: 'Ron Atkinson', pageprops: { wikibase_item: 'Q344875' } }] } },
      { query: { pages: [{ title: 'Ron Atkinson', revisions: [{ revid: 5, slots: { main: { content: 'lead' } } }] }, { title: 'Missing', missing: true }] } },
    ]
    const http = { json: async (_url: string, init?: { body?: string }) => {
      asked.push(new URLSearchParams(init?.body))
      return answers.shift()
    } }
    const leads = await wikipediaClient(http as never).leads(['ron atkinson', 'Nobody'])
    expect(leads.get('ron atkinson')).toEqual({ title: 'Ron Atkinson', qid: 'Q344875', revision: 5, text: 'lead' })
    expect(leads.has('Nobody')).toBe(false)
    expect(asked.map(a => a.get('rvcontinue'))).toEqual([null, 'x'])
    expect(asked[0]!.get('rvsection')).toBe('0')
  })
})

describe('loading wikipedia for the people held', () => {
  it('adds a manager\'s spell to someone already loaded, and it reaches the facts', async () => {
    const boss = PLAYERS[3]!
    const lead = `{{Infobox football biography
| birth_date = {{birth date|${boss.born}|8|1}}
| years1 = ${boss.born + 18}–${boss.born + 28} | clubs1 = [[${CLUBS[0]!.name} F.C.|${CLUBS[0]!.name}]] | caps1 = 99
| manager_years1 = 2001–2004 | manager_clubs1 = [[${CLUBS[1]!.name} F.C.|${CLUBS[1]!.name}]]
| manager_years2 = 2005–2006 | manager_clubs2 = [[${CLUBS[0]!.name} F.C.|${CLUBS[0]!.name}]] (assistant)
}}`
    const client: WikipediaClient = {
      pages: async () => new Map(),
      resolve: async () => new Map(),
      leads: async titles => new Map(titles.filter(t => t === boss.name).map(t => [t, { title: t, qid: boss.id, revision: 3, text: lead }])),
      items: async titles => new Map(titles.flatMap(t => CLUBS.filter(c => t === `${c.name} F.C.`).map(c => [t, c.id] as const))),
    }
    const ctx = await worldContext({ extra: [wikipediaAdapter({ client })] })
    try {
      await run(ctx, { scope: SCOPE, lists: [LIST] })
      const entities = Number((await ctx.db.query<{ n: string }>('select count(*) as n from pipeline.entities'))[0]!.n)
      await loadWikipedia(ctx)
      // Nothing new is made: what Wikipedia says joins the people and clubs already held.
      expect(Number((await ctx.db.query<{ n: string }>('select count(*) as n from pipeline.entities'))[0]!.n)).toBe(entities)
      const managed = await ctx.db.query<{ club: string, start_year: number, end_year: number }>(`select c.name as club, f.start_year, f.end_year from pipeline.facts f
        join pipeline.entity_external_ids x on x.entity_id = f.subject_id and x.source = 'wikidata' and x.external_id = $1
        join pipeline.entities c on c.id = f.object_id where f.relation = 'managed'`, [boss.id])
      expect(managed).toEqual([{ club: CLUBS[1]!.name, start_year: 2001, end_year: 2004 }])
      const [played] = await ctx.db.query<{ status: string, source_count: number, qualifiers: { appearances: number } }>(`select f.status, f.source_count, f.qualifiers from pipeline.facts f
        join pipeline.entity_external_ids x on x.entity_id = f.subject_id and x.source = 'wikidata' and x.external_id = $1
        join pipeline.entity_external_ids o on o.entity_id = f.object_id and o.source = 'wikidata' and o.external_id = $2 where f.relation = 'played_for'`, [boss.id, CLUBS[0]!.id])
      expect(played).toMatchObject({ status: 'confirmed', source_count: 2, qualifiers: { appearances: 99 } })
      await reconcile(ctx)
      await mergeFacts(ctx)
    }
    finally {
      await ctx.db.close()
    }
  })
})
