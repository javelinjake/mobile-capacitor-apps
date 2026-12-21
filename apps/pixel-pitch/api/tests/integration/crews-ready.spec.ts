import type { CrewStatus } from '@ld/pixel-pitch-core'
import type { Payload } from 'payload'
import { randomUUID } from 'node:crypto'
import { DEFAULT_CONFIG } from '@ld/pixel-pitch-core'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { clearGameCache } from '../../cms/game/load'
import { DAY, found, HOUR } from './game-helpers'
import { boot, guest, Session } from './harness'

// Crews among strangers: names others see pass a word filter, set messages instead of chat, reports that reach the
// admins and no one else, clubs too new to join, a limit on churning through crews, and a sync that adds no read.

const T0 = Date.UTC(2026, 11, 9, 12)
let payload: Payload
// Rude words are written ROT13 here, as in the filter, so this file reads clean.
function rot13(text: string) {
  return text.replace(/[a-z]/gi, (letter) => {
    const base = letter <= 'Z' ? 65 : 97
    return String.fromCharCode(((letter.charCodeAt(0) - base + 13) % 26) + base)
  })
}

function post(session: Session, path: string, body: unknown = {}, at = T0) {
  return session.post(`/api/${path}`, body, { headers: { 'idempotency-key': randomUUID(), 'x-debug-now': String(at) } })
}
const codeOf = (response: { json: { errors?: Array<{ data?: { code?: string } }> } }) => response.json.errors?.[0]?.data?.code

async function player(name: string, foundedAt = T0 - 3 * DAY): Promise<Session> {
  const email = `${name.toLowerCase()}.${randomUUID().slice(0, 6)}@example.com`
  const password = 'a long enough password'
  await new Session().post('/api/auth/sign-up/email', { email, password, name })
  const user = (await payload.find({ collection: 'users', where: { email: { equals: email } }, overrideAccess: true })).docs[0]
  await payload.update({ collection: 'users', id: user.id, data: { emailVerified: true }, overrideAccess: true })
  const session = new Session()
  const signIn = await session.post('/api/auth/sign-in/email', { email, password })
  session.user = { id: Number(signIn.json.user.id), email }
  await found(session, foundedAt, `${name} Town`)
  const club = (await payload.find({ collection: 'clubs', where: { owner: { equals: session.user.id } }, overrideAccess: true })).docs[0]
  const state = club.state as { league: Record<string, unknown> }
  await payload.update({ collection: 'clubs', id: club.id, data: { tier: 4, state: { ...state, league: { ...state.league, tier: 4 } } as never }, overrideAccess: true })
  return session
}

let alice: Session
let bob: Session
let crewId: string

beforeAll(async () => {
  payload = await boot()
  await payload.updateGlobal({ slug: 'game-config', data: { config: { ...DEFAULT_CONFIG, crews: { ...DEFAULT_CONFIG.crews, wallSize: 3 } } }, overrideAccess: true })
  clearGameCache()
  ;[alice, bob] = await Promise.all([player('Alice'), player('Bob')])
  crewId = (await post(alice, 'crew/create', { name: 'Ready Crew', joinMode: 'open' })).json.crew.crew.id
  await post(bob, 'crew/join', { crewId })
})

afterAll(async () => {
  await payload.updateGlobal({ slug: 'game-config', data: { config: { ...DEFAULT_CONFIG } }, overrideAccess: true })
  clearGameCache()
})

describe('names others see', () => {
  it('refuses a rude word in a crew\'s name or motto, and in a new club\'s name', async () => {
    const carol = await player('Carol')
    expect(codeOf(await post(carol, 'crew/create', { name: rot13('Shpx Pebj') }))).toBe('crew-words')
    expect(codeOf(await post(carol, 'crew/create', { name: 'Fine Crew', motto: rot13('jr ner gjngf') }))).toBe('crew-words')
    expect(codeOf(await post(alice, 'crew/edit', { name: rot13('5u1g Pebj') }))).toBe('crew-words')
    const fresh = await guest()
    const named = await post(fresh, 'game/club', { name: rot13('Ovt Gvgf'), crest: 1, kitPrimary: '#3f7fd6', kitSecondary: '#f4f4f4' })
    expect(codeOf(named)).toBe('name-words')
    // Real names pass.
    expect((await post(carol, 'crew/create', { name: 'Scunthorpe Crew' })).status).toBe(200)
  })
})

