import type { CrewStatus } from '@ld/pixel-pitch-core'
import type { Payload } from 'payload'
import { randomUUID } from 'node:crypto'
import { DEFAULT_CONFIG } from '@ld/pixel-pitch-core'
import { beforeAll, describe, expect, it } from 'vitest'
import { clearGameCache } from '../../cms/game/load'
import { DAY, found } from './game-helpers'
import { boot, guest, Session } from './harness'

// Crews: who may make and join them, what members and others can see, and the roles. The weekly crew games build
// on these rules, so this file is the proof that a crew's records reach its members and nobody else.

const config = DEFAULT_CONFIG
// Wednesday 2 December 2026, midday: the crew week runs Monday 30 November to Sunday 6 December.
const T0 = Date.UTC(2026, 11, 2, 12)
const NEXT_MONDAY = Date.UTC(2026, 11, 7, 9)

let payload: Payload

function crew(session: Session, path: string, body: unknown = {}, at = T0) {
  return session.post(`/api/crew/${path}`, body, { headers: { 'idempotency-key': randomUUID(), 'x-debug-now': String(at) } })
}

/** A signed-up, verified account with a club in Floodlit League 3 (tier 4), signed in. */
async function player(name: string, tier = 4): Promise<Session> {
  const email = `${name.toLowerCase().replace(/\W/g, '')}.${randomUUID().slice(0, 6)}@example.com`
  const password = 'a long enough password'
  await new Session().post('/api/auth/sign-up/email', { email, password, name })
  const user = (await payload.find({ collection: 'users', where: { email: { equals: email } }, overrideAccess: true })).docs[0]
  await payload.update({ collection: 'users', id: user.id, data: { emailVerified: true }, overrideAccess: true })
  const session = new Session()
  const signIn = await session.post('/api/auth/sign-in/email', { email, password })
  if (signIn.status !== 200)
    throw new Error(`Could not sign in ${name}: ${JSON.stringify(signIn.json)}`)
  session.user = { id: Number(signIn.json.user.id), email }
  await found(session, T0 - DAY, `${name} Town`)
  const club = (await payload.find({ collection: 'clubs', where: { owner: { equals: session.user!.id } }, overrideAccess: true })).docs[0]
  const state = club.state as { league: Record<string, unknown> }
  await payload.update({ collection: 'clubs', id: club.id, data: { tier, state: { ...state, league: { ...state.league, tier } } as never }, overrideAccess: true })
  return session
}

const codeOf = (response: { json: { errors?: Array<{ data?: { code?: string } }> } }) => response.json.errors?.[0]?.data?.code

beforeAll(async () => {
  payload = await boot()
  clearGameCache()
})

describe('who may use crews', () => {
  it('needs an account: a guest is refused', async () => {
    const visitor = await guest()
    await found(visitor, T0)
    const status = await crew(visitor, 'status')
    expect(status.json.locked).toBe('guest')
    expect(codeOf(await crew(visitor, 'create', { name: 'Guest Crew' }))).toBe('crew-guest')
  })

  it('opens at Park League 1', async () => {
    const early = await player('Early', 2)
    expect((await crew(early, 'status')).json).toMatchObject({ locked: 'league', unlockTier: 3, crew: null })
    const refused = await crew(early, 'find-me')
    expect(codeOf(refused)).toBe('crew-league')
    expect(refused.json.errors[0].message).toBe('Crews open at Park League 1.')
  })
})

