import type { RawEntity, RawFact } from '@ld/ingest'
import { slug } from '@ld/ingest'

// API-Football's shapes, checked against real answers from its v3 interface on 2026-12-04 (free plan).

export const SOURCE = 'apiFootball'
const SITE = 'https://www.api-football.com'

export interface ApiTeam { team: { id: number, name: string, country?: string | null, national?: boolean }, venue?: { id?: number | null, name?: string | null } | null }

export interface ApiPlayer {
  player: { id: number, name: string, firstname?: string | null, lastname?: string | null, nationality?: string | null, birth?: { date?: string | null } | null }
  statistics: Array<{ team: { id: number }, games?: { appearences?: number | null } | null, goals?: { total?: number | null } | null }>
}

export interface ApiCoach {
  id: number
  name: string
  firstname?: string | null
  lastname?: string | null
  nationality?: string | null
  birth?: { date?: string | null } | null
  career?: Array<{ team: { id: number, name: string }, start?: string | null, end?: string | null }>
}

/** Countries the service names two ways (seen on 2026-12-04: Matěj Kovář is from "Czech Republic", Radek Vítek from "Czechia"). */
const SAME_COUNTRY: Record<string, string> = { Czechia: 'Czech Republic' }
const countryName = (name: string) => SAME_COUNTRY[name] ?? name
export const countryId = (name: string) => `country:${slug(countryName(name))}`
export const country = (name: string): RawEntity => ({ source: SOURCE, externalId: countryId(name), kind: 'country', name: countryName(name) })
export const personId = (id: number) => `person:${id}`
export const coachId = (id: number) => `coach:${id}`
export const clubId = (id: number) => `club:${id}`

/**
 * The name people use. The service sends a short one ("H. Maguire") and the legal one (firstname "Jacob Harry",
 * lastname "Maguire"); the given name that starts with the initial, then the short surname, is "Harry Maguire".
 */
export function commonName(who: { name: string, firstname?: string | null, lastname?: string | null }): string {
  const full = [who.firstname, who.lastname].filter(Boolean).join(' ')
  const short = /^(\p{Lu})\.\s+(\S.*)$/u.exec(who.name.trim())
  if (!short)
    return who.name.trim() || full
  const given = (who.firstname ?? '').split(/\s+/).find(g => g.startsWith(short[1]!))
  return given ? `${given} ${short[2]}` : full || who.name
}

export function person(externalId: string, who: ApiPlayer['player'] | ApiCoach): RawEntity {
  const full = [who.firstname, who.lastname].filter(Boolean).join(' ')
  const birth = who.birth?.date ?? undefined
  const name = commonName(who)
  return { source: SOURCE, externalId, kind: 'person', name, aliases: [...new Set([who.name, full])].filter(a => a && a !== name), birthDate: birth && /^\d{4}-\d{2}-\d{2}$/.test(birth) ? birth : undefined }
}

export function teamEntities(found: ApiTeam): { entities: RawEntity[], facts: RawFact[] } {
  const id = clubId(found.team.id)
  const club: RawEntity = { source: SOURCE, externalId: id, kind: 'club', name: found.team.name, country: undefined }
  const ground = found.venue?.id && found.venue.name ? { source: SOURCE, externalId: `venue:${found.venue.id}`, kind: 'stadium', name: found.venue.name } satisfies RawEntity : undefined
  return {
    entities: [club, ...ground ? [ground] : []],
    facts: ground ? [{ source: SOURCE, subject: { externalId: id }, relation: 'home_ground', object: { externalId: ground.externalId }, sourceUrl: SITE }] : [],
  }
}

export interface Season { year: number, apps: number, goals: number }

/**
 * Runs of seasons as spells. A run that reaches the first or last season asked for may be longer than what was read,
 * so that end is left unsaid: a guessed year would read as a disagreement with another source.
 */
export function spells(seasons: Season[], first: number, last: number): Array<{ startYear?: number, endYear?: number, apps: number, goals: number }> {
  const runs: Season[][] = []
  for (const season of [...seasons].sort((a, b) => a.year - b.year)) {
    const run = runs.at(-1)
    if (run && season.year - run.at(-1)!.year <= 1)
      run.push(season)
    else
      runs.push([season])
  }
  return runs.map(run => ({
    startYear: run[0]!.year <= first ? undefined : run[0]!.year,
    endYear: run.at(-1)!.year >= last ? undefined : run.at(-1)!.year + 1,
    apps: run.reduce((sum, s) => sum + s.apps, 0),
    goals: run.reduce((sum, s) => sum + s.goals, 0),
  }))
}

export function membership(subject: string, relation: string, object: string, spell: { startYear?: number, endYear?: number, apps?: number, goals?: number }): RawFact {
  return { source: SOURCE, subject: { externalId: subject }, relation, object: { externalId: object }, startYear: spell.startYear, endYear: spell.endYear, qualifiers: spell.apps === undefined ? {} : { appearances: spell.apps, goals: spell.goals }, sourceUrl: SITE }
}

export const yearIn = (date: string | null | undefined): number | undefined => (/^\d{4}/.test(date ?? '') ? Number(date!.slice(0, 4)) : undefined)
