import type { FcmSender, PushMessage } from '@ld/backend'
import type { Payload } from 'payload'
import type { Session } from './harness'
import { notifyUser, notifyUsers } from '@ld/backend'
import { beforeAll, describe, expect, it } from 'vitest'
import { boot, call, guest } from './harness'

let payload: Payload
let alice: Session
let bob: Session

const utc = (iso: string) => Date.parse(`${iso}Z`)
// 12:00 in London (BST), 07:00 in New York.
const NOON_LONDON = utc('2026-07-01T11:00:00')

/** A Firebase stand-in that records what it was asked to send. */
function fakeSender() {
  const sent: Array<{ token: string, message: PushMessage }> = []
  const sender: FcmSender = {
    send: async (token, message) => {
      sent.push({ token, message })
      return 'sent'
    },
  }
  return { sender, sent }
}

const logFor = async (owner: number) => (await payload.find({ collection: 'notification-log', where: { owner: { equals: owner } }, overrideAccess: true, depth: 0, sort: 'sentAt' })).docs

beforeAll(async () => {
  payload = await boot()
  alice = await guest()
  bob = await guest('bearer')
  await alice.post('/api/actions/push/register', { token: 'alice-phone', platform: 'ios' })
  await bob.post('/api/actions/push/register', { token: 'bob-phone', platform: 'android' })
})

describe('notification settings', () => {
  it('need a session', async () => {
    expect((await call('POST', '/api/actions/notifications/prefs', { body: {} })).status).toBe(401)
    expect((await call('POST', '/api/actions/notifications/update', { body: {} })).status).toBe(401)
  })

  it('start from the app\'s defaults', async () => {
    const response = await alice.post('/api/actions/notifications/prefs', {})
    expect(response.status).toBe(200)
    expect(response.json).toEqual({ types: ['reminder', 'activity'], disabledTypes: [], quietHours: { start: '22:00', end: '08:00' }, timeZone: 'Europe/London', maxPerDay: 3 })
  })

  it('change only what is sent, and keep the rest', async () => {
    const first = await alice.post('/api/actions/notifications/update', { disabledTypes: ['reminder'] })
    expect(first.status).toBe(200)
    expect(first.json).toMatchObject({ disabledTypes: ['reminder'], quietHours: { start: '22:00', end: '08:00' }, timeZone: 'Europe/London' })

    const second = await alice.post('/api/actions/notifications/update', { quietHours: { start: '21:30', end: '07:00' }, timeZone: 'America/New_York' })
    expect(second.json).toMatchObject({ disabledTypes: ['reminder'], quietHours: { start: '21:30', end: '07:00' }, timeZone: 'America/New_York' })

    const none = await alice.post('/api/actions/notifications/update', { quietHours: null })
    expect(none.json.quietHours).toBeNull()
    expect((await alice.post('/api/actions/notifications/prefs', {})).json).toMatchObject({ disabledTypes: ['reminder'], quietHours: null, timeZone: 'America/New_York' })
    // Still one row, however often it is saved.
    expect((await payload.count({ collection: 'notification-prefs', where: { owner: { equals: alice.user!.id } }, overrideAccess: true })).totalDocs).toBe(1)
  })

  it('refuse types the app does not send, malformed times and unknown zones', async () => {
    for (const body of [
      { disabledTypes: ['marketing'] },
      { disabledTypes: 'reminder' },
      { quietHours: { start: '25:00', end: '07:00' } },
      { quietHours: { start: '9:00', end: '07:00' } },
      { quietHours: 'night' },
      { timeZone: 'Mars/Olympus' },
      { timeZone: 42 },
    ]) {
      const response = await bob.post('/api/actions/notifications/update', body)
      expect(response.status, JSON.stringify(body)).toBe(400)
    }
    expect((await bob.post('/api/actions/notifications/prefs', {})).json.disabledTypes).toEqual([])
  })

  it('cannot be read or written by anyone else, nor written directly', async () => {
    await bob.post('/api/actions/notifications/update', { timeZone: 'Europe/Paris' })
    const alicesRow = (await payload.find({ collection: 'notification-prefs', where: { owner: { equals: alice.user!.id } }, overrideAccess: true })).docs[0]

    const listed = await bob.get('/api/notification-prefs?depth=0')
    expect(listed.json.docs.map((doc: { owner: number }) => doc.owner)).toEqual([bob.user!.id])
    expect((await bob.get(`/api/notification-prefs?where[owner][equals]=${alice.user!.id}`)).json.docs).toEqual([])
    expect((await bob.get(`/api/notification-prefs/${alicesRow.id}`)).status).not.toBe(200)
    expect((await bob.patch(`/api/notification-prefs/${alicesRow.id}`, { timeZone: 'UTC' })).status).not.toBe(200)
    expect((await alice.patch(`/api/notification-prefs/${alicesRow.id}`, { timeZone: 'UTC' })).status).toBe(403)
    expect((await alice.post('/api/notification-prefs', { timeZone: 'UTC' })).status).toBe(403)
    expect((await alice.post('/api/notification-log', { type: 'reminder', key: 'forged', sentAt: new Date().toISOString(), dayKey: '2026-01-01', outcome: 'sent' })).status).toBe(403)
  })
})