describe('a crew', () => {
  let alice: Session
  let bob: Session
  let carol: Session
  let dave: Session
  let crewId: string
  let code: string

  beforeAll(async () => {
    [alice, bob, carol] = await Promise.all([player('Alice'), player('Bob'), player('Carol')])
  })

  it('is made with its founder as leader, an invite code and her line-up score as its strength', async () => {
    const made = await crew(alice, 'create', { name: '  Harbour   Crew ', motto: 'Up the Harbour', joinMode: 'open' })
    expect(made.status, JSON.stringify(made.json)).toBe(200)
    const status = made.json as CrewStatus
    expect(status.crew!.crew).toMatchObject({ name: 'Harbour Crew', motto: 'Up the Harbour', joinMode: 'open', members: 1 })
    expect(status.crew!.role).toBe('leader')
    expect(status.crew!.members).toHaveLength(1)
    expect(status.crew!.members[0]).toMatchObject({ clubName: 'Alice Town', role: 'leader', self: true })
    expect(status.crew!.crew.strength).toBe(status.crew!.members[0].lineupScore)
    expect(status.crew!.crew.strength).toBeGreaterThan(0)
    expect(status.crew!.crew.inviteCode).toMatch(/^[A-Z0-9]{6}$/)
    crewId = status.crew!.crew.id
    code = status.crew!.crew.inviteCode!
  })

  it('keeps its name to itself: another crew cannot look the same', async () => {
    expect(codeOf(await crew(bob, 'create', { name: 'harbour-crew' }))).toBe('crew-name-taken')
    expect(codeOf(await crew(bob, 'create', { name: '<b>' }))).toBe('crew-name')
  })

  it('shows in the finder as a public card only', async () => {
    const found = await crew(bob, 'find')
    const card = found.json.crews.find((entry: { id: string }) => entry.id === crewId)
    expect(card).toMatchObject({ name: 'Harbour Crew', members: 1 })
    expect(card.inviteCode).toBeUndefined()
    expect(JSON.stringify(found.json)).not.toContain(code)
    expect(JSON.stringify(found.json)).not.toContain('Alice Town')
  })

  it('lets anyone join an open crew, and only once at a time', async () => {
    const joined = await crew(bob, 'join', { crewId })
    expect(joined.status, JSON.stringify(joined.json)).toBe(200)
    expect(joined.json.crew.crew.members).toBe(2)
    expect(joined.json.crew.role).toBe('member')
    // A member sees no invite code.
    expect(joined.json.crew.crew.inviteCode).toBeNull()
    expect(codeOf(await crew(bob, 'create', { name: 'Second Crew' }))).toBe('crew-member')
  })

  it('reaches its members and nobody else', async () => {
    expect((await bob.get(`/api/crews/${crewId}`)).status).toBe(200)
    expect((await carol.get(`/api/crews/${crewId}`)).status).toBeGreaterThanOrEqual(403)
    const list = await carol.get('/api/crews')
    expect(list.status === 403 || list.json.docs.length === 0).toBe(true)
    // Memberships are each player's own: Bob reads his, not Alice's.
    const rows = (await bob.get('/api/crew-members')).json.docs
    expect(rows).toHaveLength(1)
    expect(rows[0].owner.id ?? rows[0].owner).toBe(bob.user!.id)
  })

  it('cannot be edited, or joined, except through the actions', async () => {
    expect((await bob.patch(`/api/crews/${crewId}`, { name: 'Bob Rules' })).status).toBeGreaterThanOrEqual(403)
    expect((await alice.patch(`/api/crews/${crewId}`, { members: 0 })).status).toBeGreaterThanOrEqual(403)
    expect((await carol.post('/api/crew-members', { crew: Number(crewId), status: 'member', role: 'leader', since: new Date(T0).toISOString() })).status).toBeGreaterThanOrEqual(403)
    expect((await carol.post('/api/crews', { name: 'Sneaky', nameKey: 'sneaky', crest: 0, kitPrimary: '#000000', kitSecondary: '#ffffff', inviteCode: 'ZZZZZZ' })).status).toBeGreaterThanOrEqual(403)
  })

  it('takes requests when it asks for them, answered by the leader or an officer', async () => {
    await crew(alice, 'edit', { joinMode: 'request' })
    expect(codeOf(await crew(carol, 'join', { crewId }))).toBe('crew-closed')
    const asked = await crew(carol, 'ask', { crewId })
    expect(asked.json.asked.map((entry: { id: string }) => entry.id)).toEqual([crewId])
    // A member does not see requests; the leader does, and makes Bob an officer.
    expect((await crew(bob, 'status')).json.crew.requests).toEqual([])
    const leader = (await crew(alice, 'status')).json as CrewStatus
    expect(leader.crew!.requests.map(entry => entry.clubName)).toEqual(['Carol Town'])
    const bobRow = leader.crew!.members.find(entry => entry.clubName === 'Bob Town')!
    expect((await crew(alice, 'promote', { memberId: bobRow.id, role: 'officer' })).status).toBe(200)
    const officer = (await crew(bob, 'status')).json as CrewStatus
    expect(officer.crew!.role).toBe('officer')
    expect(officer.crew!.crew.inviteCode).toBe(code)
    const accepted = await crew(bob, 'answer', { memberId: officer.crew!.requests[0].id, accept: true })
    expect(accepted.json.crew.crew.members).toBe(3)
    expect((await crew(carol, 'status')).json.crew.role).toBe('member')
  })

  it('lets an officer remove a member but not the leader; a removal is no change of crew, but no way straight back', async () => {
    const status = (await crew(bob, 'status')).json as CrewStatus
    const aliceRow = status.crew!.members.find(entry => entry.role === 'leader')!
    const carolRow = status.crew!.members.find(entry => entry.clubName === 'Carol Town')!
    expect(codeOf(await crew(bob, 'remove', { memberId: aliceRow.id }))).toBe('crew-role')
    expect(codeOf(await crew(carol, 'remove', { memberId: aliceRow.id }))).toBe('crew-role')
    expect((await crew(bob, 'remove', { memberId: carolRow.id })).json.crew.crew.members).toBe(2)
    // Removed, not left: Carol may join another crew straight away, but not this one again until Monday, so a leader
    // cannot remove a likely loser before kick-off and invite them back.
    expect((await crew(carol, 'status')).json).toMatchObject({ crew: null, joinFrom: null })
    expect(codeOf(await crew(carol, 'join', { code }))).toBe('crew-removed')
    expect(codeOf(await crew(carol, 'ask', { crewId }))).toBe('crew-removed')
    expect((await crew(carol, 'join', { code }, NEXT_MONDAY)).json.crew.crew.members).toBe(3)
  })

  it('holds one active crew per player in the database too, whatever an action gets wrong', async () => {
    const row = (await payload.find({ collection: 'crew-members', where: { and: [{ owner: { equals: carol.user!.id } }, { leftAt: { exists: false } }, { status: { equals: 'member' } }] }, overrideAccess: true })).docs[0]
    expect(row.activeOwner).toBe(carol.user!.id)
    const other = await payload.create({ collection: 'crews', data: { name: 'Second Home', nameKey: 'second home', joinMode: 'open', crest: 0, kitPrimary: '#000000', kitSecondary: '#ffffff', inviteCode: 'SECOND', members: 0, strength: 0, superMark: 1, treasury: 0 }, overrideAccess: true })
    await expect(payload.create({ collection: 'crew-members', data: { owner: carol.user!.id, crew: other.id, status: 'member', role: 'member', since: new Date(T0).toISOString(), lineupScore: 0, activeOwner: carol.user!.id }, overrideAccess: true })).rejects.toThrow()
    await payload.delete({ collection: 'crews', id: other.id, overrideAccess: true })
  })

  it('opens with its invite code, even when invite only, and previews it for the invite link', async () => {
    await crew(alice, 'edit', { joinMode: 'invite' })
    dave = await player('Dave')
    expect((await crew(dave, 'preview', { code: code.toLowerCase() })).json.crew).toMatchObject({ id: crewId, name: 'Harbour Crew', joinMode: 'invite' })
    expect(codeOf(await crew(dave, 'join', { crewId }))).toBe('crew-closed')
    expect(codeOf(await crew(dave, 'join', { code: 'NOPE42' }))).toBe('crew-code')
    expect((await crew(dave, 'join', { code })).json.crew.crew.members).toBe(4)
  })

  it('lets a player change crew once a week: after leaving, the next waits for Monday', async () => {
    const left = await crew(dave, 'leave')
    expect(left.json.crew).toBeNull()
    expect(left.json.joinFrom).toBe(Date.UTC(2026, 11, 7))
    expect(codeOf(await crew(dave, 'join', { code }))).toBe('crew-cooldown')
    expect(codeOf(await crew(dave, 'create', { name: 'Dave Crew' }))).toBe('crew-cooldown')
    expect((await crew(dave, 'join', { code }, NEXT_MONDAY)).json.crew.crew.members).toBe(4)
  })

  it('hands on the lead when the leader leaves, to the officer first', async () => {
    const left = await crew(alice, 'leave', {}, NEXT_MONDAY)
    expect(left.json.crew).toBeNull()
    const status = (await crew(bob, 'status', {}, NEXT_MONDAY)).json as CrewStatus
    expect(status.crew!.role).toBe('leader')
    expect(status.crew!.crew.members).toBe(3)
  })

  it('closes when the last member leaves, freeing its name', async () => {
    const status = (await crew(bob, 'status', {}, NEXT_MONDAY)).json as CrewStatus
    for (const member of status.crew!.members.filter(entry => !entry.self))
      await crew(bob, 'remove', { memberId: member.id }, NEXT_MONDAY)
    expect((await crew(bob, 'leave', {}, NEXT_MONDAY)).json.crew).toBeNull()
    const closed = await payload.findByID({ collection: 'crews', id: Number(crewId), overrideAccess: true })
    expect(closed).toMatchObject({ members: 0 })
    expect(closed.closedAt).toBeTruthy()
    expect(codeOf(await crew(carol, 'join', { code }, NEXT_MONDAY))).toBe('crew-code')
    // The name is free again.
    expect((await crew(carol, 'create', { name: 'Harbour Crew' }, NEXT_MONDAY)).json.crew.crew.name).toBe('Harbour Crew')
  })
})

