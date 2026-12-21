import type { TokenStorage } from '@ld/api-client'
import type { GameResponse } from '@ld/pixel-pitch-core'
import type { Payload } from 'payload'
import { Buffer } from 'node:buffer'
import { generateKeyPairSync, randomUUID, sign } from 'node:crypto'
import process from 'node:process'
import { createApiClient } from '@ld/api-client'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { act, found } from './game-helpers'
import { boot, guest, inProcessFetch, Session } from './harness'

// One-tap cloud save: a guest signs in with the Google (Android) or Apple (iOS) account on the phone. The phone hands
// the api an identity token, which Better Auth checks against the provider's published keys. Here the keys are a
// pair made for this run, served where Google and Apple publish theirs, so the real check runs, signature included.

const T0 = Date.UTC(2026, 10, 23, 12)
const GOOGLE_AUDIENCE = process.env.GOOGLE_CLIENT_ID!
const APPLE_AUDIENCE = process.env.APPLE_APP_BUNDLE_ID!
const KID = 'test-key'

const keys = generateKeyPairSync('rsa', { modulusLength: 2048 })
const jwks = { keys: [{ ...keys.publicKey.export({ format: 'jwk' }), kid: KID, alg: 'RS256', use: 'sig' }] }
const realFetch = globalThis.fetch

let payload: Payload

const b64 = (value: unknown) => Buffer.from(JSON.stringify(value)).toString('base64url')

/** An identity token as Google or Apple would sign it. `claims` overrides anything, `key` signs with another key. */
function idToken(provider: 'google' | 'apple', claims: Record<string, unknown>, key = keys.privateKey) {
  const now = Math.floor(Date.now() / 1000)
  const body = {
    iss: provider === 'google' ? 'https://accounts.google.com' : 'https://appleid.apple.com',
    aud: provider === 'google' ? GOOGLE_AUDIENCE : APPLE_AUDIENCE,
    iat: now,
    exp: now + 600,
    email_verified: true,
    ...claims,
  }
  const unsigned = `${b64({ alg: 'RS256', kid: KID, typ: 'JWT' })}.${b64(body)}`
  return `${unsigned}.${sign('sha256', Buffer.from(unsigned), key).toString('base64url')}`
}

function signInWith(session: Session, provider: 'google' | 'apple', token: string, user?: unknown) {
  return session.post('/api/auth/sign-in/social', { provider, idToken: { token, ...(user ? { user } : {}) } })
}

const clubsOf = async (owner: number) => (await payload.find({ collection: 'clubs', where: { owner: { equals: owner } }, overrideAccess: true })).docs
const cardsOf = async (owner: number) => (await payload.count({ collection: 'cards', where: { owner: { equals: owner } }, overrideAccess: true })).totalDocs
const userOf = (id: number) => payload.findByID({ collection: 'users', id, overrideAccess: true, disableErrors: true })
const unique = (name: string) => `${name}.${randomUUID().slice(0, 8)}`

beforeAll(async () => {
  vi.stubGlobal('fetch', async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input instanceof Request ? input.url : input)
    if (url === 'https://www.googleapis.com/oauth2/v3/certs' || url === 'https://appleid.apple.com/auth/keys')
      return Response.json(jwks)
    return realFetch(input, init)
  })
  payload = await boot()
})

afterAll(() => {
  vi.unstubAllGlobals()
})

