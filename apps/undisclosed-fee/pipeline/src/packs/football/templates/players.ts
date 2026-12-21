import type { Topic } from '@ld/undisclosed-fee-core'
import type { Fact, Facts } from '../../../templates/facts'
import type { Answer, Template } from '../../../templates/types'
import { bySubject, factIds, played, relevanceFrom, strength, thingFor } from '../../../templates/types'

export const ENGLAND = 'England'

const squadOf = (facts: Facts, club: string) => bySubject(facts.naming('played_for', club).filter(played))

const countryNamed = (facts: Facts, name: string) => facts.things('country').find(c => c.name === name)

function isEnglishClub(facts: Facts, id: string) {
  const nation = facts.get(id).meta.nation
  const england = countryNamed(facts, ENGLAND)
  return !!england && (england.meta.externalId === nation || nation === 'Q145' || nation === 'Q21')
}

/** The nineties when most of the answers' spells began then; otherwise by where the clubs are. */
function clubTopic(facts: Facts, clubs: string[], answers: Answer[]): Topic {
  const starts = answers.flatMap(a => clubs.flatMap(club => facts.about('played_for', a.entityId).filter(f => f.object === club && f.start !== null).map(f => f.start!))).sort((a, b) => a - b)
  const median = starts[Math.floor(starts.length / 2)]
  if (median !== undefined && median >= 1990 && median < 2000)
    return '90s-football'
  return clubs.every(club => isEnglishClub(facts, club)) ? 'premier-league' : 'european-nights'
}

/** Players of a club who also hold `other` facts, each answer resting on both. */
function squadWith(facts: Facts, club: string, other: (person: string) => Fact[]): Answer[] {
  return [...squadOf(facts, club)].flatMap(([person, spells]) => {
    const also = other(person)
    return also.length === 0 ? [] : [{ entityId: person, factIds: factIds([...spells, ...also]), relevance: relevanceFrom(strength(spells)) }]
  })
}

const TAKES_THE = /^(?:Netherlands|Republic|United|Soviet|Czech Republic|Democratic|Gambia|Philippines|Bahamas|Faroe)/

export const inProse = (country: string) => (TAKES_THE.test(country) ? `the ${country}` : country)

export const playedForBoth: Template = {
  id: 'played-for-both',
  answerKind: 'player',
  slots: { a: { kind: 'club', minFame: 55 }, b: { kind: 'club', minFame: 55 } },
  unordered: ['a', 'b'],
  prompt: (v, f) => `Name a player who played for both ${thingFor(v, 'a', f).name} and ${thingFor(v, 'b', f).name}`,
  topic: (v, answers, f) => clubTopic(f, [String(v.a), String(v.b)], answers),
  answers(f, v) {
    const other = squadOf(f, String(v.b))
    return [...squadOf(f, String(v.a))].flatMap(([person, spells]) => {
      const there = other.get(person)
      if (!there)
        return []
      const weaker = Math.min(relevanceFrom(strength(spells)), relevanceFrom(strength(there)))
      return [{ entityId: person, factIds: factIds([...spells, ...there]), relevance: weaker }]
    })
  },
  notes: 'Loans count. Youth and reserve teams do not.',
}

export const nationalityAtClub: Template = {
  id: 'nationality-at-club',
  answerKind: 'player',
  slots: { country: { kind: 'country', minFame: 1 }, club: { kind: 'club', minFame: 55 } },
  // Nearly everyone at an English club is English, which asks nothing.
  allow: (v, f) => f.get(String(v.country)).name !== ENGLAND,
  prompt: (v, f) => `Name a player from ${inProse(thingFor(v, 'country', f).name)} who has played for ${thingFor(v, 'club', f).name}`,
  topic: () => 'cult-heroes',
  answers: (f, v) => squadWith(f, String(v.club), person => f.about('nationality', person).filter(n => n.object === v.country)),
  notes: 'Nationality is the country played for where Wikidata says, citizenship otherwise. Loans count.',
}

export const cappedAndClub: Template = {
  id: 'capped-and-club',
  answerKind: 'player',
  slots: { club: { kind: 'club', minFame: 40 } },
  prompt: (v, f) => `Name an England international who played for ${thingFor(v, 'club', f).name}`,
  topic: () => 'england',
  answers(f, v) {
    const england = countryNamed(f, ENGLAND)?.id
    return squadWith(f, String(v.club), person => f.about('played_for_country', person).filter(c => c.object === england && played(c)))
  },
  notes: 'A senior England appearance at any time. They need not have been capped while at the club.',
}
