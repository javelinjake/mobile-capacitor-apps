import type { Cursor, Page, PoliteHttp, RawEntity, RawFact, Scope, SourceAdapter } from '@ld/ingest'
import type { ApiCoach, ApiPlayer, ApiTeam, Season } from './mapping'
import * as map from './mapping'

export const BASE = 'https://v3.football.api-sports.io'

/** The `apiFootball` part of a scope file: team ids in this source's numbering, and the seasons to read. */
export interface ApiScope { teams?: number[], seasons?: { from: number, to: number } }

interface Envelope<T> { response: T[], errors?: unknown, paging?: { current: number, total: number } }

export interface ApiFootballOptions {
  http: PoliteHttp
  key: () => string | undefined
  base?: string
  /** The last page of a list the plan allows (the free plan stops at 3). Pages after it are not asked for. */
  maxPage?: number
  log?: (line: string) => void
}

export function apiFootballAdapter(options: ApiFootballOptions): SourceAdapter {
  const root = options.base ?? BASE
  async function get<T>(path: string, params: Record<string, string | number>): Promise<Envelope<T>> {
    const query = new URLSearchParams(Object.fromEntries(Object.entries(params).map(([k, v]) => [k, String(v)])))
    const body = await options.http.json<Envelope<T>>(`${root}${path}?${query}`, { headers: { 'x-apisports-key': options.key() ?? '' } })
    // Failures, the daily allowance among them, arrive with a 200 and a filled `errors`.
    const errors = Array.isArray(body.errors) ? body.errors : Object.values(body.errors ?? {})
    if (errors.length > 0)
      throw new Error(`API-Football: ${errors.join(' ')}`)
    return body
  }

  async function teamPage(id: number, seasons: { from: number, to: number }): Promise<{ entities: RawEntity[], facts: RawFact[] }> {
    const [found] = (await get<ApiTeam>('/teams', { id })).response
    if (!found)
      return { entities: [], facts: [] }
    const national = !!found.team.national
    const base = national ? { entities: [map.country(found.team.name)], facts: [] as RawFact[] } : map.teamEntities(found)
    const target = national ? map.countryId(found.team.name) : map.clubId(id)
    const players = new Map<number, { who: ApiPlayer['player'], seasons: Season[] }>()
    for (let year = seasons.from; year <= seasons.to; year++) {
      for (let page = 1, total = 1; page <= total; page++) {
        if (options.maxPage !== undefined && page > options.maxPage) {
          options.log?.(`API-Football: ${found.team.name} ${year} has ${total} pages of players; the plan allows ${options.maxPage}, so the rest are left out.`)
          break
        }
        const body = await get<ApiPlayer>('/players', { team: id, season: year, page })
        total = body.paging?.total ?? 1
        for (const row of body.response) {
          const stats = row.statistics.filter(s => s.team.id === id)
          const apps = stats.reduce((sum, s) => sum + (s.games?.appearences ?? 0), 0)
          if (apps === 0)
            continue
          const had = players.get(row.player.id) ?? { who: row.player, seasons: [] }
          had.seasons.push({ year, apps, goals: stats.reduce((sum, s) => sum + (s.goals?.total ?? 0), 0) })
          players.set(row.player.id, had)
        }
      }
    }
    const countries = new Map<string, RawEntity>()
    const entities = [...base.entities]
    const facts = [...base.facts]
    const nationality = (who: string, name: string | null | undefined) => {
      if (!name)
        return
      countries.set(name, map.country(name))
      facts.push(map.membership(who, 'nationality', map.countryId(name), {}))
    }
    for (const { who, seasons: played } of players.values()) {
      const externalId = map.personId(who.id)
      entities.push(map.person(externalId, who))
      nationality(externalId, who.nationality)
      for (const spell of map.spells(played, seasons.from, seasons.to))
        facts.push(map.membership(externalId, national ? 'played_for_country' : 'played_for', target, spell))
    }
    if (!national) {
      for (const coach of (await get<ApiCoach>('/coachs', { team: id })).response) {
        const externalId = map.coachId(coach.id)
        entities.push(map.person(externalId, coach))
        nationality(externalId, coach.nationality)
        for (const spell of (coach.career ?? []).filter(c => c.team.id === id))
          facts.push(map.membership(externalId, 'managed', target, { startYear: map.yearIn(spell.start), endYear: map.yearIn(spell.end) }))
      }
    }
    const described = new Set(entities.map(e => e.externalId))
    return { entities: [...entities, ...[...countries.values()].filter(c => !described.has(c.externalId))], facts }
  }

  return {
    id: map.SOURCE,
    provides: ['entities', 'facts', 'verify'],
    isConfigured: env => !!env.API_FOOTBALL_KEY,

    async* load(scope: Scope, cursor?: Cursor): AsyncIterable<Page> {
      const mine = (scope.apiFootball ?? {}) as ApiScope
      const teams = mine.teams ?? []
      for (let at = Number(cursor?.next ?? 0); at < teams.length && mine.seasons; at++)
        yield { ...await teamPage(teams[at]!, mine.seasons), cursor: { next: at + 1 } }
    },

    /** One request a player: which teams they have had. Only a yes is read; silence is not a denial. */
    async verify(claims) {
      const teams = new Map<string, Set<number>>()
      const verdicts: Array<'confirms' | 'unknown'> = []
      for (const claim of claims) {
        const who = claim.subject.externalIds[map.SOURCE]
        const club = claim.object.externalIds[map.SOURCE]
        if (claim.relation !== 'played_for' || !who?.startsWith('person:') || !club?.startsWith('club:')) {
          verdicts.push('unknown')
          continue
        }
        let had = teams.get(who)
        if (!had) {
          had = new Set((await get<{ team: { id: number } }>('/players/teams', { player: who.slice('person:'.length) })).response.map(r => r.team.id))
          teams.set(who, had)
        }
        verdicts.push(had.has(Number(club.slice('club:'.length))) ? 'confirms' : 'unknown')
      }
      return verdicts
    },
  }
}
