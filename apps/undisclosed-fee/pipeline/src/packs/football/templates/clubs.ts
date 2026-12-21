import type { Fact, Facts } from '../../../templates/facts'
import type { Answer, Template } from '../../../templates/types'
import { bySubject, factIds, relevanceFrom, strength, thingFor } from '../../../templates/types'

/**
 * Managed at or after `year`. A spell with no end counts only if it began by then, since an old one left open is more
 * often a missing date than a manager still in post; one with no dates cannot be placed at all.
 */
const since = (fact: Fact, year: number) => (fact.end ?? fact.start ?? 0) >= year

export const managedClub: Template = {
  id: 'managed-club',
  // "Since a year" cannot count a spell nobody dated.
  longList: 40,
  answerKind: 'manager',
  slots: { club: { kind: 'club', minFame: 40 }, year: { kind: 'year', values: [1980, 1992] } },
  prompt: (v, f) => `Name a manager of ${thingFor(v, 'club', f).name} since ${v.year}`,
  topic: () => 'managers',
  answers(f, v) {
    return [...bySubject(f.naming('managed', String(v.club)).filter(m => since(m, Number(v.year))))]
      .map(([person, spells]) => ({ entityId: person, factIds: factIds(spells), relevance: relevanceFrom(strength(spells)) }))
  },
  notes: 'Includes caretaker spells that Wikidata records. Spells with no dates are left out.',
  // Wikidata files assistants as coaches too, and has no link at all for some who really did manage.
  alwaysReview: 'coaching statements include assistants and miss some managers',
}

function clubsOf(facts: Facts, relation: string, person: string): Answer[] {
  const byClub = new Map<string, Fact[]>()
  for (const fact of facts.about(relation, person))
    byClub.set(fact.object, [...byClub.get(fact.object) ?? [], fact])
  return [...byClub].map(([club, spells]) => ({ entityId: club, factIds: factIds(spells), relevance: relevanceFrom(strength(spells)) }))
}

export const managerClubs: Template = {
  id: 'manager-clubs',
  answerKind: 'club',
  slots: { manager: { kind: 'manager', minFame: 70 } },
  prompt: (v, f) => `Name a club ${thingFor(v, 'manager', f).name} has managed`,
  topic: () => 'managers',
  answers: (f, v) => clubsOf(f, 'managed', String(v.manager)),
  notes: 'Senior clubs only. National teams do not count.',
  alwaysReview: 'coaching statements include assistants and miss some clubs',
}

const clubsIn = (facts: Facts, league: string) => facts.naming('in_league', league)

export const leagueClubs: Template = {
  id: 'league-clubs',
  answerKind: 'club',
  slots: { league: { kind: 'league', minFame: 1 } },
  prompt: (v, f) => `Name a club that has played in the ${thingFor(v, 'league', f).name}`,
  topic: () => 'premier-league',
  answers: (f, v) => [...bySubject(clubsIn(f, String(v.league)))].map(([club, facts]) => ({ entityId: club, factIds: factIds(facts) })),
  notes: 'Any season.',
  alwaysReview: 'a club missing its league statement would be marked wrong',
}

export const leagueGrounds: Template = {
  id: 'league-grounds',
  answerKind: 'stadium',
  slots: { league: { kind: 'league', minFame: 1 } },
  prompt: (v, f) => `Name a ground used in the ${thingFor(v, 'league', f).name}`,
  topic: () => 'premier-league',
  answers(f, v) {
    const grounds = new Map<string, number[]>()
    for (const [club, membership] of bySubject(clubsIn(f, String(v.league)))) {
      // The league's own years: a ground left before it began was never used in it.
      for (const ground of f.about('home_ground', club).filter(g => g.end === null || g.end >= 1993))
        grounds.set(ground.object, [...grounds.get(ground.object) ?? [], ground.id, ...factIds(membership)])
    }
    return [...grounds].map(([entityId, ids]) => ({ entityId, factIds: ids }))
  },
  notes: 'Grounds a member club has used since 1993.',
  alwaysReview: 'a ground may predate or follow its club\'s time in the league',
}
