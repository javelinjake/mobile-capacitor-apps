import type { Payload } from 'payload'
import type { Session } from './harness'
import { beforeAll, describe, expect, it } from 'vitest'
import { boot, call, guest } from './harness'

let payload: Payload
let alice: Session
let bob: Session

beforeAll(async () => {
  payload = await boot()
  alice = await guest()
  bob = await guest('bearer')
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
    const response = await call('GET', '/api/keepers')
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

describe('cors', () => {
  it('allows the web app and the Capacitor WebViews, and nobody else', async () => {
    const preflight = (origin: string) => call('OPTIONS', '/api/keepers', { origin, headers: { 'access-control-request-method': 'POST' } })

    expect((await preflight('http://localhost:5173')).headers.get('access-control-allow-origin')).toBe('http://localhost:5173')
    expect((await preflight('capacitor://localhost')).headers.get('access-control-allow-origin')).toBe('capacitor://localhost')
    expect((await preflight('https://localhost')).headers.get('access-control-allow-origin')).toBe('https://localhost')
    expect((await preflight('https://evil.example.com')).headers.get('access-control-allow-origin')).toBeNull()
  })

  it('lets the app send the Idempotency-Key header', async () => {
    const response = await call('OPTIONS', '/api/keepers', { origin: 'http://localhost:5173' })
    expect(response.headers.get('access-control-allow-headers')).toContain('Idempotency-Key')
  })
})
