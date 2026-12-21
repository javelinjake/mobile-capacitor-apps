import { adapterProblems } from '@ld/ingest'
import { describe, expect, it } from 'vitest'
import { apiFootballMatch } from '../src/packs/football/domain'
import { apiFootballAdapter } from '../src/packs/football/sources/apiFootball/adapter'
import { baseUrl, meteredFetch } from '../src/packs/football/sources/apiFootball/http'
import { commonName, country, spells } from '../src/packs/football/sources/apiFootball/mapping'

// Trimmed from real answers (free plan, 2026-12-04): short names like "A. Person", legal names split into firstname
// and lastname, appearances under `games.appearences` (sic), and failures sent with a 200 and a filled `errors`.
const replies: Record<string, unknown[]> = {
  '/teams': [{ team: { id: 45, name: 'Northtown', national: false }, venue: { id: 7, name: 'North Park' } }],
  '/players': [{ player: { id: 1, name: 'A. Person', firstname: 'Alan', lastname: 'Person', nationality: 'England', birth: { date: '1970-01-01' } }, statistics: [{ team: { id: 45 }, games: { appearences: 20 }, goals: { total: 3 } }] }],
  '/coachs': [{ id: 9, name: 'B. Boss', firstname: 'Bill', lastname: 'Boss', career: [{ team: { id: 45, name: 'Northtown' }, start: '2011-07-01', end: null }] }],
  '/players/teams': [{ team: { id: 45 } }],
}
const http = { json: async (url: string) => ({ response: replies[new URL(url).pathname] ?? [], errors: [], paging: { current: 1, total: 1 } }) }
const adapter = apiFootballAdapter({ http: http as never, key: () => 'test' })
const scope = { name: 'x', apiFootball: { teams: [45], seasons: { from: 2010, to: 2012 } } }

describe('apiFootball adapter', () => {
  it('keeps the contract', async () => {
    expect(await adapterProblems(adapter, scope)).toEqual([])
  })

  it('is not configured without a key', () => {
    expect(adapter.isConfigured({})).toBe(false)
    expect(adapter.isConfigured({ API_FOOTBALL_KEY: 'k' })).toBe(true)
  })

  it('leaves unsaid any year its seasons cannot show', () => {
    const season = (year: number) => ({ year, apps: 10, goals: 1 })
    expect(spells([season(2010), season(2011)], 2010, 2020)).toEqual([{ startYear: undefined, endYear: 2012, apps: 20, goals: 2 }])
    expect(spells([season(2014), season(2020)], 2010, 2020)).toMatchObject([{ startYear: 2014, endYear: 2015 }, { startYear: 2020, endYear: undefined }])
  })

  it('reports a refusal sent with a successful status', async () => {
    const refused = apiFootballAdapter({ http: { json: async () => ({ response: [], errors: { requests: 'You have reached the request limit' } }) } as never, key: () => 'k' })
    await expect(adapterProblems(refused, scope)).rejects.toThrow('request limit')
  })

  it('confirms a claim it holds and is silent on the rest', async () => {
    const ref = (externalId: string) => ({ id: externalId, kind: 'x', name: externalId, meta: {}, externalIds: { apiFootball: externalId } })
    const claim = (object: string) => ({ factId: 1, relation: 'played_for', subject: ref('person:1'), object: ref(object) })
    expect(await adapter.verify!([claim('club:45'), claim('club:46')])).toEqual(['confirms', 'unknown'])
  })
})

