import type { PushMessage } from '@ld/backend'
import type { CrewStatus } from '@ld/pixel-pitch-core'
import type { Payload } from 'payload'
import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { setCrewPushSenderForTests } from '../../cms/crew/notify'
import { clearGameCache } from '../../cms/game/load'
import { DAY, found } from './game-helpers'
import { boot, Session } from './harness'

// Crew push: a player hears about what another player did to their crew, on every phone they registered, and the
// one who did it hears nothing. A push that cannot be sent never stops the action.

const T0 = Date.UTC(2026, 11, 2, 12)
let payload: Payload
const sent: Array<{ token: string, message: PushMessage }> = []
let failing = false

function crew(session: Session, path: string, body: unknown = {}) {
  return session.post(`/api/crew/${path}`, body, { headers: { 'idempotency-key': randomUUID(), 'x-debug-now': String(T0) } })
}

async function player(name: string): Promise<Session> {
  const email = `${name.toLowerCase()}.${randomUUID().slice(0, 6)}@example.com`
  const password = 'a long enough password'
  await new Session().post('/api/auth/sign-up/email', { email, password, name })
  const user = (await payload.find({ collection: 'users', where: { email: { equals: email } }, overrideAccess: true })).docs[0]
  await payload.update({ collection: 'users', id: user.id, data: { emailVerified: true }, overrideAccess: true })
  const session = new Session()
  const signIn = await session.post('/api/auth/sign-in/email', { email, password })
  session.user = { id: Number(signIn.json.user.id), email }
  await found(session, T0 - DAY, `${name} Town`)
  const club = (await payload.find({ collection: 'clubs', where: { owner: { equals: session.user.id } }, overrideAccess: true })).docs[0]
  const state = club.state as { league: Record<string, unknown> }
  await payload.update({ collection: 'clubs', id: club.id, data: { tier: 4, state: { ...state, league: { ...state.league, tier: 4 } } as never }, overrideAccess: true })
  // A phone for each player, as the app registers it once alerts are allowed.
  expect((await session.post('/api/actions/push/register', { token: `phone-${name}`, platform: 'ios' })).status).toBe(200)
  return session
}

const to = (name: string) => sent.filter(entry => entry.token === `phone-${name}`).map(entry => entry.message)

beforeAll(async () => {
  payload = await boot()
  clearGameCache()
  setCrewPushSenderForTests({
    send: async (token, message) => {
      if (failing)
        throw new Error('Firebase is down')
      sent.push({ token, message })
      return 'sent'
    },
  })
})

afterAll(() => setCrewPushSenderForTests(undefined))

describe('crew push', () => {
  let alice: Session
  let bob: Session
  let carol: Session
  let crewId: string

  beforeAll(async () => {
    [alice, bob, carol] = await Promise.all([player('Alice'), player('Bob'), player('Carol')])
    crewId = ((await crew(alice, 'create', { name: 'Push Crew', joinMode: 'request' })).json as CrewStatus).crew!.crew.id
  })

  it('tells the leader when someone asks to join, and opens the crew page', async () => {
    sent.length = 0
    await crew(bob, 'ask', { crewId })
    expect(to('Alice')).toEqual([{ title: 'Bob Town asks to join Push Crew', body: 'Say yes or no on the crew page.', data: { path: '/league?view=crew' } }])
    expect(to('Bob')).toEqual([])
  })

  it('tells a player their request was accepted', async () => {
    sent.length = 0
    const request = ((await crew(alice, 'status')).json as CrewStatus).crew!.requests[0]
    await crew(alice, 'answer', { memberId: request.id, accept: true })
    expect(to('Bob').map(message => message.title)).toEqual(['You\'re in Push Crew'])
    expect(to('Alice')).toEqual([])
  })

  it('tells a player they were made an officer, and then given the lead', async () => {
    sent.length = 0
    const bobRow = ((await crew(alice, 'status')).json as CrewStatus).crew!.members.find(member => member.clubName === 'Bob Town')!
    await crew(alice, 'promote', { memberId: bobRow.id, role: 'officer' })
    await crew(alice, 'promote', { memberId: bobRow.id, role: 'leader' })
    expect(to('Bob').map(message => message.title)).toEqual(['You\'re an officer of Push Crew', 'You lead Push Crew now'])
  })

  it('tells a player they were removed', async () => {
    await crew(alice, 'edit', { joinMode: 'open' }).catch(() => undefined)
    await crew(bob, 'edit', { joinMode: 'open' })
    await crew(carol, 'join', { crewId })
    sent.length = 0
    const carolRow = ((await crew(bob, 'status')).json as CrewStatus).crew!.members.find(member => member.clubName === 'Carol Town')!
    await crew(bob, 'remove', { memberId: carolRow.id })
    expect(to('Carol').map(message => message.title)).toEqual(['You\'re no longer in Push Crew'])
  })

  it('tells whoever takes over when the leader leaves', async () => {
    sent.length = 0
    await crew(bob, 'leave')
    expect(to('Alice').map(message => message.title)).toEqual(['You lead Push Crew now'])
  })

  it('never fails an action because a push could not go', async () => {
    failing = true
    try {
      const dave = await player('Dave')
      const joined = await crew(dave, 'join', { crewId })
      expect(joined.status, JSON.stringify(joined.json)).toBe(200)
      expect((joined.json as CrewStatus).crew!.crew.members).toBe(2)
    }
    finally {
      failing = false
    }
  })
})
