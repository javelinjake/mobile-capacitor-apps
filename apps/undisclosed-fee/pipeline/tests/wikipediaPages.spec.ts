import type { WikipediaClient } from '@ld/ingest/wikipedia'
import { wikitables } from '@ld/ingest/wikipedia'
import { describe, expect, it } from 'vitest'
import { footballPack } from '../src/packs/football'
import { wikipediaAdapter } from '../src/packs/football/sources/wikipedia/adapter'
import { parseClubGround, parseGround } from '../src/packs/football/sources/wikipedia/grounds'
import { parseCaps, parseManagers, parseSquads } from '../src/packs/football/sources/wikipedia/lists'
import { loadPages } from '../src/packs/football/sources/wikipedia/pages'
import { describeThings, loadWikipediaPages } from '../src/packs/football/steps/wikipediaPages'
import { factCandidates, generate } from '../src/steps/generate'
import { run } from '../src/steps/run'
import { loadFacts } from '../src/templates/facts'
import { LIST, PLAYERS, SCOPE, worldClient, worldContext } from './world'

// Rows in the shapes English Wikipedia's list pages use.
const MANAGERS = `{| class="wikitable"
!scope="col"|Image
!scope="col"|Manager
!scope="col"|Nationality
!scope="col"|From
!scope="col"|To
|-
! [[File:A.jpg]]
!scope="row"|{{sortname|Ron|Atkinson|dab=football manager}}
|{{ENG}}
|{{dts|format=dmy|1981|6|9}}
|{{dts|format=dmy|1986|11|6}}
{{WDL|292|146|80|66}}
|-
!
!scope="row"|[[Ruud Boss]] ‡<ref>caretaker</ref>
|{{NED}}
|1 May 2024
|present
|}`

const PERIODS = `{| class="wikitable sortable"
!Name
!Scotland career
!Played
|-
|Selection committee
|1872–1953
|231
|-
|{{sortname|Andy|Beattie}}
|1954, 1959–1960
|6
|}`

const CAPS = `Players with at least 10 caps.
{|class="wikitable sortable"
!scope=col rowspan=2|Player
!scope=col rowspan=2|[[Cap (football)|Caps]]
!scope=col rowspan=2|Goals
!scope=col colspan=2|Debut
|-
!Date
!Opponent
|-
|[[Billy Wright (footballer, born 1924)|Billy Wright]]
|105
|[[List of goals|3]]
|28 September 1946
|x
|-
| 2|| {{nts|99}} || 1 || 1990 || y
|}`

const SQUADS = `==Group A==
===England===
Head coach: [[Glenn Hoddle]]
{{nat fs player|no=1|pos=GK|name=[[David Seaman]]|age={{Birth date and age2|df=yes|1998|6|10|1963|9|19}}|caps=40|club=[[Arsenal F.C.|Arsenal]]|clubnat=England}}
{{nat fs g player|no=2|name=[[Sol Campbell]]|caps=16|club=[[Tottenham Hotspur F.C.|Tottenham Hotspur]]}}`