describe('notifyUser', () => {
  it('sends through the push sender, with the path to open, and logs it', async () => {
    const { sender, sent } = fakeSender()
    const result = await notifyUser(payload, { userId: bob.user!.id, type: 'activity', key: 'welcome', title: 'Hello', body: 'Bob', path: '/leagues/1', now: NOON_LONDON, sender })

    expect(result).toMatchObject({ outcome: 'sent', dayKey: '2026-07-01', push: { sent: 1 } })
    expect(sent).toEqual([{ token: 'bob-phone', message: { title: 'Hello', body: 'Bob', data: { path: '/leagues/1' } } }])
    expect(await logFor(bob.user!.id)).toMatchObject([{ type: 'activity', key: 'welcome', dayKey: '2026-07-01', outcome: 'sent' }])
  })

  it('sends a key only once', async () => {
    const { sender, sent } = fakeSender()
    expect((await notifyUser(payload, { userId: bob.user!.id, type: 'activity', key: 'welcome', title: 'Again', body: '', now: NOON_LONDON + 60_000, sender })).outcome).toBe('duplicate')
    expect(sent).toEqual([])
  })

  it('accepts Better Auth\'s string id', async () => {
    const { sender } = fakeSender()
    expect((await notifyUser(payload, { userId: String(bob.user!.id), type: 'activity', key: 'string-id', title: 'x', body: 'x', now: NOON_LONDON, sender })).outcome).toBe('sent')
  })

  it('stops at the daily cap in the person\'s own day, and starts again the next day', async () => {
    const { sender, sent } = fakeSender()
    // Bob (Europe/Paris) has had two today: one more is allowed.
    expect((await notifyUser(payload, { userId: bob.user!.id, type: 'activity', key: 'third', title: '3', body: '', now: NOON_LONDON, sender })).outcome).toBe('sent')
    expect((await notifyUser(payload, { userId: bob.user!.id, type: 'activity', key: 'fourth', title: '4', body: '', now: NOON_LONDON, sender })).outcome).toBe('cap')
    // 23:30 UTC is 01:30 tomorrow in Paris, which is quiet; 07:00 UTC is 09:00 there.
    expect((await notifyUser(payload, { userId: bob.user!.id, type: 'activity', key: 'fourth', title: '4', body: '', now: utc('2026-07-01T23:30:00'), sender })).outcome).toBe('quiet')
    expect((await notifyUser(payload, { userId: bob.user!.id, type: 'activity', key: 'fourth', title: '4', body: '', now: utc('2026-07-02T07:00:00'), sender }))).toMatchObject({ outcome: 'sent', dayKey: '2026-07-02' })
    expect(sent.map(item => item.message.title)).toEqual(['3', '4'])
  })

  it('respects a type the person switched off', async () => {
    const { sender, sent } = fakeSender()
    expect((await notifyUser(payload, { userId: alice.user!.id, type: 'reminder', key: 'r1', title: 'r', body: '', now: NOON_LONDON, sender })).outcome).toBe('disabled')
    expect(sent).toEqual([])
    expect(await logFor(alice.user!.id)).toEqual([])
  })

  it('judges quiet hours in the person\'s time zone, not the UK', async () => {
    const { sender } = fakeSender()
    await alice.post('/api/actions/notifications/update', { quietHours: { start: '22:00', end: '08:00' }, timeZone: 'America/New_York' })
    // Noon in London is 07:00 in New York: quiet there.
    expect((await notifyUser(payload, { userId: alice.user!.id, type: 'activity', key: 'a1', title: 'a', body: '', now: NOON_LONDON, sender })).outcome).toBe('quiet')
    // 13:00 UTC is 09:00 in New York.
    expect((await notifyUser(payload, { userId: alice.user!.id, type: 'activity', key: 'a1', title: 'a', body: '', now: utc('2026-07-01T13:00:00'), sender })).outcome).toBe('sent')
    // 03:00 UTC on 2 July is 23:00 on 1 July in New York: quiet, and it would count towards 1 July.
    expect((await notifyUser(payload, { userId: alice.user!.id, type: 'activity', key: 'a2', title: 'a', body: '', now: utc('2026-07-02T03:00:00'), sender }))).toMatchObject({ outcome: 'quiet', dayKey: '2026-07-01' })
  })

  it('reports when push is not set up, and refuses a type the app never declared', async () => {
    expect((await notifyUser(payload, { userId: alice.user!.id, type: 'activity', key: 'no-push', title: 'a', body: '', now: utc('2026-07-01T14:00:00'), sender: null })).outcome).toBe('not-configured')
    await expect(notifyUser(payload, { userId: alice.user!.id, type: 'marketing', key: 'm', title: 'a', body: '', now: NOON_LONDON, sender: fakeSender().sender })).rejects.toThrow(/Unknown notification type/)
  })

  it('never throws when Firebase fails', async () => {
    const sender: FcmSender = {
      send: async () => {
        throw new Error('Google is down')
      },
    }
    const result = await notifyUser(payload, { userId: alice.user!.id, type: 'activity', key: 'down', title: 'a', body: '', now: utc('2026-07-01T14:00:00'), sender })
    expect(result.outcome).toBe('sent')
    expect(result.push).toMatchObject({ sent: 0, failed: 1 })
    expect((await logFor(alice.user!.id)).find(row => row.key === 'down')?.outcome).toBe('failed')
  })
})

