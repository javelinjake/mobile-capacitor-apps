import type { Cursor, Page, RawEntity, RawFact, Scope, SourceAdapter, WikidataClient } from '@ld/ingest'
import * as map from './mapping'
import * as sparql from './queries'

export interface FootballScope extends Scope {
  clubs?: Array<{ id: string, name: string }>
  nationalTeams?: Array<{ id: string, name: string, country: string }>
  leagues?: Array<{ id: string, name: string }>
  /** Countries to describe even if no loaded player comes from them. */
  countries?: string[]
}

type Unit = { club: { id: string, name: string } } | { team: { id: string, name: string, country: string } } | { reference: true }

/** What one page loads: a club, a national team, or the scope's own leagues and countries. */
function unitsOf(scope: FootballScope): Unit[] {
  return [
    ...scope.leagues?.length || scope.countries?.length ? [{ reference: true as const }] : [],
    ...(scope.clubs ?? []).map(club => ({ club })),
    ...(scope.nationalTeams ?? []).map(team => ({ team })),
  ]
}

const chunks = <T>(items: T[], size: number): T[][] => Array.from({ length: Math.ceil(items.length / size) }, (_, i) => items.slice(i * size, (i + 1) * size))
const unique = (values: Array<string | undefined>): string[] => [...new Set(values.filter((v): v is string => !!v && /^Q\d+$/.test(v)))]

export interface WikidataAdapterOptions {
  client: WikidataClient
  batch?: number
}

export function wikidataAdapter(options: WikidataAdapterOptions): SourceAdapter {
  const { client } = options
  const size = options.batch ?? 200

  /** Describes people and the countries they play for, skipping those already described in this run. */
  async function describePeople(ids: string[], seen: Set<string>, outsiders: Set<string>) {
    const fresh = ids.filter(id => !seen.has(id))
    const entities: RawEntity[] = []
    const facts: RawFact[] = []
    const countries: string[] = []
    for (const batch of chunks(fresh, size)) {
      const found = map.people(await client.query(sparql.personDetails(batch)))
      entities.push(...found.entities)
      facts.push(...found.facts)
      countries.push(...found.countries)
      for (const row of await client.query(sparql.outsiders(batch)))
        outsiders.add(row.person!)
    }
    fresh.forEach(id => seen.add(id))
    entities.push(...await describe(unique(countries), 'country', seen))
    return { entities, facts }
  }

  async function describe(ids: string[], kind: 'club' | 'stadium' | 'country' | 'league', seen: Set<string>): Promise<RawEntity[]> {
    const fresh = ids.filter(id => !seen.has(id))
    const out: RawEntity[] = []
    for (const batch of chunks(fresh, size))
      out.push(...map.things(await client.query(sparql.thingDetails(batch)), kind))
    fresh.forEach(id => seen.add(id))
    return out
  }

  async function clubPage(club: { id: string, name: string }, scope: FootballScope, seen: Set<string>, notSenior: Set<string>, outsiders: Set<string>) {
    const players = await client.query(sparql.squad(club.id))
    const links = await client.query(sparql.clubLinks(club.id))
    const coaches = await client.query(sparql.clubCoaches(club.id))
    const coachIds = unique(coaches.map(r => r.person))
    const careers = coachIds.length > 0 ? await client.query(sparql.coachingCareers(coachIds)) : []

    const found = await describePeople(unique([...players.map(r => r.person), ...coachIds]), seen, outsiders)
    const grounds = links.filter(r => r.link === 'ground')
    const leagues = links.filter(r => r.link === 'league' && scope.leagues?.some(l => l.id === r.value))
    const stadiums = await describe(unique(grounds.map(r => r.value)), 'stadium', seen)
    const leagueEntities = await describe(unique(leagues.map(r => r.value)), 'league', seen)

    // The scope's own clubs are the ones loaded in full, so only they can be named in a prompt. Their names are the
    // scope's: short, and the way a fan says them.
    const [self] = map.things(await client.query(sparql.thingDetails([club.id])), 'club')
    const own: RawEntity = { source: map.SOURCE, externalId: club.id, kind: 'club', name: club.name, aliases: self ? [self.name, ...self.aliases ?? []].filter(a => a !== club.name) : [], country: self?.country, meta: { ...self?.meta, loaded: true, nation: self?.country } }
    seen.add(club.id)
    // Coaching spells elsewhere count only at senior clubs. What was judged once in a run stays judged.
    const described = await describe(unique(careers.map(r => r.club)), 'club', seen)
    const elsewhere = described.filter(c => [c.name, ...c.aliases ?? []].every(map.isSeniorTeam))
    described.filter(c => !elsewhere.includes(c)).forEach(c => notSenior.add(c.externalId))
    const managed = map.managed([...coaches, ...careers.filter(r => r.club !== club.id && !notSenior.has(r.club!))])

    return {
      entities: [own, ...found.entities, ...stadiums, ...leagueEntities, ...elsewhere],
      facts: [...found.facts, ...map.playedFor(players.filter(r => !outsiders.has(r.person!)), club.id), ...map.homeGround(grounds, club.id), ...map.inLeague(leagues, club.id), ...managed],
    }
  }

  async function teamPage(team: { id: string, name: string, country: string }, seen: Set<string>, outsiders: Set<string>) {
    const players = await client.query(sparql.squad(team.id))
    const found = await describePeople(unique(players.map(r => r.person)), seen, outsiders)
    const country = await describe([team.country], 'country', seen)
    return { entities: [...found.entities, ...country], facts: [...found.facts, ...map.playedForCountry(players.filter(r => !outsiders.has(r.person!)), team.country)] }
  }

  return {
    id: map.SOURCE,
    provides: ['entities', 'facts', 'verify'],
    isConfigured: () => true,

    async* load(scope: Scope, cursor?: Cursor): AsyncIterable<Page> {
      const football = scope as FootballScope
      const units = unitsOf(football)
      const seen = new Set<string>()
      const notSenior = new Set<string>()
      const outsiders = new Set<string>()
      for (let at = Number(cursor?.next ?? 0); at < units.length; at++) {
        const unit = units[at]!
        let read: { entities: RawEntity[], facts: RawFact[] }
        if ('club' in unit)
          read = await clubPage(unit.club, football, seen, notSenior, outsiders)
        else if ('team' in unit)
          read = await teamPage(unit.team, seen, outsiders)
        else
          read = { entities: [...await describe((football.leagues ?? []).map(l => l.id), 'league', seen), ...await describe(football.countries ?? [], 'country', seen)], facts: [] }
        yield { ...read, cursor: { next: at + 1 } }
      }
    },

    async verify(claims) {
      const property: Record<string, string> = { played_for: 'P54', home_ground: 'P115', in_league: 'P118', managed: 'P6087' }
      const verdicts = claims.map(() => 'unknown' as 'confirms' | 'unknown')
      const asked = claims.flatMap((claim, i) => {
        const subject = claim.subject.externalIds[map.SOURCE]
        const object = claim.object.externalIds[map.SOURCE]
        const p = property[claim.relation]
        return subject && object && p ? [{ i, subject, object, p }] : []
      })
      for (const batch of chunks(asked, size)) {
        const rows = await client.query(`SELECT ?i WHERE { VALUES (?i ?s ?p ?o) { ${batch.map(a => `("${a.i}" wd:${a.subject} wdt:${a.p} wd:${a.object})`).join(' ')} } ?s ?p ?o }`)
        // A statement that is not there has not been denied.
        rows.forEach(row => (verdicts[Number(row.i)] = 'confirms'))
      }
      return verdicts
    },
  }
}