describe('list pages', () => {
  it('reads a table as a grid, spans and sortname included', () => {
    const [table] = wikitables(CAPS)
    expect(table!.columns).toEqual(['player', 'caps', 'goals', 'debut date', 'debut opponent'])
  })

  it('reads managers with their years, and who was only a caretaker', () => {
    expect(parseManagers(MANAGERS)).toEqual([
      { target: 'Ron Atkinson (football manager)', start: 1981, end: 1986, caretaker: false },
      { target: 'Ruud Boss', start: 2024, end: undefined, caretaker: false },
    ])
    expect(parseManagers(PERIODS).map(r => [r.target, r.start, r.end])).toEqual([['Andy Beattie', 1954, 1954], ['Andy Beattie', 1959, 1960]])
  })

  it('reads headings with tooltips, sorted cells and tenures given in months', () => {
    const table = `{| class="wikitable"
!{{Tooltip|Manager|First name and last name}}
!{{Tooltip|Tenure|Time at the club}}
|-
|{{sort|Fontaine|[[Just Fontaine]]}}
|Sep. 1975 – Jun. 1976<br>Nov. 1978 – 3 October 1979
|-
|[[Robert Vicot]]
|Aug. 1972 – unknown
|-
|[[Luis Enrique]]
|July 2023 – present
|}`
    expect(parseManagers(table).map(r => [r.target, r.start, r.end])).toEqual([['Just Fontaine', 1975, 1976], ['Just Fontaine', 1978, 1979], ['Luis Enrique', 2023, undefined]])
    const dated = '{| class="wikitable"\n!Coach\n!Career Start\n!Career End\n|-\n|[[A B]]\n|{{Date table sorting|25 May 1924}}\n|{{Date table sorting|12 September 1926}}\n|}'
    expect(parseManagers(dated)).toEqual([{ target: 'A B', start: 1924, end: 1926, caretaker: false }])
    expect(parseCaps('{| class="wikitable"\n!Players\n!Caps\n|-\n|[[A B]]\n|49\n|}').rows).toEqual([{ target: 'A B', caps: 49, goals: undefined }])
  })

  it('leaves a table it cannot read alone', () => {
    expect(parseManagers('{| class="wikitable"\n!Manager\n!Season\n|-\n|[[A B]]\n|1900\n|}')).toEqual([])
  })

  it('reads caps and goals, and how far down the list goes', () => {
    expect(parseCaps(CAPS)).toEqual({ min: 10, rows: [{ target: 'Billy Wright (footballer, born 1924)', caps: 105, goals: 3 }] })
    expect(parseCaps(CAPS.replace('Players with at least 10 caps.', 'Some players.')).min).toBeNull()
  })

  it('reads each country\'s squad', () => {
    expect(parseSquads(SQUADS)).toEqual([
      { nation: 'England', target: 'David Seaman', club: 'Arsenal F.C.', caps: 40 },
      { nation: 'England', target: 'Sol Campbell', club: 'Tottenham Hotspur F.C.', caps: 16 },
    ])
  })

  it('reads a ground, and which a club plays at', () => {
    expect(parseGround('{{Infobox venue\n| opened = {{start date|1910|2|19}}\n| seating_capacity = {{formatnum:74158}}<ref>x</ref>\n}}')).toEqual({ capacity: 74158, opened: 1910 })
    expect(parseClubGround('{{Infobox football club\n| ground = [[Old Trafford]]\n}}')).toBe('Old Trafford')
  })
})

