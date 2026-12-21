import { describe, expect, it, vi } from 'vitest'
import { politeHttp, RateLimitedError } from '../src/clients/http'
import { pageviewsAdapter } from '../src/clients/pageviews'
import { qids, wikidataClient, yearOf } from '../src/clients/wikidata'

const reply = (status: number, body: unknown = {}, headers: Record<string, string> = {}) => new Response(JSON.stringify(body), { status, headers })
const URL_ = 'https://example.org/x'

describe('polite requests', () => {
  it('waits as long as it is told, then tries again', async () => {
    const sleep = vi.fn(async () => {})
    const fetch = vi.fn().mockResolvedValueOnce(reply(429, {}, { 'retry-after': '30' })).mockResolvedValueOnce(reply(200, { ok: 1 }))
    expect(await politeHttp({ userAgent: 't', fetch, sleep }).json(URL_)).toEqual({ ok: 1 })
    expect(sleep).toHaveBeenCalledWith(30_000)
  })

  it('stops, saying when to come back, rather than wait for hours', async () => {
    const fetch = vi.fn(async () => reply(429, {}, { 'retry-after': '7200' }))
    await expect(politeHttp({ userAgent: 't', fetch }).json(URL_)).rejects.toThrow(RateLimitedError)
  })

  it('does not repeat a request that is simply wrong', async () => {
    const fetch = vi.fn(async () => reply(400))
    await expect(politeHttp({ userAgent: 't', fetch }).json(URL_)).rejects.toThrow('HTTP 400')
    expect(fetch).toHaveBeenCalledTimes(1)
  })
})

describe('wikidata', () => {
  it('reads items as bare ids and refuses anything else in a query', async () => {
    const client = wikidataClient({ json: async () => ({ results: { bindings: [{ person: { value: 'http://www.wikidata.org/entity/Q42' } }] } }) as never })
    expect(await client.query('x')).toEqual([{ person: 'Q42' }])
    expect(() => qids(['Q1 } DROP'])).toThrow()
    expect(yearOf('1992-08-01T00:00:00Z')).toBe(1992)
  })
})

describe('page views', () => {
  const entity = (id: string, meta: Record<string, unknown>) => ({ id, kind: 'person', name: id, externalIds: {}, meta })

  it('looks the most prominent up first, as many as allowed, and says nothing of the untitled', async () => {
    const adapter = pageviewsAdapter({ http: { json: async () => ({ items: [{ views: 10 }, { views: 30 }] }) as never }, until: '20261130', maxLookups: 1 })
    const out = []
    for await (const batch of adapter.loadFame!([entity('low', { article: 'L', sitelinks: 2 }), entity('none', {}), entity('high', { article: 'H', sitelinks: 90 })]))
      out.push(...batch)
    expect(out).toEqual([{ entityId: 'high', raw: 20 }])
  })
})
