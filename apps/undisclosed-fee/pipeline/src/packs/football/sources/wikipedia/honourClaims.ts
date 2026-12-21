import type { RawEntity, RawFact } from '@ld/ingest'
import type { HonourRow, HonourSpec } from './honours'
import { matchKey } from '@ld/ingest'
import { clubName } from '../wikidata/mapping'
import { personName } from './names'

// What an honour page's rows claim, once the articles they name have been looked up. A row nobody can be found for is
// kept on the honour: half a list would mark true answers wrong, so no question is asked of an incomplete one.

export interface Award { spec: HonourSpec, url: string, rows: HonourRow[] }

export interface Lookups {
  source: string
  /** The Wikidata item and current title of each article asked about. */
  found: Map<string, { qid: string, title: string }>
  humans: Set<string>
  countryFor: (name: string) => { id: string, name: string } | undefined
  /** Names the clubs and grounds already held go by. */
  held: Map<string, string>
}

export const honourId = (id: string) => `honour:${id}`

export function honourClaims(award: Award, look: Lookups): { entities: RawEntity[], facts: RawFact[], missing: string[] } {
  const { spec, url } = award
  const { source } = look
  const entities = new Map<string, RawEntity>()
  const facts = new Map<string, RawFact>()
  const missing = new Set<string>()
  const person = spec.answers === 'player' || spec.answers === 'manager'

  function member(target: string): { id: string, kind: string, name: string } | null {
    if (spec.answers === 'country') {
      const country = look.countryFor(target)
      return country ? { ...country, kind: 'country' } : null
    }
    const found = look.found.get(target)
    if (!found || look.humans.has(found.qid) !== person)
      return null
    if (person)
      return { id: found.qid, kind: 'person', name: personName(found.title) }
    const title = personName(found.title)
    return { id: found.qid, kind: spec.answers, name: look.held.get(found.qid) ?? (spec.answers === 'club' ? clubName(title) : title) }
  }

  const object = honourId(spec.id)
  for (const row of award.rows) {
    const named = row.members.flatMap(m => member(m.target) ?? [])
    if (named.length === 0)
      missing.add(`${row.year} ${row.said}`.trim())
    for (const found of named) {
      entities.set(found.id, { source, externalId: found.id, kind: found.kind, name: found.name, otherIds: { wikidata: found.id } })
      facts.set(`${found.id}\n${row.year}`, { source, subject: { externalId: found.id }, relation: 'honoured', object: { externalId: object }, startYear: row.year, endYear: row.year, sourceUrl: url })
    }
  }
  entities.set(object, { source, externalId: object, kind: 'honour', name: spec.prompt, meta: { answers: spec.answers, prompt: spec.prompt, topic: spec.topic, replaces: spec.replaces ?? null, missing: [...missing], listUrl: url } })
  return { entities: [...entities.values()], facts: [...facts.values()], missing: [...missing] }
}

/** A country as an honour page names it, under what it is called now. */
export function countryNamed<T>(byName: Map<string, T>, playedAs: Record<string, string>) {
  return (name: string): T | undefined => byName.get(matchKey(playedAs[matchKey(name)] ?? name))
}
