import type { TokenStorage } from '@ld/api-client'
import type { CrewResponse, LapResponse, TodayResponse } from '@ld/one-lap-core'
import type { Payload } from 'payload'
import { ApiError, createApiClient } from '@ld/api-client'
import { raceDay } from '@ld/one-lap-core'
import { beforeAll, describe, expect, it } from 'vitest'
import { boot, inProcessFetch } from './harness'
import { lapBy, loadTracks } from './race-helpers'

// The real client against the real backend: if a route, body or header drifts apart, this fails.

let payload: Payload
/** The clock here is the real one, so this is whichever track is on the day the tests run, or the season's last. */
const today = raceDay(Date.now())

function memoryStorage(): TokenStorage & { data: Map<string, string> } {
  const data = new Map<string, string>()
  return {
    data,
    get: async key => data.get(key) ?? null,
    set: async (key, value) => { data.set(key, value) },
    remove: async (key) => { data.delete(key) },
  }
}

const web = () => createApiClient({ baseUrl: '', mode: 'cookie', fetch: inProcessFetch() })
const native = (storage = memoryStorage()) => ({ storage, client: createApiClient({ baseUrl: 'http://localhost:3001', mode: 'token', tokenStorage: storage, fetch: inProcessFetch() }) })

beforeAll(async () => {
  payload = await boot()
  await loadTracks(payload, [today])
})

describe.each([
  ['web (cookie)', () => ({ client: web(), storage: undefined })],
  ['native (bearer token)', () => native()],
] as const)('%s', (_name, make) => {
  it('signs in as a guest and reads who it is from get-session', async () => {
    const { client } = make()
    expect(await client.auth.getSession()).toBeNull()

    const guest = await client.auth.signInAnonymously()
    expect(guest).toMatchObject({ isAnonymous: true, role: 'member' })
    expect(typeof guest.id).toBe('string')
    expect(await client.auth.getSession()).toMatchObject({ id: guest.id })
  })

  it('fetches the day, and sends a lap', async () => {
    const { client } = make()
    const me = await client.auth.signInAnonymously()
    const day = await client.action<TodayResponse>('/race/today')
    expect(day).toMatchObject({ day: today, track: { id: today }, me: { id: me.id, name: null }, laps: [] })

    const { steps, changes } = lapBy('ordinary', today)
    const answer = await client.action<LapResponse>('/race/lap', { track: today, pace: 'normal', changes })
    expect(answer).toMatchObject({ steps, isKept: true, laps: [{ userId: me.id, steps, changes }] })
  })

  it('starts one group for one Idempotency-Key', async () => {
    const { client } = make()
    await client.auth.signInAnonymously()
    const body = { name: 'Contract', myName: 'Con' }
    const first = await client.action<CrewResponse>('/crew/create', body, 'contract-key')
    const second = await client.action<CrewResponse>('/crew/create', body, 'contract-key')
    expect(second.crewId).toBe(first.crewId)
    expect((await client.action<TodayResponse>('/race/today')).crews).toHaveLength(1)
  })

  it('says why not, with a numeric status and a code', async () => {
    const { client } = make()
    await client.auth.signInAnonymously()
    const error = await client.action('/crew/week', { crewId: '1' }).catch(e => e)
    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ status: 404, body: { errors: [{ data: { code: 'crew-missing' } }] } })
  })

  it('exports then deletes the account, after which the session is gone', async () => {
    const { client } = make()
    await client.auth.signInAnonymously()
    await client.action('/race/me', { name: 'Leaving' })

    const exported = await client.auth.exportAccount() as { data: { racers: Array<{ name: string }> } }
    expect(exported.data.racers.map(racer => racer.name)).toEqual(['Leaving'])

    await client.auth.deleteAccount()
    expect(await client.auth.getSession()).toBeNull()
  })

  it('signs out', async () => {
    const { client } = make()
    await client.auth.signInAnonymously()
    await client.auth.signOut()
    expect(await client.auth.getSession()).toBeNull()
  })
})

describe('native token handling', () => {
  it('stores the token on sign-in and clears it on sign-out', async () => {
    const { client, storage } = native()
    await client.auth.signInAnonymously()
    expect(storage.data.get('session-token')).toBeTruthy()

    await client.auth.signOut()
    expect(storage.data.has('session-token')).toBe(false)
  })

  it('restores the session in a new client from the stored token (an app relaunch)', async () => {
    const first = native()
    const me = await first.client.auth.signInAnonymously()

    const relaunched = native(first.storage)
    expect(await relaunched.client.auth.getSession()).toMatchObject({ id: me.id })
  })
})

describe('database', () => {
  it('uses numeric ids for Payload documents while Better Auth reports strings', async () => {
    const { client } = native()
    const me = await client.auth.signInAnonymously()
    const row = await payload.findByID({ collection: 'users', id: Number(me.id), overrideAccess: true })
    expect(typeof row.id).toBe('number')
    expect(typeof me.id).toBe('string')
  })
})