describe('answering a request the asker can no longer take up', () => {
  it('clears the request and says why, without failing the answer', async () => {
    const [lena, mo, nia] = await Promise.all([player('Lena'), player('Mo'), player('Nia')])
    const asking = (await crew(lena, 'create', { name: `Asking ${randomUUID().slice(0, 4)}`, joinMode: 'request' })).json as CrewStatus
    const open = (await crew(nia, 'create', { name: `Open ${randomUUID().slice(0, 4)}`, joinMode: 'open' })).json as CrewStatus
    expect((await crew(mo, 'ask', { crewId: asking.crew!.crew.id })).status).toBe(200)
    // Mo joins another crew. Joining clears a player's requests, but one can still be waiting (a request kept from before
    // joins cleared them, or written by an admin): put it back, as it would be.
    expect((await crew(mo, 'join', { crewId: open.crew!.crew.id })).status).toBe(200)
    await payload.create({ collection: 'crew-members', data: { owner: mo.user!.id, crew: Number(asking.crew!.crew.id), status: 'requested', role: 'member', since: new Date(T0).toISOString(), lineupScore: 0 }, overrideAccess: true })
    const request = ((await crew(lena, 'status')).json as CrewStatus).crew!.requests.find(entry => entry.clubName === 'Mo Town')!
    const answered = await crew(lena, 'answer', { memberId: request.id, accept: true })
    expect(answered.status, JSON.stringify(answered.json)).toBe(200)
    expect(answered.json.refused).toEqual({ code: 'crew-taken', message: 'They have joined another crew since they asked.' })
    // The request is gone for good: the delete was not rolled back with a refusal.
    expect(answered.json.crew.requests).toEqual([])
    expect(((await crew(lena, 'status')).json as CrewStatus).crew!.requests).toEqual([])
    expect(answered.json.crew.crew.members).toBe(1)
  })
})