describe('a guest saving their club with Google', () => {
  it('to a new account keeps the club, becomes a member, and can open the welcome gift once', async () => {
    const phone = await guest('bearer')
    const guestId = phone.user!.id
    const made = await found(phone, T0, 'Tap Town')
    const cards = await cardsOf(guestId)

    const email = `${unique('ada')}@gmail.com`
    const signedIn = await signInWith(phone, 'google', idToken('google', { sub: unique('google'), email, name: 'Ada Lovelace' }))
    expect(signedIn.status, JSON.stringify(signedIn.json)).toBe(200)
    const accountId = Number(signedIn.json.user.id)
    expect(accountId).not.toBe(guestId)

    const me = await phone.get('/api/auth/get-session')
    expect(me.json.user).toMatchObject({ email, name: 'Ada Lovelace', isAnonymous: false, emailVerified: true })

    // The club moved, with everything in it, and the guest is gone.
    const clubs = await clubsOf(accountId)
    expect(clubs.map(club => club.id)).toEqual([made.club.id])
    expect(await cardsOf(accountId)).toBe(cards)
    expect(await clubsOf(guestId)).toHaveLength(0)
    expect(await userOf(guestId)).toBeNull()

    // The gift for saving is paid once, to the account.
    const claimed = await act(phone, 'account-bonus/claim', {}, { at: T0 + 60_000 })
    expect(claimed.status, JSON.stringify(claimed.json)).toBe(200)
    expect((claimed.json as GameResponse).club.state).toMatchObject({ accountBonusClaimed: true, idle: { gems: made.club.state.idle.gems + 100 } })
    expect((await act(phone, 'account-bonus/claim', {}, { at: T0 + 120_000 })).status).toBe(400)
  })

  it('on a second phone brings back the account\'s club, not a second one', async () => {
    const sub = unique('google')
    const email = `${unique('grace')}@gmail.com`
    const first = await guest('bearer')
    const made = await found(first, T0, 'Grace Rovers')
    const account = Number((await signInWith(first, 'google', idToken('google', { sub, email }))).json.user.id)

    const second = await guest('bearer')
    const secondGuest = second.user!.id
    await found(second, T0, 'Spare Wanderers')
    const again = await signInWith(second, 'google', idToken('google', { sub, email }))
    expect(again.status, JSON.stringify(again.json)).toBe(200)
    expect(Number(again.json.user.id)).toBe(account)

    expect((await clubsOf(account)).map(club => club.name)).toEqual(['Grace Rovers'])
    expect(await clubsOf(secondGuest)).toHaveLength(0)
    const synced = (await act(second, 'sync', {}, { at: T0 })).json as GameResponse
    expect(synced.club.id).toBe(made.club.id)
  })

  it('joins an email account with the same confirmed address instead of making another', async () => {
    const email = `${unique('hedy')}@gmail.com`
    const web = new Session()
    expect((await web.post('/api/auth/sign-up/email', { email, password: 'a-long-test-password', name: 'Hedy' })).status).toBe(200)
    const existing = (await payload.find({ collection: 'users', where: { email: { equals: email } }, overrideAccess: true })).docs[0]

    // Not confirmed yet: Google cannot take it over (someone else may have typed that address).
    const phone = await guest('bearer')
    await found(phone, T0, 'Hedy Athletic')
    const refused = await signInWith(phone, 'google', idToken('google', { sub: unique('google'), email }))
    expect(refused.status).toBe(401)
    expect(refused.json.code).toBe('OAUTH_LINK_ERROR')
    expect(await clubsOf(phone.user!.id)).toHaveLength(1)

    // Confirmed: the Google sign-in is the same person, and the guest's club goes to that account.
    await payload.update({ collection: 'users', id: existing.id, data: { emailVerified: true }, overrideAccess: true })
    const joined = await signInWith(phone, 'google', idToken('google', { sub: unique('google'), email }))
    expect(joined.status, JSON.stringify(joined.json)).toBe(200)
    expect(Number(joined.json.user.id)).toBe(existing.id)
    expect((await clubsOf(existing.id)).map(club => club.name)).toEqual(['Hedy Athletic'])
  })
})

describe('a guest saving their club with Apple', () => {
  it('keeps the club and the name Apple shares only on the first sign-in', async () => {
    const phone = await guest('bearer')
    const made = await found(phone, T0, 'Orchard United')
    // Hide My Email: Apple's relay address, which Apple confirms.
    const email = `${unique('relay')}@privaterelay.appleid.com`
    const signedIn = await signInWith(phone, 'apple', idToken('apple', { sub: unique('apple'), email, email_verified: 'true' }), { name: { firstName: 'Ada', lastName: 'Lovelace' } })
    expect(signedIn.status, JSON.stringify(signedIn.json)).toBe(200)
    const accountId = Number(signedIn.json.user.id)
    expect(signedIn.json.user).toMatchObject({ name: 'Ada Lovelace', email, isAnonymous: false })
    expect((await clubsOf(accountId)).map(club => club.id)).toEqual([made.club.id])
  })
})

describe('a token the api must not trust', () => {
  it.each([
    ['issued to another app', 'google', { aud: 'someone-else.apps.googleusercontent.com' }, undefined],
    ['for another iOS app', 'apple', { aud: 'com.example.other' }, undefined],
    ['expired', 'google', { iat: Math.floor(Date.now() / 1000) - 7200, exp: Math.floor(Date.now() / 1000) - 3600 }, undefined],
    ['from another issuer', 'google', { iss: 'https://evil.example.com' }, undefined],
    ['signed with another key', 'google', {}, generateKeyPairSync('rsa', { modulusLength: 2048 }).privateKey],
  ] as const)('is refused when %s, and the guest keeps their club', async (_name, provider, claims, key) => {
    const phone = await guest('bearer')
    const guestId = phone.user!.id
    await found(phone, T0, 'Careful City')
    const response = await signInWith(phone, provider, idToken(provider, { sub: unique(provider), email: `${unique('x')}@example.com`, ...claims }, key))
    expect(response.status).toBe(401)
    expect(await clubsOf(guestId)).toHaveLength(1)
    expect((await phone.get('/api/auth/get-session')).json.user).toMatchObject({ isAnonymous: true })
  })
})

describe('the app\'s own client', () => {
  it('keeps the new session token on the phone after a Google sign-in', async () => {
    const data = new Map<string, string>()
    const storage: TokenStorage = { get: async key => data.get(key) ?? null, set: async (key, value) => void data.set(key, value), remove: async key => void data.delete(key) }
    const client = createApiClient({ baseUrl: 'http://localhost:3001', mode: 'token', tokenStorage: storage, fetch: inProcessFetch() })
    const guestUser = await client.auth.signInAnonymously()
    const guestToken = data.get('session-token')

    const user = await client.auth.signInWithIdToken({ provider: 'google', token: idToken('google', { sub: unique('google'), email: `${unique('ada')}@gmail.com` }) })
    expect(user).toMatchObject({ isAnonymous: false })
    expect(user.id).not.toBe(guestUser.id)
    expect(data.get('session-token')).toBeTruthy()
    expect(data.get('session-token')).not.toBe(guestToken)
    expect(await client.auth.getSession()).toMatchObject({ id: user.id, isAnonymous: false })
  })
})
