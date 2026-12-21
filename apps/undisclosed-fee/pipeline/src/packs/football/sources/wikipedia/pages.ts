import type { Cursor, Page, RawEntity, RawFact } from '@ld/ingest'
import type { Lead, WikipediaClient } from '@ld/ingest/wikipedia'
import type { Award } from './honourClaims'
import type { Named } from './resolve'
import { matchKey } from '@ld/ingest'
import { articleUrl, SOURCE } from './adapter'
import { parseClubGround, parseGround } from './grounds'
import { countryNamed, honourClaims } from './honourClaims'
import { HONOURS, parseHonour } from './honours'
import { parseCaps, parseManagers, parseSquads } from './lists'
import { personName } from './names'

// The pages that list people rather than describe one: manager lists, international player lists and tournament
// squads, with the club and ground pages that say where a side plays. They name people by link, so each is looked up
// as the Wikidata item it is, and joins what is held that way. People not held yet are added by the step after.

export interface PageRef { id: string, name: string, title: string }

export type Unit
  = | { read: 'managers', side: 'club' | 'country', of: PageRef }
    | { read: 'caps', of: PageRef }
    | { read: 'squads', tournament: string, year: number, title: string }
    | { read: 'club', of: PageRef }
    | { read: 'ground', of: PageRef }
    | { read: 'honour', honour: string, title: string }

export interface PagesScope {
  units: Unit[]
  countries: Named[]
  /** Held grounds, to know which a club's page names. */
  grounds: Array<{ id: string, name: string, title?: string }>
  /** Held clubs, so that an honour page naming one leaves it the name it is held under. */
  clubs?: Named[]
}

export interface PagesOptions {
  client: WikipediaClient
  /** Which of these Wikidata items are people. A list links committees and associations too. */
  humans: (ids: string[]) => Promise<Set<string>>
  /** Pages a unit of work (default 20). */
  batch?: number
  log?: (line: string) => void
}

/** Headings of squads that played as something a country is no longer called, and the name it is held under. */
const PLAYED_AS: Record<string, string> = { 'west germany': 'Germany' }

const titleOfUnit = (unit: Unit) => (unit.read === 'squads' || unit.read === 'honour' ? unit.title : unit.of.title)
/** What is read from a page: two units asking the same of one article are one. */
const askedOf = (unit: Unit) => (unit.read === 'squads' ? '' : unit.read === 'honour' ? unit.honour : unit.of.id)