describe('deleting an account', () => {
  it('takes the player out of their crew, and the lead passes on', async () => {
    const [jo, kai] = await Promise.all([player('Jo'), player('Kai')])
    const made = (await crew(jo, 'create', { name: 'Gone Crew' })).json as CrewStatus
    await crew(kai, 'join', { crewId: made.crew!.crew.id })
    expect((await jo.delete('/api/account')).status).toBe(200)
    const after = (await crew(kai, 'status')).json as CrewStatus
    expect(after.crew!.role).toBe('leader')
    expect(after.crew!.crew.members).toBe(1)
    expect(after.crew!.members.map(entry => entry.clubName)).toEqual(['Kai Town'])
  })
})

describe('finding me a crew', () => {
  it('puts a player in the open crew closest to their strength, or makes one named after their club', async () => {
    const [erin, frank] = await Promise.all([player('Erin'), player('Frank')])
    // Close every open crew first, so the result does not depend on the tests above.
    await payload.update({ collection: 'crews', where: { closedAt: { exists: false } }, data: { joinMode: 'invite' }, overrideAccess: true })
    const made = await crew(erin, 'find-me')
    expect(made.status, JSON.stringify(made.json)).toBe(200)
    expect(made.json.crew.crew).toMatchObject({ name: 'Erin Town Crew', joinMode: 'open', members: 1 })
    expect(made.json.crew.role).toBe('leader')
    const joined = await crew(frank, 'find-me')
    expect(joined.json.crew.crew.id).toBe(made.json.crew.crew.id)
    expect(joined.json.crew.crew.members).toBe(2)
  })

  it('never lets a crew pass its cap', async () => {
    await payload.updateGlobal({ slug: 'game-config', data: { config: { ...config, crews: { ...config.crews, maxMembers: 2 } } }, overrideAccess: true })
    clearGameCache()
    try {
      const [gina, hal, ivy] = await Promise.all([player('Gina'), player('Hal'), player('Ivy')])
      const made = (await crew(gina, 'create', { name: 'Tiny Crew' })).json as CrewStatus
      const [one, two] = await Promise.all([crew(hal, 'join', { crewId: made.crew!.crew.id }), crew(ivy, 'join', { crewId: made.crew!.crew.id })])
      expect([one.status, two.status].sort()).toEqual([200, 400])
      expect([codeOf(one), codeOf(two)]).toContain('crew-full')
    }
    finally {
      await payload.updateGlobal({ slug: 'game-config', data: { config: { ...config } }, overrideAccess: true })
      clearGameCache()
    }
  })
})

