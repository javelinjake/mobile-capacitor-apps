import type { WikidataClient } from '@ld/ingest'
import type { FullContext } from '../../../context'
import type { PageRef, PagesScope, Unit } from '../sources/wikipedia/pages'
import { ingest, mergeFacts, reconcile } from '@ld/ingest'
import { SOURCE } from '../sources/wikipedia/adapter'
import { HONOURS } from '../sources/wikipedia/honours'
import { storePeople, storeThings } from '../wikidata-people'
import { loadWikipedia } from './wikipedia'

// Wikipedia's lists, read for the clubs, countries and grounds already held. Whoever a list names that nobody holds is
// looked up on Wikidata and then read like anyone else, so a manager no squad ever mentioned is still found.

const every = (from: number, to: number) => Array.from({ length: (to - from) / 4 + 1 }, (_, i) => from + i * 4)
const TOURNAMENTS = [
  { tournament: 'World Cup', years: [1930, 1934, 1938, ...every(1950, 2026)], title: (y: number) => `${y} FIFA World Cup squads` },
  { tournament: 'Euro', years: every(1960, 2024), title: (y: number) => `UEFA Euro ${y} squads` },
  { tournament: 'Copa América', years: [1987, 1989, 1991, 1993, 1995, 1997, 1999, 2001, 2004, 2007, 2011, 2015, 2016, 2019, 2021, 2024], title: (y: number) => y === 2016 ? 'Copa América Centenario squads' : `${y} Copa América squads` },
]

const MANAGER_TITLES = {
  club: [(n: string) => `List of ${n} managers`],
  country: [
    (n: string) => `List of ${n} national football team managers`,
    (n: string) => `List of ${n} national football team head coaches`,
    (n: string) => `List of ${n} men's national soccer team head coaches`,
  ],
}
const CAPS_TITLES = [
  (n: string) => `List of ${n} international footballers`,
  (n: string) => `List of ${n} men's international soccer players`,
]

/** A club is worth a list page when its squad is loaded or enough people would know it. */
const KNOWN_CLUB = 40
/** A country with fewer held internationals than this asks nothing yet. */
const KNOWN_COUNTRY = 20

interface Row { id: string, name: string, aliases: string[], article: string | null, loaded: boolean, fame: number, capped: number }

export async function pagesScope(ctx: FullContext): Promise<PagesScope> {
  const of = (kind: string) => ctx.db.query<Row>(`select min(x.external_id) as id, e.name, e.aliases, e.meta->>'article' as article, coalesce(e.meta->>'loaded' = 'true', false) as loaded,
    coalesce(e.fame_override, e.fame, 0) as fame, (select count(distinct f.subject_id)::int from pipeline.facts f where f.object_id = e.id and f.relation = 'played_for_country') as capped
    from pipeline.entities e join pipeline.entity_external_ids x on x.entity_id = e.id and x.source = 'wikidata'
    where e.kind = $1 group by e.id order by e.id`, [kind])
  const [clubs, countries, grounds] = [await of('club'), await of('country'), await of('stadium')]
  const ref = (r: Row, title: string): PageRef => ({ id: r.id, name: r.name, title })
  const units: Unit[] = []
  for (const club of clubs.filter(c => c.article && (c.loaded || c.fame >= KNOWN_CLUB))) {
    units.push(...MANAGER_TITLES.club.map(t => ({ read: 'managers' as const, side: 'club' as const, of: ref(club, t(club.article!)) })))
    units.push({ read: 'club', of: ref(club, club.article!) })
  }
  for (const country of countries.filter(c => c.capped >= KNOWN_COUNTRY)) {
    units.push(...MANAGER_TITLES.country.map(t => ({ read: 'managers' as const, side: 'country' as const, of: ref(country, t(country.name)) })))
    units.push(...CAPS_TITLES.map(t => ({ read: 'caps' as const, of: ref(country, t(country.name)) })))
  }
  for (const { tournament, years, title } of TOURNAMENTS)
    units.push(...years.map(year => ({ read: 'squads' as const, tournament, year, title: title(year) })))
  units.push(...HONOURS.map(h => ({ read: 'honour' as const, honour: h.id, title: h.title })))
  units.push(...grounds.filter(g => g.article).map(g => ({ read: 'ground' as const, of: ref(g, g.article!) })))
  return {
    units,
    countries: countries.map(c => ({ id: c.id, name: c.name, aliases: c.aliases })),
    grounds: grounds.map(g => ({ id: g.id, name: g.name, title: g.article ?? undefined })),
    clubs: clubs.map(c => ({ id: c.id, name: c.name })),
  }
}

/** People a list names that Wikidata has not described to us yet. */
async function strangers(ctx: FullContext): Promise<string[]> {
  const rows = await ctx.db.query<{ id: string }>(`select r.external_id as id from pipeline.source_records r where r.source = $1 and r.kind = 'person'
    and not exists (select 1 from pipeline.entity_external_ids x where x.source = 'wikidata' and x.external_id = r.external_id)
    and not exists (select 1 from pipeline.source_records w where w.source = 'wikidata' and w.external_id = r.external_id)
    order by r.external_id`, [SOURCE])
  return rows.map(r => r.id)
}

/**
 * Clubs, grounds and countries a list names that Wikidata has not described to us. Without its description nothing says
 * how widely one is written about, and a famous ground would read as one nobody has heard of.
 */
export async function describeThings(ctx: FullContext, wikidata: WikidataClient): Promise<number> {
  let described = 0
  for (const kind of ['club', 'stadium', 'country'] as const) {
    const rows = await ctx.db.query<{ id: string }>(`select r.external_id as id from pipeline.source_records r where r.source = $1 and r.kind = $2
      and not exists (select 1 from pipeline.source_records w where w.source = 'wikidata' and w.external_id = r.external_id)
      order by r.external_id`, [SOURCE, kind])
    described += await storeThings(ctx, wikidata, rows.map(r => r.id), kind)
  }
  return described
}

export async function loadWikipediaPages(ctx: FullContext, wikidata: WikidataClient, options: { fresh?: boolean } = {}): Promise<{ pages: number, facts: number, added: number }> {
  if (!ctx.registry.active.some(a => a.id === SOURCE))
    throw new Error('The wikipedia source is switched off in pipeline.config.ts.')
  const scope = await pagesScope(ctx)
  ctx.log(`Looking for ${scope.units.length} Wikipedia pages.`)
  const read = await ingest(ctx, { scope: { name: 'wikipedia-pages', wikipediaPages: scope }, source: SOURCE, fresh: options.fresh })
  const missing = await strangers(ctx)
  ctx.log(`Looking up ${missing.length} people nobody holds yet.`)
  for (let at = 0; at < missing.length; at += 100) {
    await storePeople(ctx, wikidata, missing.slice(at, at + 100))
    ctx.log(`Looked up ${Math.min(at + 100, missing.length)} of ${missing.length}.`)
  }
  const things = await describeThings(ctx, wikidata)
  ctx.log(`Described ${things} clubs, grounds and countries.`)
  await reconcile(ctx)
  if (missing.length > 0)
    await loadWikipedia(ctx, { only: new Set(missing), fresh: true })
  else
    await mergeFacts(ctx)
  return { pages: read.counts.pages ?? 0, facts: read.counts.facts ?? 0, added: missing.length }
}
