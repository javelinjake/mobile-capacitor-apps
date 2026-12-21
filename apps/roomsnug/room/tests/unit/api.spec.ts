import type { Effect } from '@ld/roomsnug-core'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { effectSummary, entitlementsFor, isBanned, sendEffect } from '../../src/api'
import { API_PATHS } from '../../src/api-contract'

const env = { API_URL: 'https://api.example/', API_SECRET: 'shared-secret' }

/** A stand-in for the api that records what it was asked. */
function fakeApi(answer: unknown, status = 200) {
  const calls: { url: string, body: unknown, authorization: string | null }[] = []
  const fetcher = async (url: string, init: RequestInit) => {
    calls.push({ url, body: JSON.parse(String(init.body)), authorization: new Headers(init.headers).get('Authorization') })
    return new Response(answer === undefined ? null : JSON.stringify(answer), { status })
  }
  return { calls, fetcher }
}

async function never(): Promise<Response> {
  throw new Error('The api must not be called when it is not configured.')
}

const REPORT: Effect = { t: 'report', kind: 'name', reporterHash: 'aaa111', targetHash: 'bbb222', snapshot: { name: 'Rude Name' } }

afterEach(() => vi.restoreAllMocks())

describe('with no api configured', () => {
  it('bans nobody, unlocks nothing and calls nothing', async () => {
    expect(await isBanned({}, 'hash', never)).toBe(false)
    expect(await entitlementsFor({}, 'session', never)).toEqual([])
    expect(await isBanned({ API_URL: 'https://api.example' }, 'hash', never)).toBe(false)
  })

  it('logs an effect as one line with no names, hashes or drawings', async () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {})
    await sendEffect({}, REPORT, 'BKTRM', never)
    await sendEffect({}, { t: 'event', name: 'game_started', props: { game: 'quiz', players: 4 } }, 'BKTRM', never)
    expect(log.mock.calls.map(call => call[0])).toEqual(['report name room=BKTRM', 'event game_started room=BKTRM game=quiz players=4'])
    expect(effectSummary(REPORT, 'BKTRM')).not.toMatch(/Rude|aaa111|bbb222/)
  })
})

describe('with an api', () => {
  it('asks whether a device is banned, with the shared secret and only the hash', async () => {
    const api = fakeApi({ banned: true })
    expect(await isBanned(env, 'hash-of-device', api.fetcher)).toBe(true)
    expect(api.calls).toEqual([{ url: `https://api.example${API_PATHS.banCheck}`, body: { deviceHash: 'hash-of-device' }, authorization: 'Bearer shared-secret' }])
  })

  it('lets a player in when the ban check fails, and says so in the log without the hash', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    expect(await isBanned(env, 'hash-of-device', fakeApi({}, 500).fetcher)).toBe(false)
    expect(await isBanned(env, 'hash-of-device', fakeApi({ banned: 'yes' }).fetcher)).toBe(false)
    expect(warn).toHaveBeenCalledTimes(1)
    expect(String(warn.mock.calls[0][0])).not.toContain('hash-of-device')
  })

  it('reads the packs a buyer owns, and unlocks nothing when the api fails or answers nonsense', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const api = fakeApi({ packIds: ['football', 7, 'christmas'] })
    expect(await entitlementsFor(env, 'session-token', api.fetcher)).toEqual(['football', 'christmas'])
    expect(api.calls[0]).toMatchObject({ url: `https://api.example${API_PATHS.entitlements}`, body: { buyerSession: 'session-token' } })
    expect(await entitlementsFor(env, 'session-token', fakeApi({ packIds: 'football' }).fetcher)).toEqual([])
    expect(await entitlementsFor(env, 'session-token', fakeApi({}, 401).fetcher)).toEqual([])
    expect(String(warn.mock.calls[0][0])).not.toContain('session-token')
  })

  it('sends a report whole, and never sends a kick', async () => {
    const api = fakeApi(undefined, 204)
    await sendEffect(env, REPORT, 'BKTRM', api.fetcher)
    await sendEffect(env, { t: 'kicked', playerId: 'p1' }, 'BKTRM', api.fetcher)
    expect(api.calls).toEqual([{ url: `https://api.example${API_PATHS.effects}`, body: { roomCode: 'BKTRM', effect: REPORT }, authorization: 'Bearer shared-secret' }])
  })

  it('does not throw when an effect cannot be sent', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    await expect(sendEffect(env, REPORT, 'BKTRM', fakeApi({}, 503).fetcher)).resolves.toBeUndefined()
    expect(warn).toHaveBeenCalledTimes(1)
  })
})
