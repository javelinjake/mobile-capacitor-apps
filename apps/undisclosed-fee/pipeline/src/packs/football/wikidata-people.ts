import type { Binding, PoliteHttp, RawFact, WikidataClient } from '@ld/ingest'
import type { FeeContext } from '../../context'
import type { PersonHit } from '../../pack'
import { qids, storePage } from '@ld/ingest'
import { ReviewError } from '../../review/log'
import * as map from './sources/wikidata/mapping'
import * as sparql from './sources/wikidata/queries'

// Adding someone the data is missing by looking them up on Wikidata: their name, birth date, nationality, and their
// spells at clubs the pipeline already knows. A rebuild then joins them in like anyone else.

interface SearchJson { search?: Array<{ id: string, label?: string, description?: string }> }

export async function searchWikidata(ctx: FeeContext, http: PoliteHttp, query: string): Promise<PersonHit[]> {
  const q = query.trim()
  if (q.length < 2)
    return []
  const url = `https://www.wikidata.org/w/api.php?${new URLSearchParams({ action: 'wbsearchentities', search: q, language: 'en', uselang: 'en', type: 'item', limit: '12', format: 'json' })}`
  const found = (await http.json<SearchJson>(url)).search ?? []
  const known = await ctx.db.query<{ externalId: string, id: string, name: string }>(`select x.external_id as "externalId", e.id, e.name from pipeline.entity_external_ids x
    join pipeline.entities e on e.id = x.entity_id where x.source = 'wikidata' and x.external_id = any($1::text[])`, [found.map(f => f.id)])
  return found.map(f => ({ id: f.id, label: f.label ?? f.id, description: f.description ?? null, known: known.find(k => k.externalId === f.id) ?? null }))
}

/** Every club membership these people have, a row per statement. */
function careers(ids: string[]) {
  return `SELECT ?person ?team ?start ?end ?apps ?goals ?acquisition WHERE {
  VALUES ?person { ${qids(ids)} }
  ?person p:P54 ?s . ?s ps:P54 ?team .
  OPTIONAL { ?s pq:P580 ?start } OPTIONAL { ?s pq:P582 ?end }
  OPTIONAL { ?s pq:P1350 ?apps } OPTIONAL { ?s pq:P1351 ?goals }
  OPTIONAL { ?s pq:P1642 ?acquisition }
}`
}

export interface Imported {
  people: Array<{ id: string, name: string }>
  /** Spells at clubs the pipeline knows; others are left out, as no question can name them. */
  spells: number
}

/**
 * Stores what Wikidata says about these people as source records, the way a load would. Nothing joins until the next
 * rebuild (the job that follows does it).
 */
export async function importFromWikidata(ctx: FeeContext, client: WikidataClient, ids: string[]): Promise<Imported> {
  const wanted = [...new Set(ids)]
  if (wanted.length === 0 || wanted.length > 20 || wanted.some(id => !/^Q\d+$/.test(id)))
    throw new ReviewError('Give 1 to 20 Wikidata ids, such as Q12345.')
  const imported = await storePeople(ctx, client, wanted)
  if (imported.people.length === 0)
    throw new ReviewError('Wikidata has nobody with those ids.', 404)
  return imported
}

/**
 * Stores what Wikidata says about clubs, grounds or countries. A fame figure taken before anything was known about one
 * (no Wikipedias counted) is dropped, so the next fame run counts again.
 */
export async function storeThings(ctx: FeeContext, client: WikidataClient, ids: string[], kind: 'club' | 'stadium' | 'country'): Promise<number> {
  let stored = 0
  for (let at = 0; at < ids.length; at += 200) {
    const batch = ids.slice(at, at + 200)
    const entities = map.things(await client.query(sparql.thingDetails(batch)), kind)
    if (entities.length === 0)
      continue
    await storePage(ctx.db, { entities, facts: [], cursor: {} })
    await ctx.db.query(`delete from pipeline.fame_records f using pipeline.entity_external_ids x
      where f.entity_id = x.entity_id and f.source = 'sitelinks' and f.raw = 0 and x.external_id = any($1::text[])`, [entities.map(e => e.externalId)])
    stored += entities.length
  }
  return stored
}

/** The same for any number of ids already known to be good, in one set of queries: keep a call to a hundred or so. */
export async function storePeople(ctx: FeeContext, client: WikidataClient, wanted: string[]): Promise<Imported> {
  const found = map.people(await client.query(sparql.personDetails(wanted)))
  if (found.entities.length === 0)
    return { people: [], spells: 0 }
  const outsiders = new Set((await client.query(sparql.outsiders(wanted))).map(r => r.person!))
  const clubs = new Set((await ctx.db.query<{ externalId: string }>(`select x.external_id as "externalId" from pipeline.entity_external_ids x
    join pipeline.entities e on e.id = x.entity_id where x.source = 'wikidata' and e.kind = 'club'`)).map(r => r.externalId))
  const rows = (await client.query(careers(wanted))).filter(r => r.team && clubs.has(r.team) && !outsiders.has(r.person!))
  const byTeam = new Map<string, Binding[]>()
  rows.forEach(r => byTeam.set(r.team!, [...byTeam.get(r.team!) ?? [], r]))
  const spells: RawFact[] = [...byTeam].flatMap(([team, teamRows]) => map.playedFor(teamRows, team))
  const coaching = (await client.query(sparql.coachingCareers(wanted))).filter(r => r.club && clubs.has(r.club))
  const facts = [...found.facts.filter(f => f.relation === 'nationality'), ...spells, ...map.managed(coaching)]
  const countries = await ctx.db.query<{ externalId: string }>(`select external_id as "externalId" from pipeline.entity_external_ids where source = 'wikidata' and external_id = any($1::text[])`, [found.countries])
  // A nationality the data has never seen would point at nothing, so only known countries are kept.
  const knownCountries = new Set(countries.map(c => c.externalId))
  await storePage(ctx.db, { entities: found.entities, facts: facts.filter(f => f.relation !== 'nationality' || knownCountries.has(f.object.externalId)), cursor: {} })
  return { people: found.entities.map(e => ({ id: e.externalId, name: e.name })), spells: spells.length + coaching.length }
}