export async function* loadPages(options: PagesOptions, scope: PagesScope, cursor?: Cursor): AsyncIterable<Page> {
  const { client } = options
  const size = options.batch ?? 20
  const grounds = new Map(scope.grounds.map(g => [g.id, g]))
  const countryByName = new Map(scope.countries.flatMap(c => [c.name, ...c.aliases ?? []].map(n => [matchKey(n), c] as const)))
  const countryFor = countryNamed(countryByName, PLAYED_AS)
  const held = new Map([...scope.clubs ?? [], ...scope.grounds].map(t => [t.id, t.name]))

  for (let at = Number(cursor?.next ?? 0); at < scope.units.length; at += size) {
    const units = scope.units.slice(at, at + size)
    const whole = units.filter(u => u.read === 'managers' || u.read === 'caps' || u.read === 'squads' || u.read === 'honour').map(titleOfUnit)
    const openings = units.filter(u => u.read === 'club' || u.read === 'ground').map(titleOfUnit)
    const pages = new Map<string, Lead>([...whole.length > 0 ? await client.pages(whole) : [], ...openings.length > 0 ? await client.leads(openings) : []])

    const entities = new Map<string, RawEntity>()
    const facts: RawFact[] = []
    const thing = (id: string, kind: string, name: string, meta?: Record<string, unknown>, aliases?: string[]) => {
      const had = entities.get(id)
      entities.set(id, { source: SOURCE, externalId: id, kind, name, otherIds: kind === 'squad' ? undefined : { wikidata: id }, ...aliases ? { aliases } : {}, meta: { ...had?.meta, ...meta } })
    }

    // What each page says, before anyone it names is looked up.
    interface Said { person: string, add: (qid: string) => void }
    const said: Said[] = []
    const venues: Array<{ club: PageRef, target: string, url: string }> = []
    const awards: Award[] = []
    /** Two titles may lead to one article: it is read once for each side. */
    const read = new Set<string>()
    for (const unit of units) {
      const page = pages.get(titleOfUnit(unit))
      if (!page?.text)
        continue
      const key = `${unit.read}\n${askedOf(unit)}\n${page.title}`
      if (read.has(key))
        continue
      read.add(key)
      const url = articleUrl(page.title, page.revision)
      const fact = (person: string, relation: string, object: string, rest: Partial<RawFact>) => facts.push({ source: SOURCE, subject: { externalId: person }, relation, object: { externalId: object }, sourceUrl: url, ...rest })
      if (unit.read === 'managers') {
        const rows = parseManagers(page.text)
        if (rows.length === 0) {
          options.log?.(`wikipedia: no table read in "${page.title}".`)
          continue
        }
        const { id, name } = unit.of
        thing(id, unit.side, name, { managerList: url })
        for (const row of rows)
          said.push({ person: row.target, add: qid => fact(qid, unit.side === 'club' ? 'managed' : 'managed_country', id, { startYear: row.start, endYear: row.end, qualifiers: row.caretaker ? { caretaker: true } : {} }) })
      }
      else if (unit.read === 'caps') {
        const { rows, min } = parseCaps(page.text)
        if (rows.length === 0) {
          options.log?.(`wikipedia: no table read in "${page.title}".`)
          continue
        }
        const { id, name } = unit.of
        thing(id, 'country', name, { capsList: { min, asOf: page.asOf ?? null, url } })
        // No years: the figure joins the international spell already held, and starts one where none is.
        for (const row of rows)
          said.push({ person: row.target, add: qid => fact(qid, 'played_for_country', id, { qualifiers: { appearances: row.caps, ...row.goals === undefined ? {} : { goals: row.goals }, listed: true, ...page.asOf ? { asOf: page.asOf } : {} } }) })
      }
      else if (unit.read === 'honour') {
        const spec = HONOURS.find(h => h.id === unit.honour)
        const rows = spec ? parseHonour(page.text, spec) : []
        if (spec && rows.length > 0)
          awards.push({ spec, url, rows })
        else
          options.log?.(`wikipedia: no table read in "${page.title}" for ${unit.honour}.`)
      }
      else if (unit.read === 'squads') {
        const unheld = new Set<string>()
        for (const row of parseSquads(page.text)) {
          // A team that played under another name is held as the country it is now, and asked about as it was then.
          const then = PLAYED_AS[matchKey(row.nation)]
          const country = countryByName.get(matchKey(then ?? row.nation))
          if (!country) {
            unheld.add(row.nation)
            continue
          }
          const nation = then ? row.nation : country.name
          const squad = `squad:${unit.year}:${matchKey(unit.tournament).replace(/ /g, '-')}:${country.id}`
          said.push({ person: row.target, add: (qid) => {
            thing(squad, 'squad', `${nation} ${unit.year} ${unit.tournament} squad`, { nation, tournament: unit.tournament, year: unit.year })
            fact(qid, 'in_squad', squad, { startYear: unit.year, endYear: unit.year, qualifiers: { ...row.club ? { club: personName(row.club) } : {}, ...row.caps === undefined ? {} : { appearances: row.caps } } })
          } })
        }
        if (unheld.size > 0)
          options.log?.(`wikipedia: no country held for ${[...unheld].join(', ')} in "${page.title}".`)
      }
      else if (unit.read === 'ground') {
        const found = parseGround(page.text)
        // The article must still be the ground asked about.
        if (found && page.qid === unit.of.id)
          thing(unit.of.id, 'stadium', unit.of.name, { ...found.capacity ? { capacity: found.capacity, capacityAsOf: page.asOf ?? null } : {}, ...found.opened ? { opened: found.opened } : {} })
      }
      else {
        const target = parseClubGround(page.text)
        if (target && page.qid === unit.of.id)
          venues.push({ club: unit.of, target, url })
      }
    }

    // A country is matched by name; everything else an honour names is an article to look up.
    const honoured = awards.filter(a => a.spec.answers !== 'country').flatMap(a => a.rows.flatMap(r => r.members.map(m => m.target)))
    const named = [...said.map(s => s.person), ...venues.map(v => v.target), ...honoured]
    const people = named.length > 0 ? await client.resolve(named) : new Map<string, { qid: string, title: string }>()
    const asked = [...new Set([...said.map(s => s.person), ...honoured].flatMap(t => people.get(t)?.qid ?? []))]
    const humans = asked.length > 0 ? await options.humans(asked) : new Set<string>()
    for (const claim of said) {
      const found = people.get(claim.person)
      if (!found || !humans.has(found.qid))
        continue
      thing(found.qid, 'person', personName(found.title))
      claim.add(found.qid)
    }
    for (const venue of venues) {
      const ground = grounds.get(people.get(venue.target)?.qid ?? '')
      if (!ground)
        continue
      thing(venue.club.id, 'club', venue.club.name)
      thing(ground.id, 'stadium', ground.name)
      facts.push({ source: SOURCE, subject: { externalId: venue.club.id }, relation: 'home_ground', object: { externalId: ground.id }, sourceUrl: venue.url })
    }
    for (const award of awards) {
      const claimed = honourClaims(award, { source: SOURCE, found: people, humans, countryFor, held })
      // What another page said of the same thing stands: an honour only adds to it.
      for (const entity of claimed.entities) {
        if (!entities.has(entity.externalId))
          entities.set(entity.externalId, entity)
      }
      facts.push(...claimed.facts)
      if (claimed.missing.length > 0)
        options.log?.(`wikipedia: ${award.spec.id} is incomplete, nobody found for ${claimed.missing.slice(0, 5).join('; ')}.`)
    }
    yield { entities: [...entities.values()], facts, cursor: { next: at + size } }
  }
}
