import type { Binding, SourceAdapter, WikidataClient } from '@ld/ingest'
import type { ContentBundle } from '@ld/undisclosed-fee-core'
import type { FeeContext, FullContext } from '../src/context'
import type { FootballScope } from '../src/packs/football/sources/wikidata/adapter'
import type { ListFile } from '../src/sources/lists/format'
import { buildRegistry, pageviewsAdapter, sitelinksAdapter } from '@ld/ingest'
import { memoryDb } from '@ld/ingest/testing'
import { migrateAll } from '../src/context'
import { footballPack } from '../src/packs/football'
import config from '../src/packs/football/config'
import { footballDomain } from '../src/packs/football/domain'
import { wikidataAdapter } from '../src/packs/football/sources/wikidata/adapter'
import { listsAdapter } from '../src/sources/lists'
import { seedAdapter } from '../src/sources/seed'

// A made-up football world, answering the Wikidata adapter's queries in the shape the real service replies in, so no
// test touches the network.

export interface Player { id: string, name: string, born: number, links: number, apps: number, clubs: string[], england?: boolean, from: string, outsider?: boolean, woman?: boolean }

export const CLUBS = [{ id: 'Q100', name: 'Northtown' }, { id: 'Q200', name: 'Southport Rovers' }]
const COUNTRIES: Record<string, string> = { Q21: 'England', Q27: 'Ireland' }
const LEAGUE = { id: 'Q9448', name: 'Premier League' }

function player(n: number, links: number, apps: number, extra: Partial<Player> = {}): Player {
  return { id: `Q${1000 + n}`, name: `Player ${String.fromCharCode(65 + n)}ington`, born: 1960 + n, links, apps, clubs: ['Q100', 'Q200'], england: true, from: 'Q21', ...extra }
}

/** Three stars, five squad men and eight nobodies, all of whom played for both clubs and for England. */
export const PLAYERS: Player[] = [
  ...[0, 1, 2].map(n => player(n, 120, 250)),
  ...[3, 4, 5, 6, 7].map(n => player(n, 25, 60)),
  ...Array.from({ length: 8 }, (_, i) => player(8 + i, 2, 3)),
]

const q = (sparql: string, name: string) => [...(new RegExp(`${name} \\{([^}]*)\\}`).exec(sparql)?.[1] ?? '').matchAll(/wd:(Q\d+)/g)].map(m => m[1]!)

export function worldClient(players = PLAYERS, calls: string[] = []): WikidataClient {
  const time = (year: number) => `${year}-08-01T00:00:00Z`
  const thing = (id: string): Binding[] => {
    const club = CLUBS.find(c => c.id === id)
    const label = club ? `${club.name} F.C.` : COUNTRIES[id] ?? (id === LEAGUE.id ? LEAGUE.name : id.startsWith('Q9') ? `Ground ${id}` : undefined)
    return label ? [{ item: id, label, sitelinks: '90', ...club ? { country: 'Q21' } : {} }] : []
  }
  const answer = (sparql: string): Binding[] => {
    if (sparql.startsWith('SELECT ?i WHERE'))
      return [...sparql.matchAll(/\("(\d+)"/g)].map(m => ({ i: m[1] }))
    if (sparql.startsWith('SELECT DISTINCT ?person'))
      return q(sparql, 'VALUES \\?person').filter(id => players.some(p => p.id === id && (p.outsider || p.woman))).map(person => ({ person }))
    if (sparql.startsWith('SELECT ?item'))
      return q(sparql, 'VALUES \\?item').flatMap(thing)
    if (sparql.startsWith('SELECT ?link'))
      return [{ link: 'ground', value: `Q9${/wd:Q(\d+) \?property/.exec(sparql)![1]}` }, { link: 'league', value: LEAGUE.id, start: time(1992) }]
    if (sparql.includes('Q476028') || sparql.startsWith('SELECT ?person ?club'))
      return []
    if (sparql.startsWith('SELECT ?person ?start')) {
      const team = /ps:P54 wd:(Q\d+)/.exec(sparql)![1]!
      return players.filter(p => (team === 'Q47762' ? p.england : p.clubs.includes(team))).map(p => ({ person: p.id, start: time(p.born + 18), end: time(p.born + 28), apps: String(p.apps) }))
    }
    return q(sparql, 'VALUES \\?person').flatMap(id => players.filter(p => p.id === id)).map(p => ({ person: p.id, label: p.name, birth: time(p.born), sport: p.from, article: p.name, sitelinks: String(p.links) }))
  }
  return {
    async query(sparql) {
      calls.push(sparql)
      return answer(sparql)
    },
  }
}

export const SCOPE: FootballScope = { name: 'world', leagues: [LEAGUE], clubs: CLUBS, nationalTeams: [{ id: 'Q47762', name: 'England', country: 'Q21' }] }

export const SEED: ContentBundle = {
  people: [{ id: 'player-aington', name: 'Player Aington', aliases: ['Aington'], kind: 'player', fame: 99 }, { id: 'someone-else', name: 'Someone Else', aliases: [], kind: 'manager', fame: 50 }],
  questions: [],
  matchdays: [],
}

export const LIST: ListFile = {
  id: 'cup-heroes',
  title: 'Cup heroes',
  templateId: 'famous-squad',
  subject: 'the cup-winning squad',
  topic: 'cult-heroes',
  memberKind: 'person',
  sourceUrl: 'https://example.org/cup',
  checkedOn: null,
  members: PLAYERS.map((p, i) => ({ name: p.name, detail: { relevance: i < 3 ? 5 : i < 8 ? 3 : 1 } })),
}

const offline = { json: async () => ({ items: [{ views: 5000 }] }) }

export function adapters(extra: SourceAdapter[] = []): SourceAdapter[] {
  return [
    wikidataAdapter({ client: worldClient() }),
    seedAdapter(SEED),
    listsAdapter(() => [LIST]),
    pageviewsAdapter({ http: offline as never, until: '20261130', maxLookups: 0 }),
    sitelinksAdapter(),
    ...extra,
  ]
}

export async function worldContext(options: { off?: string[], extra?: SourceAdapter[], ai?: FullContext['ai'], tune?: (c: typeof config) => void } = {}): Promise<FullContext> {
  const used = structuredClone(config)
  for (const adapter of options.extra ?? [])
    used.sources[adapter.id] = { enabled: true, trust: 2 }
  for (const id of options.off ?? [])
    used.sources[id]!.enabled = false
  options.tune?.(used)
  const db = memoryDb()
  await migrateAll(db)
  return { db, pack: footballPack, config: used, log: () => {}, registry: buildRegistry(adapters(options.extra), used, {}), domain: footballDomain, ai: options.ai ?? null }
}

export const count = async (ctx: FeeContext, sql: string): Promise<number> => Number((await ctx.db.query<{ n: string }>(`select count(*) as n from ${sql}`))[0]!.n)
