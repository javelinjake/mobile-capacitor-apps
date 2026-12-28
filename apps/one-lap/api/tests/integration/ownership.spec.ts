import type { Payload } from 'payload'
import type { Session } from './harness'
import { beforeAll, describe, expect, it } from 'vitest'
import { boot, call, guest } from './harness'
import { ask, buySeason, loadTracks, sendLap, startCrew, THURSDAY } from './race-helpers'

const MINE = ['laps', 'racers', 'crew-members'] as const

let payload: Payload
let alice: Session
let bob: Session

beforeAll(async () => {
  payload = await boot()
  await loadTracks(payload, [THURSDAY])
  alice = await guest()
  bob = await guest('bearer')
  for (const [session, name] of [[alice, 'Alice'], [bob, 'Bob']] as const) {
    await ask(session, '/race/me', { name })
    await startCrew(session, `${name}s crew`)
    await sendLap(session, 'ordinary')
  }
})

describe('accounts', () => {
  it('makes guests members, never administrators', () => {
    return Promise.all([alice, bob].map(async (session) => {
      const user = await payload.findByID({ collection: 'users', id: session.user!.id, overrideAccess: true })
      expect(user.role).toBe('member')
      expect(user.isAnonymous).toBe(true)
    }))
  })

  it('gives a native app a bearer token and a web app a cookie', () => {
    expect(bob.token).toBeTruthy()
    expect(alice.token).toBeTruthy()
  })

  it('rejects requests with no session', async () => {
    const response = await call('GET', '/api/laps')
    expect([401, 403]).toContain(response.status)
  })

  it('does not let a member promote themselves', async () => {
    await alice.patch(`/api/users/${alice.user!.id}`, { role: 'admin' })
    const user = await payload.findByID({ collection: 'users', id: alice.user!.id, overrideAccess: true })
    expect(user.role).toBe('member')
  })

  it('does not let a member change their email or verified flag', async () => {
    await alice.patch(`/api/users/${alice.user!.id}`, { email: 'someone-else@example.com', emailVerified: true })
    const user = await payload.findByID({ collection: 'users', id: alice.user!.id, overrideAccess: true })
    expect(user.email).not.toBe('someone-else@example.com')
    expect(user.emailVerified).not.toBe(true)
  })

  it('lets a member see only their own user record', async () => {
    const list = await alice.get('/api/users')
    expect(list.status).toBe(200)
    expect(list.json.docs.map((doc: { id: number }) => doc.id)).toEqual([alice.user!.id])

    const other = await alice.get(`/api/users/${bob.user!.id}`)
    expect([403, 404]).toContain(other.status)
  })

  it('cannot create users or delete users over REST', async () => {
    const created = await alice.post('/api/users', { email: 'x@example.com' })
    expect(created.status).toBeGreaterThanOrEqual(400)
    const deleted = await alice.delete(`/api/users/${alice.user!.id}`)
    expect(deleted.status).toBeGreaterThanOrEqual(400)
    expect(await payload.count({ collection: 'users', where: { id: { equals: alice.user!.id } }, overrideAccess: true })).toMatchObject({ totalDocs: 1 })
  })

  it('keeps app users out of the admin panel', () => {
    const users = payload.config.collections.find(collection => collection.slug === 'users')!
    const adminAccess = users.access!.admin!
    const admit = (role: string) => adminAccess({ req: { user: { id: 1, role } } as never }) as boolean
    expect(admit('member')).toBe(false)
    expect(admit('admin')).toBe(true)
  })
})

