import type { Domain, MatchCandidate, RawEntity } from '@ld/ingest'
import { isPrimaryArticle } from '../../names'

export const KINDS = ['person', 'club', 'stadium', 'country', 'league', 'squad', 'honour'] as const
export type Kind = (typeof KINDS)[number]

export const RELATIONS = ['played_for', 'played_for_country', 'managed', 'home_ground', 'nationality', 'in_league', 'managed_country', 'in_squad', 'honoured'] as const
export type Relation = (typeof RELATIONS)[number]

/** An article titled with the bare name is the one Wikipedia sends that name to: the person people mean by it. */

/**
 * API-Football gives birth dates and legal names, which Wikidata keeps as aliases. A person whose name or alias is
 * shared with exactly one candidate born the same day is that candidate. A club, ground or country is the one thing
 * of its name or alias.
 * Anything less certain (a birth date a day out, no birth date) goes to a person.
 */
export function apiFootballMatch(record: RawEntity, candidates: MatchCandidate[]): string | null {
  // Candidates share a name or alias with the record: "Türkiye" finds Turkey, "Wolves" Wolverhampton Wanderers.
  if (record.kind !== 'person')
    return candidates.length === 1 ? candidates[0]!.id : null
  const born = record.birthDate ? candidates.filter(c => c.birthDate === record.birthDate) : []
  return born.length === 1 ? born[0]!.id : null
}

/**
 * A player and a manager are one kind, `person`: many are both. The game's own people (the seed) carry no birth date,
 * so they join a namesake only when Wikipedia treats exactly one of them as the person of that name.
 */
export const footballDomain: Domain = {
  personKinds: ['person'],
  nameIsIdentity: ['country', 'league', 'squad', 'honour'],
  autoMatch(record, candidates) {
    // A list names a ground or a club without saying where it is: one thing of that exact name is it.
    if (record.source === 'lists')
      return candidates.length === 1 ? candidates[0]!.id : null
    if (record.source === 'apiFootball')
      return apiFootballMatch(record, candidates)
    if (record.source !== 'seed') {
      // The same rule the other way round, for the game's person who was here first and has no article yet.
      const own = candidates.filter(c => c.meta.seedId && !c.meta.article && isPrimaryArticle(record.meta ?? {}, c.name))
      return own.length === 1 ? own[0]!.id : null
    }
    const names = [record.name, ...record.aliases?.filter(a => a.includes(' ')) ?? []]
    const primary = candidates.filter(c => names.some(name => isPrimaryArticle(c.meta, name)))
    return primary.length === 1 ? primary[0]!.id : null
  },
}