describe('notifyUsers', () => {
  it('tells each person once, and never the caller unless asked', async () => {
    const { sender, sent } = fakeSender()
    const ctx = { payload, user: { id: alice.user!.id } }
    const ids = [alice.user!.id, bob.user!.id, String(bob.user!.id)]
    const now = utc('2026-07-03T10:00:00')

    const results = await notifyUsers(ctx as never, ids, id => ({ type: 'activity', key: `joined:${id}`, title: 'Someone joined', body: '' }), { now, sender })
    expect([...results.keys()]).toEqual([String(bob.user!.id)])
    expect(sent.map(item => item.token)).toEqual(['bob-phone'])

    const everyone = await notifyUsers(ctx as never, ids, id => (id === bob.user!.id ? null : { type: 'activity', key: 'self', title: 'You', body: '' }), { now: utc('2026-07-03T15:00:00'), sender, skip: null })
    expect([...everyone.keys()]).toEqual([String(alice.user!.id)])
  })
})

describe('the notification log', () => {
  it('is readable by its recipient only', async () => {
    const mine = await alice.get('/api/notification-log?depth=0')
    expect(mine.status).toBe(200)
    expect(mine.json.docs.length).toBeGreaterThan(0)
    expect(mine.json.docs.every((doc: { owner: number }) => doc.owner === alice.user!.id)).toBe(true)
    expect((await alice.get(`/api/notification-log?where[owner][equals]=${bob.user!.id}`)).json.docs).toEqual([])
  })

  it('goes with the account: exported, and deleted with it', async () => {
    const exported = await alice.get('/api/account/export')
    const data = JSON.parse(typeof exported.json === 'string' ? exported.json : JSON.stringify(exported.json)).data
    expect(data['notification-prefs']).toHaveLength(1)
    expect(data['notification-log'].length).toBeGreaterThan(0)

    const id = alice.user!.id
    expect((await alice.delete('/api/account')).status).toBe(200)
    expect((await payload.count({ collection: 'notification-prefs', where: { owner: { equals: id } }, overrideAccess: true })).totalDocs).toBe(0)
    expect((await payload.count({ collection: 'notification-log', where: { owner: { equals: id } }, overrideAccess: true })).totalDocs).toBe(0)
  })
})