describe('apiFootball, from first contact with the real service', () => {
  it('names people the way they are known, keeping the service\'s names as aliases', () => {
    expect(commonName({ name: 'H. Maguire', firstname: 'Jacob Harry', lastname: 'Maguire' })).toBe('Harry Maguire')
    expect(commonName({ name: 'L. Shaw', firstname: 'Luke Paul', lastname: 'Hoare Shaw' })).toBe('Luke Shaw')
    expect(commonName({ name: 'Bruno Fernandes', firstname: 'Bruno Miguel', lastname: 'Borges Fernandes' })).toBe('Bruno Fernandes')
    expect(commonName({ name: 'M. Carrick', firstname: null, lastname: null })).toBe('M. Carrick')
  })

  it('treats the service\'s two names for one country as one', () => {
    expect(country('Czechia')).toEqual(country('Czech Republic'))
  })

  it('stops paging where the plan does, and says so', async () => {
    const lines: string[] = []
    const asked: string[] = []
    const paged = { json: async (url: string) => {
      asked.push(url)
      return { response: replies[new URL(url).pathname] ?? [], errors: [], paging: { current: 1, total: 4 } }
    } }
    const limited = apiFootballAdapter({ http: paged as never, key: () => 'k', maxPage: 3, log: line => lines.push(line) })
    for await (const _ of limited.load!({ name: 'x', apiFootball: { teams: [45], seasons: { from: 2023, to: 2023 } } } as never)) { /* read it all */ }
    expect(asked.filter(u => u.includes('/players?')).map(u => new URL(u).searchParams.get('page'))).toEqual(['1', '2', '3'])
    expect(lines.join(' ')).toMatch(/4 pages .* allows 3/)
  })

  it('accepts the address as a bare host', () => {
    expect(baseUrl('v3.football.api-sports.io', 'x')).toBe('https://v3.football.api-sports.io')
    expect(baseUrl(undefined, 'https://a.b/')).toBe('https://a.b')
  })
})

describe('the API-Football allowance', () => {
  const answer = (day: string, minute: string) => new Response('{}', { headers: { 'x-ratelimit-requests-remaining': day, 'x-ratelimit-remaining': minute } })

  it('believes the lowest day\'s count it has seen, and stops before the kept requests', async () => {
    const days = ['20', '25', '12', '30']
    const meter = meteredFetch({ keep: 12, fetch: async () => answer(days.shift()!, '5'), sleep: async () => {} })
    await meter.fetch('https://x/a')
    await meter.fetch('https://x/b')
    expect(meter.allowance.day).toBe(20)
    await meter.fetch('https://x/c')
    await expect(meter.fetch('https://x/d')).rejects.toThrow(/12 requests left today, and 12 are kept back/)
    expect(meter.allowance.used).toBe(3)
  })

  it('waits out a used-up minute, and keeps to a run\'s cap', async () => {
    const waits: number[] = []
    const meter = meteredFetch({ max: 2, fetch: async () => answer('90', '0'), sleep: async (ms) => {
      waits.push(ms)
    } })
    await meter.fetch('https://x/a')
    await meter.fetch('https://x/b')
    expect(waits).toEqual([61_000])
    await expect(meter.fetch('https://x/c')).rejects.toThrow(/may make 2 requests/)
  })
})

describe('matching what API-Football sends', () => {
  const candidate = (id: string, birthDate: string | null, kind = 'person') => ({ id, kind, name: id, birthDate, meta: {} })
  const record = (kind: string, birthDate?: string) => ({ source: 'apiFootball', externalId: 'x', kind, name: 'Jonathan Evans', birthDate })

  it('takes the one namesake born the same day, and leaves a day out to a person', () => {
    expect(apiFootballMatch(record('person', '1988-01-03'), [candidate('jonny-evans', '1988-01-03'), candidate('other', '1970-01-01')])).toBe('jonny-evans')
    expect(apiFootballMatch(record('person', '1970-02-02'), [candidate('ten-hag', '1970-02-03')])).toBeNull()
    expect(apiFootballMatch(record('person'), [candidate('carrick', '1981-07-28')])).toBeNull()
  })

  it('takes a country or club found by one name or alias', () => {
    expect(apiFootballMatch(record('country'), [candidate('turkey', null, 'country')])).toBe('turkey')
    expect(apiFootballMatch(record('club'), [candidate('a', null, 'club'), candidate('b', null, 'club')])).toBeNull()
  })
})
