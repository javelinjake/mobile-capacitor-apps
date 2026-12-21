import type { Binding, RawEntity, RawFact } from '@ld/ingest'
import { yearOf } from '@ld/ingest'

export const SOURCE = 'wikidata'

/** P1642 "acquisition transaction" when a spell was a loan. */
export const LOAN_VALUES = new Set(['Q2914547'])
// States a player can be a citizen of that no football question means: the United Kingdom and those before it.
const NOT_A_FOOTBALL_NATION = new Set(['Q145', 'Q174193', 'Q161885', 'Q215530'])

// Earlier or formal names of a country fans know by one. Countries that fielded their own teams stay as they are.
const SAME_NATION: Record<string, string> = {
  Q29999: 'Q55', // Kingdom of the Netherlands
  Q756617: 'Q35', // Kingdom of Denmark
  Q172579: 'Q38', // Kingdom of Italy
  Q70802: 'Q142', // French Third Republic
  Q713750: 'Q183', // West Germany
  Q7318: 'Q183', // Nazi Germany
  Q41304: 'Q183', // Weimar Republic
  Q43287: 'Q183', // German Empire
  Q1206012: 'Q183', // German Reich
}

// "Juniors" and "Olympic" are parts of senior clubs' names (Boca Juniors), so only whole phrases count.
const YOUTH_OR_RESERVE = /\b(?:under[- ]?\d\d|u-?\d\d|youth|reserves?|academy|junior team|women'?s?|ladies|futsal|beach|olympic (?:football )?team)\b|\s(?:B|C|II|III)$/i

/** Youth, reserve, B and women's sides are not the club a question means. */
export const isSeniorTeam = (label: string): boolean => !YOUTH_OR_RESERVE.test(label)

/** "Manchester United F.C." as a fan says it. */
export function clubName(label: string): string {
  return label.replace(/\b(?:A\.F\.C\.|F\.C\.|AFC|FC|C\.F\.)(?=\s|$)/g, '').replace(/\s+/g, ' ').trim() || label
}

export const sourceUrl = (qid: string) => `https://www.wikidata.org/wiki/${qid}`

const number = (value: string | undefined) => (value === undefined || !Number.isFinite(Number(value)) ? undefined : Number(value))

interface Spell { row: Binding, start?: number, end?: number, apps?: number, goals?: number, loan: boolean }

/**
 * Membership statements as spells. One statement can come back as several rows (a row per value of each qualifier), and
 * a person and team with a dated statement lose any undated one, which only repeats it.
 */
function spells(rows: Binding[], key: (row: Binding) => string): Spell[] {
  const byKey = new Map<string, Spell>()
  for (const row of rows) {
    const start = yearOf(row.start)
    const id = `${key(row)}\n${start ?? ''}`
    const had = byKey.get(id)
    const next: Spell = { row, start, end: yearOf(row.end), apps: number(row.apps), goals: number(row.goals), loan: LOAN_VALUES.has(row.acquisition ?? '') }
    byKey.set(id, had ? { ...had, end: had.end ?? next.end, apps: had.apps ?? next.apps, goals: had.goals ?? next.goals, loan: had.loan || next.loan } : next)
  }
  const all = [...byKey.values()]
  const dated = new Set(all.filter(s => s.start !== undefined || s.end !== undefined).map(s => key(s.row)))
  return all.filter(s => s.start !== undefined || s.end !== undefined || !dated.has(key(s.row)))
}

function fact(subject: string, relation: string, object: string, spell?: Spell): RawFact {
  const qualifiers: Record<string, unknown> = {}
  if (spell?.loan)
    qualifiers.loan = true
  if (spell?.apps !== undefined)
    qualifiers.appearances = spell.apps
  if (spell?.goals !== undefined)
    qualifiers.goals = spell.goals
  return { source: SOURCE, subject: { externalId: subject }, relation, object: { externalId: object }, startYear: spell?.start, endYear: spell?.end, qualifiers, sourceUrl: sourceUrl(subject) }
}

/** Rows of ?person ?start ?end ?apps ?goals ?acquisition for one club. */
export function playedFor(rows: Binding[], club: string): RawFact[] {
  return spells(rows, r => r.person!).map(s => fact(s.row.person!, 'played_for', club, s))
}

/** A national side is a country played for, never a club. */
export function playedForCountry(rows: Binding[], country: string): RawFact[] {
  return spells(rows, r => r.person!).map(s => fact(s.row.person!, 'played_for_country', country, s))
}

/** Rows of ?person ?club ?start ?end. */
export function managed(rows: Binding[]): RawFact[] {
  return spells(rows, r => `${r.person}\n${r.club}`).map(s => fact(s.row.person!, 'managed', s.row.club!, s))
}

export function homeGround(rows: Binding[], club: string): RawFact[] {
  return spells(rows, r => r.value!).map(s => fact(club, 'home_ground', s.row.value!, s))
}

export function inLeague(rows: Binding[], club: string): RawFact[] {
  return spells(rows, r => r.value!).map(s => fact(club, 'in_league', s.row.value!, s))
}

const list = (value: string | undefined) => (value ? value.split('|').filter(Boolean) : [])

function meta(row: Binding): Record<string, unknown> {
  return {
    ...row.article ? { article: row.article } : {},
    ...row.sitelinks ? { sitelinks: Number(row.sitelinks) } : {},
  }
}

export interface People {
  entities: RawEntity[]
  facts: RawFact[]
  /** Countries named as nationalities, still to be described. */
  countries: string[]
}

/**
 * Rows of ?person ?label ?aliases ?birth ?sport ?citizen ?article. Nationality is the country played for where
 * Wikidata says; citizenship otherwise, except "United Kingdom", which no football question means.
 */
export function people(rows: Binding[]): People {
  const entities: RawEntity[] = []
  const facts: RawFact[] = []
  const countries = new Set<string>()
  for (const row of rows) {
    if (!row.person || !row.label)
      continue
    const birth = /^(\d{4}-\d{2}-\d{2})T/.exec(row.birth ?? '')?.[1]
    entities.push({
      source: SOURCE,
      externalId: row.person,
      kind: 'person',
      name: row.label,
      aliases: list(row.aliases).filter(a => a !== row.label),
      birthDate: birth && !birth.endsWith('-00') ? birth : undefined,
      meta: meta(row),
    })
    const sport = list(row.sport)
    const named = (sport.length > 0 ? sport : list(row.citizen)).filter(c => !NOT_A_FOOTBALL_NATION.has(c))
    for (const country of new Set(named.map(c => SAME_NATION[c] ?? c))) {
      countries.add(country)
      facts.push(fact(row.person, 'nationality', country))
    }
  }
  return { entities, facts, countries: [...countries] }
}

/** Rows of ?item ?label ?aliases ?article ?country for clubs, stadiums, countries and leagues. */
export function things(rows: Binding[], kind: 'club' | 'stadium' | 'country' | 'league'): RawEntity[] {
  return rows.filter(row => row.item && row.label).map((row) => {
    const name = kind === 'club' ? clubName(row.label!) : row.label!
    return {
      source: SOURCE,
      externalId: row.item!,
      kind,
      name,
      aliases: [row.label!, ...list(row.aliases)].filter(a => a !== name),
      country: row.country,
      meta: meta(row),
    }
  })
}