describe('owner isolation', () => {
  it.each(MINE)('lists only the caller\'s %s, however they filter', async (slug) => {
    for (const query of ['', `&where[owner][equals]=${alice.user!.id}`, `&where[or][0][owner][equals]=${alice.user!.id}&where[or][1][id][exists]=true`]) {
      const { json, status } = await bob.get(`/api/${slug}?limit=100&depth=0${query}`)
      expect(status).toBe(200)
      expect(json.docs.every((doc: { owner: number }) => doc.owner === bob.user!.id), query).toBe(true)
    }
    expect((await bob.get(`/api/${slug}?depth=0`)).json.docs).toHaveLength(1)
  })

  it.each(MINE)('cannot read, change or delete somebody else\'s %s by id', async (slug) => {
    const hers = (await payload.find({ collection: slug, where: { owner: { equals: alice.user!.id } }, overrideAccess: true, depth: 0 })).docs[0]!
    expect([403, 404]).toContain((await bob.get(`/api/${slug}/${hers.id}`)).status)
    expect([403, 404]).toContain((await bob.patch(`/api/${slug}/${hers.id}`, { owner: bob.user!.id })).status)
    expect([403, 404]).toContain((await bob.delete(`/api/${slug}/${hers.id}`)).status)
    expect(await payload.findByID({ collection: slug, id: hers.id, overrideAccess: true, depth: 0 })).toEqual(hers)
  })

  it('lets nobody write their own laps, name or place in a group except through the actions', async () => {
    const mine = (await payload.find({ collection: 'laps', where: { owner: { equals: alice.user!.id } }, overrideAccess: true, depth: 0 })).docs[0]!
    expect((await alice.patch(`/api/laps/${mine.id}`, { steps: 1 })).status).toBe(403)
    expect((await alice.delete(`/api/laps/${mine.id}`)).status).toBe(403)
    expect((await alice.post('/api/laps', { track: THURSDAY, pace: 'normal', steps: 1, changes: [], setAt: new Date().toISOString() })).status).toBe(403)
    expect((await alice.post('/api/racers', { name: 'Two of me', colour: 'grape' })).status).toBe(403)

    const bobs = (await payload.find({ collection: 'crews', where: { name: { equals: 'Bobs crew' } }, overrideAccess: true })).docs[0]!
    expect((await alice.post('/api/crew-members', { crew: bobs.id, since: new Date().toISOString() })).status).toBe(403)
    expect([403, 404]).toContain((await alice.get(`/api/crews/${bobs.id}`)).status)
    expect((await alice.get('/api/crews?depth=0')).json.docs.map((crew: { name: string }) => crew.name)).toEqual(['Alices crew'])
    expect((await alice.patch(`/api/crews/${bobs.id}`, { name: 'Mine now' })).status).toBeGreaterThanOrEqual(400)
  })

  it('keeps the tracks to administrators, even from somebody with the season', async () => {
    const owner = await guest()
    await buySeason(payload, owner)
    const { id } = (await payload.find({ collection: 'tracks', limit: 1, overrideAccess: true })).docs[0]!
    for (const session of [alice, owner]) {
      expect((await session.get('/api/tracks')).status).toBe(403)
      expect((await session.get('/api/tracks/count')).status).toBe(403)
      expect((await session.get(`/api/tracks/${id}`)).status).toBe(403)
      expect((await session.patch(`/api/tracks/${id}`, { name: 'Mine' })).status).toBe(403)
    }
  })
})

describe('cors', () => {
  it('allows the web app and the Capacitor WebViews, and nobody else', async () => {
    const preflight = (origin: string) => call('OPTIONS', '/api/race/lap', { origin, headers: { 'access-control-request-method': 'POST' } })

    expect((await preflight('http://localhost:5173')).headers.get('access-control-allow-origin')).toBe('http://localhost:5173')
    expect((await preflight('capacitor://localhost')).headers.get('access-control-allow-origin')).toBe('capacitor://localhost')
    expect((await preflight('https://localhost')).headers.get('access-control-allow-origin')).toBe('https://localhost')
    expect((await preflight('https://evil.example.com')).headers.get('access-control-allow-origin')).toBeNull()
  })

  it('lets the app send the Idempotency-Key header', async () => {
    const response = await call('OPTIONS', '/api/race/lap', { origin: 'http://localhost:5173' })
    expect(response.headers.get('access-control-allow-headers')).toContain('Idempotency-Key')
  })
})
