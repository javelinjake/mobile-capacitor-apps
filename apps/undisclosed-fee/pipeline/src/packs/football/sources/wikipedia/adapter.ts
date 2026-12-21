import type { Cursor, Page, RawEntity, RawFact, Scope, SourceAdapter } from '@ld/ingest'
import type { WikipediaClient } from '@ld/ingest/wikipedia'
import type { Spell } from './infobox'
import type { PagesOptions, PagesScope } from './pages'
import { matchKey } from '@ld/ingest'
import { MAX_TITLES } from '@ld/ingest/wikipedia'
import { clubName } from '../wikidata/mapping'
import { inCharge, parseCareer } from './infobox'
import { personName } from './names'
import { loadPages } from './pages'
import { countryResolver } from './resolve'

export const SOURCE = 'wikipedia'

/**
 * The `wikipedia` part of a scope: the people whose articles to read, and the clubs and countries a fact may name.
 * Every id is a Wikidata item, which is how what is read here joins what is already held. `steps/wikipedia.ts` builds
 * it from the database.
 */
export interface WikipediaScope {
  people: Array<{ id: string, title: string, name: string }>
  clubs: Array<{ id: string, title?: string, name: string, aliases?: string[] }>
  countries: Array<{ id: string, name: string, aliases?: string[] }>
}

export interface WikipediaAdapterOptions {
  client: WikipediaClient
  /** Articles a page (default 50, the most one request may name). */
  batch?: number
}

/** Rows in the senior career that are not a spell as a question means one. */
const NOT_A_SPELL = /\b(?:guest|trial|wartime|youth|reserves?|futsal|indoor|beach)\b/

/** A club's name as loosely as two writers might give it: no "F.C.", no brackets, no accents or case. */
const loose = (name: string) => matchKey(clubName(name.replace(/\s*\([^)]*\)\s*/g, ' ')))

export function articleUrl(title: string, revision?: number) {
  return `https://en.wikipedia.org/w/index.php?title=${encodeURIComponent(title.replace(/ /g, '_'))}${revision ? `&oldid=${revision}` : ''}`
}

export function wikipediaAdapter(options: WikipediaAdapterOptions & Partial<Omit<PagesOptions, 'client' | 'batch'>>): SourceAdapter {
  const { client } = options
  const size = Math.min(options.batch ?? MAX_TITLES, MAX_TITLES)

  async function* load(scope: Scope, cursor?: Cursor): AsyncIterable<Page> {
    const lists = scope.wikipediaPages as PagesScope | undefined
    if (lists && options.humans)
      yield* loadPages({ client, humans: options.humans, log: options.log }, lists, cursor)
    const mine = scope.wikipedia as WikipediaScope | undefined
    if (!mine)
      return
    const clubs = new Map(mine.clubs.map(c => [c.id, c]))
    const byTitle = new Map(mine.clubs.filter(c => c.title).map(c => [c.title!, c.id]))
    const plausible = new Set(mine.clubs.flatMap(c => [c.name, c.title ?? c.name, ...c.aliases ?? []]).map(loose))
    const countries = new Map(mine.countries.map(c => [c.id, c]))
    /** Link targets already asked about: the item each is, or null when it is none of the scope's clubs. */
    const asked = new Map<string, string | null>()

    const clubOf = (spell: Spell): string | undefined => byTitle.get(spell.target) ?? asked.get(spell.target) ?? undefined
    const countryOf = countryResolver(mine.countries)

    for (let at = Number(cursor?.next ?? 0); at < mine.people.length; at += size) {
      const batch = mine.people.slice(at, at + size)
      const leads = await client.leads(batch.map(p => p.title))
      const read = batch.flatMap((person) => {
        const lead = leads.get(person.title)
        // The article must still be the person asked about: a title can come to mean someone else.
        const career = lead?.text && lead.qid === person.id ? parseCareer(lead.text) : null
        return career ? [{ person, lead: lead!, career }] : []
      })

      // A link that is not a known club's own title may still be that club under another title (a redirect), or a
      // different side with a similar name (its women's or reserve team). Wikipedia says which, by the item it is.
      const unsure = new Set<string>()
      for (const { career } of read) {
        for (const spell of [...career.clubs, ...career.managed]) {
          if (!byTitle.has(spell.target) && !asked.has(spell.target) && (plausible.has(loose(spell.target)) || plausible.has(loose(spell.label))))
            unsure.add(spell.target)
        }
      }
      if (unsure.size > 0) {
        const items = await client.items([...unsure])
        for (const target of unsure) {
          const item = items.get(target)
          asked.set(target, item && clubs.has(item) ? item : null)
        }
      }

      const entities = new Map<string, RawEntity>()
      const facts: RawFact[] = []
      const thing = (id: string, kind: 'club' | 'country', name: string) => entities.set(id, { source: SOURCE, externalId: id, kind, name, otherIds: { wikidata: id } })
      for (const { person, lead, career } of read) {
        entities.set(person.id, { source: SOURCE, externalId: person.id, kind: 'person', name: personName(lead.title), aliases: [person.name].filter(n => n !== personName(lead.title)), birthDate: career.born, otherIds: { wikidata: person.id } })
        const fact = (relation: string, object: string, spell: Spell, qualifiers: Record<string, unknown>) => facts.push({
          source: SOURCE,
          subject: { externalId: person.id },
          relation,
          object: { externalId: object },
          startYear: spell.start,
          endYear: spell.end,
          qualifiers,
          sourceUrl: articleUrl(lead.title, lead.revision),
        })
        const played = (spell: Spell) => ({
          ...spell.apps === undefined ? {} : { appearances: spell.apps },
          ...spell.goals === undefined ? {} : { goals: spell.goals },
          ...spell.loan ? { loan: true } : {},
        })
        for (const spell of career.clubs) {
          const club = clubOf(spell)
          if (!club || NOT_A_SPELL.test(spell.note))
            continue
          thing(club, 'club', clubs.get(club)!.name)
          fact('played_for', club, spell, played(spell))
        }
        for (const spell of career.national) {
          const country = countryOf(spell)
          if (!country)
            continue
          thing(country, 'country', countries.get(country)!.name)
          fact('played_for_country', country, spell, played(spell))
        }
        for (const spell of career.managed) {
          const club = clubOf(spell)
          const country = club ? undefined : countryOf(spell)
          const role = inCharge(spell.note)
          if ((!club && !country) || !role)
            continue
          if (club)
            thing(club, 'club', clubs.get(club)!.name)
          else
            thing(country!, 'country', countries.get(country!)!.name)
          fact(club ? 'managed' : 'managed_country', club ?? country!, spell, role === 'caretaker' ? { caretaker: true } : {})
        }
      }
      yield { entities: [...entities.values()], facts, cursor: { next: at + size } }
    }
  }

  return { id: SOURCE, provides: ['entities', 'facts'], isConfigured: () => true, load }
}