describe('the crew treasury', () => {
  it('takes coins from a member\'s club into the crew\'s total, and nothing else changes it', async () => {
    const giver = await player('Treasurer')
    const made = await crew(giver, 'create', { name: `Treasury ${randomUUID().slice(0, 4)}` })
    expect(made.status, JSON.stringify(made.json)).toBe(200)
    const club = (await payload.find({ collection: 'clubs', where: { owner: { equals: giver.user!.id } }, overrideAccess: true })).docs[0]
    await payload.update({ collection: 'clubs', id: club.id, data: { state: { ...(club.state as object), coins: 50_000 } as never }, overrideAccess: true })

    const given = await crew(giver, 'treasury/give', { coins: 20_000 })
    expect(given.status, JSON.stringify(given.json)).toBe(200)
    expect(given.json.treasury).toBe(20_000)
    // The catch-up may pay a match's coins first; the gift itself is one ledger row of −20,000.
    const rows = await payload.find({ collection: 'ledger', where: { and: [{ owner: { equals: giver.user!.id } }, { reason: { equals: 'crew-treasury' } }] }, overrideAccess: true })
    expect(rows.docs.map(row => row.amount)).toEqual([-20_000])
    expect(given.json.club.state.coins).toBeLessThan(50_000)
    expect(codeOf(await crew(giver, 'treasury/give', { coins: 1 }))).toBe('give-min')
    const status = await crew(giver, 'status')
    expect(status.json.crew.crew.treasury).toBe(20_000)

    // Someone outside the crew cannot give to it, and nobody can write the total directly.
    const outsider = await player('Outsider')
    expect(codeOf(await crew(outsider, 'treasury/give', { coins: 5000 }))).toBe('crew-none')
    const crewId = status.json.crew.crew.id
    expect((await giver.patch(`/api/crews/${crewId}`, { treasury: 9_999_999 })).status).toBeGreaterThanOrEqual(403)
    expect((await payload.findByID({ collection: 'crews', id: Number(crewId), overrideAccess: true })).treasury).toBe(20_000)
  })
})