describe('loading wikipedia\'s lists', () => {
  it('names a squad as the team was called then, under the country held now', async () => {
    const client: WikipediaClient = {
      leads: async () => new Map(),
      items: async () => new Map(),
      pages: async titles => new Map(titles.map(t => [t, { title: t, revision: 1, asOf: '2026-12-01', text: '===West Germany===\n{{nat fs player|name=[[A B]]}}\n===Atlantis===\n{{nat fs player|name=[[C D]]}}' }])),
      resolve: async titles => new Map(titles.map(t => [t, { qid: 'Q1', title: t }])),
    }
    const said: string[] = []
    const scope = { units: [{ read: 'squads' as const, tournament: 'World Cup', year: 1990, title: '1990 FIFA World Cup squads' }], countries: [{ id: 'Q183', name: 'Germany' }], grounds: [] }
    for await (const page of loadPages({ client, humans: async ids => new Set(ids), log: line => said.push(line) }, scope)) {
      expect(page.entities.find(e => e.kind === 'squad')).toMatchObject({ externalId: 'squad:1990:world-cup:Q183', name: 'West Germany 1990 World Cup squad', meta: { nation: 'West Germany' } })
    }
    expect(said).toEqual(['wikipedia: no country held for Atlantis in "1990 FIFA World Cup squads".'])
  })

  it('adds a manager nobody held, a country\'s record and a squad, and asks about them', async () => {
    const boss = { ...PLAYERS[0]!, id: 'Q7000', name: 'Old Gaffer', born: 1930, clubs: [], england: false }
    const caps = `All players.\n{| class="wikitable"\n!Player!!Caps!!Goals\n|-\n${PLAYERS.map((p, i) => `|[[${p.name}]]||${60 + i}||12`).join('\n|-\n')}\n|}`
    const text: Record<string, string> = {
      'List of Northtown F.C. managers': `{| class="wikitable"\n!Manager!!From!!To\n|-\n|[[Old Gaffer]]||1970||1975\n|-\n|[[Some Committee]]||1960||1970\n|}`,
      'List of England international footballers': caps,
      'List of England national football team managers': `{| class="wikitable"\n!Manager!!From!!To\n|-\n${PLAYERS.slice(0, 6).map(p => `|[[${p.name}]]||2000||2001`).join('\n|-\n')}\n|}`,
      '1998 FIFA World Cup squads': `==England==\n${PLAYERS.map(p => `{{nat fs player|name=[[${p.name}]]|caps=5|club=[[Northtown F.C.|Northtown]]}}`).join('\n')}`,
      'FWA Footballer of the Year': `{| class="wikitable"\n!Year!!Player\n|-\n${PLAYERS.map((p, i) => `|${1980 + i}||[[${p.name}]]`).join('\n|-\n')}\n|}`,
    }
    const everyone = [...PLAYERS, boss]
    const client: WikipediaClient = {
      leads: async () => new Map(),
      items: async () => new Map(),
      pages: async titles => new Map(titles.filter(t => text[t]).map(t => [t, { title: t, revision: 9, asOf: '2026-12-01', text: text[t] }])),
      resolve: async titles => new Map(titles.flatMap(t => [...everyone.filter(p => p.name === t).map(p => [t, { qid: p.id, title: p.name }] as const), ...t === 'Some Committee' ? [[t, { qid: 'Q8000', title: t }] as const] : []])),
    }
    const humans = async (ids: string[]) => new Set(ids.filter(id => id !== 'Q8000'))
    const ctx = await worldContext({ extra: [wikipediaAdapter({ client, humans })] })
    // The countries of the made-up world have fewer internationals than a list page is fetched for.
    try {
      await run(ctx, { scope: SCOPE, lists: [LIST] })
      await ctx.db.query(`insert into pipeline.source_facts (source, subject_external_id, relation, object_external_id) select 'wikidata', 'Q' || g, 'played_for_country', 'Q21' from generate_series(1000, 1019) g on conflict do nothing`)
      await ctx.db.query(`insert into pipeline.source_records (source, external_id, kind, payload) select 'wikidata', 'Q' || g, 'person', jsonb_build_object('source', 'wikidata', 'externalId', 'Q' || g, 'kind', 'person', 'name', 'Extra ' || g) from generate_series(1016, 1019) g on conflict do nothing`)
      await ctx.db.query(`update pipeline.entities set meta = meta || '{"article": "Northtown F.C."}' where name = 'Northtown'`)
      const { reconcile, mergeFacts, loadFame } = await import('@ld/ingest')
      await reconcile(ctx)
      await mergeFacts(ctx)
      const result = await loadWikipediaPages(ctx, worldClient(everyone))
      expect(result.added).toBe(1)
      const managed = await ctx.db.query<{ name: string, relation: string }>(`select p.name, f.relation from pipeline.facts f join pipeline.entities p on p.id = f.subject_id where p.name in ('Old Gaffer', 'Some Committee') and f.relation <> 'nationality'`)
      expect(managed).toEqual([{ name: 'Old Gaffer', relation: 'managed' }])
      const prompts = factCandidates(footballPack, await loadFacts(ctx.db)).filter(c => ['country-caps', 'country-goals', 'tournament-squad', 'country-managers'].includes(c.templateId))
      expect(prompts.map(c => [c.prompt, c.answers.length])).toEqual(expect.arrayContaining([
        ['Name a player with 50 or more caps for England', PLAYERS.length],
        ['Name a player with 10 or more goals for England', PLAYERS.length],
        ['Name a player in England\'s squad for the 1998 World Cup', PLAYERS.length],
        ['Name a manager of the England national team', 6],
      ]))
      // The award is asked about from its page, unless a person has checked the hand-kept list that asks the same.
      const award = () => generate(ctx, { template: 'honour-player' }).then(r => r.counts.added)
      await ctx.db.query(`insert into pipeline.lists (id, title, member_kind, template_id, subject, topic, source_url, checked_on) values ('fwa-footballer-of-the-year', 'x', 'person', 'award-winners', 'x', 'england', 'https://example.org', '2026-12-01')`)
      expect(await award()).toBe(0)
      await ctx.db.query(`delete from pipeline.lists where id = 'fwa-footballer-of-the-year'`)
      expect(await award()).toBe(1)
      // A ground only a list names is described too, and the empty fame figure it had is counted again.
      await ctx.db.query(`insert into pipeline.source_records (source, external_id, kind, payload) values ('wikipedia', 'Q977', 'stadium', '{"source": "wikipedia", "externalId": "Q977", "kind": "stadium", "name": "Old Ground", "otherIds": {"wikidata": "Q977"}}')`)
      await reconcile(ctx)
      await ctx.db.query(`insert into pipeline.fame_records (source, entity_id, raw) select 'sitelinks', entity_id, 0 from pipeline.entity_external_ids where source = 'wikipedia' and external_id = 'Q977'`)
      expect(await describeThings(ctx, worldClient(everyone))).toBeGreaterThanOrEqual(1)
      await reconcile(ctx)
      await loadFame(ctx, { sources: ['sitelinks'] })
      const [ground] = await ctx.db.query<{ name: string, fame: number }>(`select e.name, e.fame from pipeline.entities e join pipeline.entity_external_ids x on x.entity_id = e.id where x.external_id = 'Q977' limit 1`)
      expect(ground!.name).toBe('Old Ground')
      expect(ground!.fame).toBeGreaterThan(75)
    }
    finally {
      await ctx.db.close()
    }
  })
})
