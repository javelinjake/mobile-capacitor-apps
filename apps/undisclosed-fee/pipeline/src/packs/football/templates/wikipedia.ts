import type { Fact, Facts } from '../../../templates/facts'
import type { Answer, SlotValues, Template } from '../../../templates/types'
import { bySubject, factIds, relevanceFrom, strength, thingFor } from '../../../templates/types'
import { ENGLAND, inProse } from './players'

// Questions that need what Wikipedia's lists give: complete international records, tournament squads and the people
// who have managed a country.

interface CapsList { min: number | null }

/** True when the country's list promises everyone with this many caps. */
function listed(facts: Facts, country: string, from: number): boolean {
  const list = facts.get(country).meta.capsList as CapsList | undefined
  return !!list && list.min !== null && list.min <= from
}

function atLeast(facts: Facts, values: SlotValues, figure: 'appearances' | 'goals'): Answer[] {
  const wanted = Number(values.count)
  const fits = (f: Fact) => f.qualifiers.listed === true && Number(f.qualifiers[figure] ?? 0) >= wanted
  return [...bySubject(facts.naming('played_for_country', String(values.country)).filter(fits))]
    .map(([person, spells]) => ({ entityId: person, factIds: factIds(spells), relevance: relevanceFrom(strength(spells)) }))
}

const countryTopic = (name: string) => (name === ENGLAND ? 'england' as const : 'world-cups' as const)

export const countryCaps: Template = {
  id: 'country-caps',
  completeList: true,
  answerKind: 'player',
  slots: { country: { kind: 'country', minFame: 1 }, count: { kind: 'threshold', values: [50, 100] } },
  allow: (v, f) => listed(f, String(v.country), Number(v.count)),
  prompt: (v, f) => `Name a player with ${v.count} or more caps for ${inProse(thingFor(v, 'country', f).name)}`,
  topic: (v, _, f) => countryTopic(thingFor(v, 'country', f).name),
  answers: (f, v) => atLeast(f, v, 'appearances'),
  notes: 'Senior caps, as Wikipedia\'s list of the country\'s internationals had them when it was last read.',
}

export const countryGoals: Template = {
  id: 'country-goals',
  completeList: true,
  answerKind: 'player',
  slots: { country: { kind: 'country', minFame: 1 }, count: { kind: 'threshold', values: [10, 20] } },
  // Someone can score ten in a handful of games, so only a list of everyone will do.
  allow: (v, f) => listed(f, String(v.country), 1),
  prompt: (v, f) => `Name a player with ${v.count} or more goals for ${inProse(thingFor(v, 'country', f).name)}`,
  topic: (v, _, f) => countryTopic(thingFor(v, 'country', f).name),
  answers: (f, v) => atLeast(f, v, 'goals'),
  notes: 'Senior international goals, as Wikipedia\'s list had them when it was last read.',
}

export const tournamentSquad: Template = {
  id: 'tournament-squad',
  completeList: true,
  answerKind: 'player',
  slots: { squad: { kind: 'squad', minFame: 0 } },
  prompt: (v, f) => {
    const { nation, year, tournament } = thingFor(v, 'squad', f).meta as { nation: string, year: number, tournament: string }
    return `Name a player in ${inProse(nation)}'s squad for ${tournament === 'Euro' ? `Euro ${year}` : `the ${year} ${tournament}`}`
  },
  topic: (v, _, f) => countryTopic(String(thingFor(v, 'squad', f).meta.nation)),
  answers: (f, v) => [...bySubject(f.naming('in_squad', String(v.squad)))].map(([person, facts]) => ({ entityId: person, factIds: factIds(facts) })),
  notes: 'Everyone named in the squad, whether or not they played.',
}

export const countryManagers: Template = {
  id: 'country-managers',
  completeList: true,
  answerKind: 'manager',
  slots: { country: { kind: 'country', minFame: 1 } },
  allow: (v, f) => !!f.get(String(v.country)).meta.managerList,
  prompt: (v, f) => `Name a manager of the ${thingFor(v, 'country', f).name} national team`,
  topic: () => 'managers',
  answers: (f, v) => [...bySubject(f.naming('managed_country', String(v.country)))]
    .map(([person, spells]) => ({ entityId: person, factIds: factIds(spells), relevance: relevanceFrom(strength(spells)) })),
  notes: 'Caretakers count.',
}