describe('the crew wall', () => {
  it('takes only the set messages, one every few minutes each, and keeps the newest', async () => {
    const said = await post(alice, 'crew/shout', { shout: 'luck' })
    expect(said.status, JSON.stringify(said.json)).toBe(200)
    expect((said.json as CrewStatus).crew!.wall![0]).toMatchObject({ shout: 'luck', text: 'Good luck tonight!', clubName: 'Alice Town', self: true })
    expect(codeOf(await post(alice, 'crew/shout', { shout: 'luck' }, T0 + 60_000))).toBe('crew-shout-wait')
    expect(codeOf(await post(alice, 'crew/shout', { shout: 'anything I like' }, T0 + HOUR))).toBe('crew-shout')
    for (const [index, shout] of ['hello', 'thanks', 'played'].entries())
      await post(bob, 'crew/shout', { shout }, T0 + (index + 1) * HOUR)
    const wall = ((await post(alice, 'crew/status', {}, T0 + 5 * HOUR)).json as CrewStatus).crew!.wall!
    expect(wall.map(entry => entry.shout)).toEqual(['played', 'thanks', 'hello'])
    expect(wall.every(entry => !entry.self)).toBe(true)
  })

  it('is the crew\'s alone', async () => {
    const outsider = await player('Dave')
    const read = await outsider.get('/api/crew-shouts')
    expect(read.status === 403 || read.json.docs.length === 0).toBe(true)
    expect((await bob.patch(`/api/crew-shouts/${(await bob.get('/api/crew-shouts')).json.docs[0].id}`, { shout: 'hello' })).status).toBeGreaterThanOrEqual(403)
    expect(codeOf(await post(outsider, 'crew/shout', { shout: 'hello' }))).toBe('crew-none')
  })
})

describe('reports', () => {
  it('reach the admins, once, and no one else', async () => {
    const memberId = ((await post(alice, 'crew/status')).json as CrewStatus).crew!.members.find(member => member.clubName === 'Bob Town')!.id
    const reported = await post(alice, 'crew/report', { crewId, reason: 'club-name', memberId, note: 'Look at this one' })
    expect(reported.json).toEqual({ reported: true })
    await post(alice, 'crew/report', { crewId, reason: 'club-name', memberId })
    const stored = (await payload.find({ collection: 'crew-reports', overrideAccess: true, depth: 0 })).docs
    expect(stored).toHaveLength(1)
    expect(stored[0]).toMatchObject({ crewName: 'Ready Crew', reason: 'club-name', clubName: 'Bob Town', note: 'Look at this one', status: 'open' })
    // The reporter sees their own report; the one reported, and anyone else, sees nothing.
    expect((await alice.get('/api/crew-reports')).json.docs).toHaveLength(1)
    expect((await bob.get('/api/crew-reports')).json.docs).toHaveLength(0)
    expect((await alice.post('/api/crew-reports', { crew: Number(crewId), crewName: 'x', reason: 'other' })).status).toBeGreaterThanOrEqual(403)
    expect(codeOf(await post(alice, 'crew/report', { crewId, reason: 'because' }))).toBe('crew-report')
    expect(codeOf(await post(await guest(), 'crew/report', { crewId, reason: 'other' }))).toBe('crew-report')
  })
})

describe('fairness', () => {
  it('keeps a club too new out of crews for its first day', async () => {
    const newcomer = await player('Newt', T0 - HOUR)
    const status = (await post(newcomer, 'crew/status')).json as CrewStatus
    expect(status.ageFrom).toBe(T0 - HOUR + DEFAULT_CONFIG.crews.minClubHours * HOUR)
    expect(codeOf(await post(newcomer, 'crew/join', { crewId }))).toBe('crew-too-new')
    expect(codeOf(await post(newcomer, 'crew/find-me'))).toBe('crew-too-new')
    expect((await post(newcomer, 'crew/join', { crewId }, T0 + DAY)).status).toBe(200)
  })

  it('limits how often a player joins, asks and leaves', async () => {
    const asker = await player('Asker')
    const asking = (await post(alice, 'crew/create', { name: 'Ask Crew', joinMode: 'request' })).status
    expect(asking).toBe(400)
    const target = (await post(await player('Host'), 'crew/create', { name: 'Ask Crew', joinMode: 'request' })).json.crew.crew.id
    const statuses: number[] = []
    for (let tries = 0; tries < 13; tries++) {
      statuses.push((await post(asker, 'crew/ask', { crewId: target })).status)
      await post(asker, 'crew/withdraw', { crewId: target })
    }
    expect(statuses.slice(0, 12).every(status => status === 200)).toBe(true)
    expect(statuses[12]).toBe(429)
  })
})

describe('the line-up snapshot on a sync', () => {
  it('is known from the club, so a sync with nothing changed reads no snapshot and writes none', async () => {
    const club = async () => (await payload.find({ collection: 'clubs', where: { owner: { equals: alice.user!.id } }, overrideAccess: true })).docs[0]
    const count = async () => (await payload.count({ collection: 'lineup-snapshots', where: { owner: { equals: alice.user!.id } }, overrideAccess: true })).totalDocs
    await post(alice, 'game/sync', {}, T0 + 6 * HOUR)
    expect((await club()).snapshotKey).toBeTruthy()
    const before = await count()
    await post(alice, 'game/sync', {}, T0 + 7 * HOUR)
    expect(await count()).toBe(before)
  })
})
