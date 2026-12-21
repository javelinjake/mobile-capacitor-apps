import type { PushMessage } from '@ld/backend'
import type { ClashStatus, ClashView, FormationId, Ticket } from '@ld/pixel-pitch-core'
import type { Payload } from 'payload'
import type { Clash } from '../../payload-types'
import { randomUUID } from 'node:crypto'
import { crewMoment, crewWeek, DEFAULT_CONFIG, FORMATION_IDS, perfectTaps } from '@ld/pixel-pitch-core'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { clashJob } from '../../cms/crew/clash'
import { setCrewPushSenderForTests } from '../../cms/crew/notify'
import { clearGameCache } from '../../cms/game/load'
import { DAY, found, tuned } from './game-helpers'
import { boot, call, Session } from './harness'

// The Crew Clash. These tests are the proof that two crews are paired once and see one another's week from either
// end, that the opponent's line-up stays on the server until 18:00, that the line-ups in force at 20:00 play and a
// duel is written once for both crews, that an arcade day is one go each on a shared pattern, that full time pays
// each member who played once, and that Monday's pairing reaches every step of the ladder.

const config = DEFAULT_CONFIG
// Monday 7 December 2026, 09:00 (UK time is UTC in December).
const WEEK = crewWeek(Date.UTC(2026, 11, 7, 9), config)
const MIN = 60_000
const at = (weekday: number, hour: number, minute = 0, week = WEEK) => crewMoment(week, weekday, hour, config) + minute * MIN

let payload: Payload
const sent: Array<{ token: string, message: PushMessage }> = []

function post(session: Session, path: string, body: unknown, when: number) {
  return session.post(`/api/${path}`, body, { headers: { 'idempotency-key': randomUUID(), 'x-debug-now': String(when) } })
}
const codeOf = (response: { json: { errors?: Array<{ data?: { code?: string } }> } }) => response.json.errors?.[0]?.data?.code
async function clash(session: Session, when: number) {
  const response = await post(session, 'crew/clash', {}, when)
  expect(response.status, JSON.stringify(response.json)).toBe(200)
  return response.json as ClashStatus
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
  await found(session, at(0, 9) - 4 * DAY, `${name} Town`)
  const club = (await payload.find({ collection: 'clubs', where: { owner: { equals: session.user.id } }, overrideAccess: true })).docs[0]
  const state = club.state as { league: Record<string, unknown> }
  await payload.update({ collection: 'clubs', id: club.id, data: { tier: 4, state: { ...state, league: { ...state.league, tier: 4 } } as never }, overrideAccess: true })
  await session.post('/api/actions/push/register', { token: `phone-${name}`, platform: 'ios' })
  return session
}

const to = (name: string) => sent.filter(entry => entry.token === `phone-${name}`).map(entry => entry.message)

/** Changes a player's formation to another one, keeping who plays. */
async function changeFormation(session: Session, when: number, avoid: FormationId[] = []): Promise<FormationId> {
  const club = (await post(session, 'game/sync', {}, when)).json.club
  const formation = FORMATION_IDS.find(id => id !== club.state.formation && !avoid.includes(id))!
  const changed = await post(session, 'game/lineup', { formation, lineup: club.state.lineup }, when)
  expect(changed.status, JSON.stringify(changed.json)).toBe(200)
  return formation
}

const players: Record<string, Session> = {}
let alpha: string
let bravo: string

beforeAll(async () => {
  payload = await boot()
  clearGameCache()
  setCrewPushSenderForTests({ send: async (token, message) => {
    sent.push({ token, message })
    return 'sent'
  } })
  const names = ['Ash', 'Ivy', 'Oak', 'Bea', 'Cy', 'Dot']
  const made = await Promise.all(names.map(player))
  names.forEach((name, index) => {
    players[name] = made[index]
  })
  const setup = at(0, 9) - 2 * DAY
  alpha = (await post(players.Ash, 'crew/create', { name: 'Alpha Crew', joinMode: 'open' }, setup)).json.crew.crew.id
  bravo = (await post(players.Bea, 'crew/create', { name: 'Bravo Crew', joinMode: 'open' }, setup)).json.crew.crew.id
  for (const name of ['Ivy', 'Oak'])
    await post(players[name], 'crew/join', { crewId: alpha }, setup)
  for (const name of ['Cy', 'Dot'])
    await post(players[name], 'crew/join', { crewId: bravo }, setup)
})

afterAll(() => setCrewPushSenderForTests(undefined))

describe('a week between two crews', () => {
  let opponentName: string
  let opponent: Session
  let tonight: FormationId

  it('pairs them the first time a member looks, and both see the same week from their own end', async () => {
    const ours = (await clash(players.Ash, at(0, 9))).current!
    expect(ours).toMatchObject({ week: WEEK, kind: 'crew', us: { name: 'Alpha Crew' }, them: { name: 'Bravo Crew' } })
    expect(['close', 'wide']).toContain(ours.step)
    expect(ours.today!.duels.length).toBeGreaterThan(0)
    const theirs = (await clash(players.Bea, at(0, 9, 5))).current!
    expect(theirs).toMatchObject({ us: { name: 'Bravo Crew' }, them: { name: 'Alpha Crew' }, step: ours.step })
    const rows = (await payload.find({ collection: 'clashes', where: { week: { equals: WEEK } }, overrideAccess: true })).docs
    expect(rows).toHaveLength(2)
    expect(new Set(rows.map(row => row.pairKey)).size).toBe(1)
    expect(rows.filter(row => row.home)).toHaveLength(1)
    opponentName = ours.today!.duels[0].opponent
    opponent = players[opponentName.replace(' Town', '')]
    expect(opponent).toBeDefined()
  })

  it('keeps the opponent\'s line-up on the server until 18:00', async () => {
    const before = (await clash(players.Ash, at(0, 17, 59))).current!
    expect(before.today!.duels.every(duel => duel.lineup === null)).toBe(true)
    // Read directly, each crew reaches only its own record, and no record holds a line-up or an account id.
    const ownRows = (await players.Ash.get('/api/clashes')).json.docs as Clash[]
    expect(ownRows.map(row => String((row.crew as { id: number }).id ?? row.crew))).toEqual([alpha])
    const theirRows = (await players.Bea.get('/api/clashes')).json.docs as Clash[]
    expect(theirRows.map(row => String((row.crew as { id: number }).id ?? row.crew))).toEqual([bravo])
    const memberships = async (crewId: string) => (await payload.find({ collection: 'crew-members', where: { crew: { equals: Number(crewId) } }, overrideAccess: true, depth: 0 })).docs.map(row => String(row.id))
    const [alphaIds, bravoIds] = await Promise.all([memberships(alpha), memberships(bravo)])
    for (const row of [...ownRows, ...theirRows]) {
      expect(JSON.stringify(row.days)).not.toContain('formation')
      for (const day of Object.values(row.days as Record<string, { duels: Array<{ home: string, away: string }> }>)) {
        // Players are named by their membership, never their account.
        const [homeIds, awayIds] = String((row.crew as { id: number }).id ?? row.crew) === alpha ? [alphaIds, bravoIds] : [bravoIds, alphaIds]
        expect(day.duels.length).toBeGreaterThan(0)
        expect(day.duels.every(duel => homeIds.includes(duel.home) && awayIds.includes(duel.away))).toBe(true)
      }
    }
    const after = (await clash(players.Ash, at(0, 18, 1))).current!
    expect(after.today!.duels[0].lineup?.formation).toBeTruthy()
  })

  it('tells tonight\'s opponent when a player changes line-up after the reveal, not every time', async () => {
    sent.length = 0
    tonight = await changeFormation(opponent, at(0, 19))
    expect(to('Ash').map(message => message.title)).toContain(`${opponentName} changed their line-up`)
    expect(to(opponentName.replace(' Town', ''))).toEqual([])
    const count = to('Ash').length
    await changeFormation(opponent, at(0, 19, 5), [tonight]).then(async () => {
      // Back to tonight's choice, so the side at kick-off is known.
      const club = (await post(opponent, 'game/sync', {}, at(0, 19, 6))).json.club
      await post(opponent, 'game/lineup', { formation: tonight, lineup: club.state.lineup }, at(0, 19, 6))
    })
    expect(to('Ash')).toHaveLength(count)
    const seen = (await clash(players.Ash, at(0, 19, 10))).current!.today!.duels.find(duel => duel.opponent === opponentName)!
    expect(seen.lineup!.formation).toBe(tonight)
  })

  it('plays at 20:00 from the line-ups in force then, once for both crews', async () => {
    // A change after kick-off is too late for tonight.
    await changeFormation(opponent, at(0, 20, 5), [tonight])
    const [ours, theirs] = await Promise.all([clash(players.Ash, at(0, 20, 30)), clash(opponent, at(0, 20, 30))])
    const duel = ours.current!.today!.duels.find(entry => entry.opponent === opponentName)!
    expect(duel.played).not.toBeNull()
    expect(duel.lineup!.formation).toBe(tonight)
    expect(ours.current!.us.score).toBe(theirs.current!.them.score)
    expect(ours.current!.them.score).toBe(theirs.current!.us.score)
    const mirror = theirs.current!.today!.duels.find(entry => entry.opponent === 'Ash Town')!
    expect([mirror.played!.goalsFor, mirror.played!.goalsAgainst]).toEqual([duel.played!.goalsAgainst, duel.played!.goalsFor])
    // Written once: the home record holds the day, unchanged by later looks; the away record holds no days.
    const rows = async () => (await payload.find({ collection: 'clashes', where: { week: { equals: WEEK } }, overrideAccess: true })).docs
    const first = (await rows()).find(row => row.home)!
    await clash(players.Cy, at(0, 22))
    const again = await rows()
    expect(again.find(row => row.home)!.days).toEqual(first.days)
    expect(again.find(row => !row.home)!.days).toEqual({})
  })

  it('gives each member one arcade go on an arcade day, on a pattern both crews share, until kick-off', async () => {
    expect(codeOf(await post(players.Ash, 'crew/clash/start', {}, at(1, 10)))).toBe('clash-no-arcade')
    const started = await post(players.Ash, 'crew/clash/start', {}, at(2, 10))
    expect(started.status, JSON.stringify(started.json)).toBe(200)
    const ticket = started.json.club.state.ticket as Ticket
    expect(ticket.kind).toBe('clash')
    // Recorded as it starts: starting again is the same go, on the same ticket.
    expect((await clash(players.Ash, at(2, 10))).current!.arcade!.myGo).toMatchObject({ open: true })
    expect((await post(players.Ash, 'crew/clash/start', {}, at(2, 10))).json.club.state.ticket).toEqual(ticket)
    const finished = await post(players.Ash, 'crew/clash/finish', { taps: perfectTaps(ticket.cabinet!, ticket.seed, tuned(ticket)) }, at(2, 10, 1))
    expect(finished.status, JSON.stringify(finished.json)).toBe(200)
    expect(finished.json).toMatchObject({ counted: true, weekday: 2 })
    expect(codeOf(await post(players.Ash, 'crew/clash/start', {}, at(2, 11)))).toBe('clash-played')
    const view = (await clash(players.Ash, at(2, 11))).current!
    expect(view.arcade).toMatchObject({ weekday: 2, canGo: false, myGo: { score: finished.json.score } })
    const theirs = (await post(players.Bea, 'crew/clash/start', {}, at(2, 12))).json.club.state.ticket as Ticket
    expect(theirs.seed).toBe(ticket.seed)
    // Bea leaves her go for another game: it counts 0, and there is no second try.
    const other = await post(players.Bea, 'game/arcade/start', { cabinet: theirs.cabinet === 'kick' ? 'pens' : 'kick' }, at(2, 12, 1))
    expect(other.status, JSON.stringify(other.json)).toBe(200)
    expect(codeOf(await post(players.Bea, 'crew/clash/start', {}, at(2, 12, 2)))).toBe('clash-played')
    expect((await clash(players.Bea, at(2, 12, 2))).current!.arcade!.myGo).toMatchObject({ open: true, score: 0 })
    expect(codeOf(await post(players.Ivy, 'crew/clash/start', {}, at(2, 20)))).toBe('clash-arcade-closed')
  })

  it('settles at full time on Sunday and pays each member who played their chest, once', async () => {
    expect(codeOf(await post(players.Ash, 'crew/clash/claim', { week: WEEK }, at(5, 21)))).toBe('clash-no-chest')
    const [ours, theirs] = await Promise.all([clash(players.Ash, at(6, 20, 30)), clash(players.Bea, at(6, 20, 30))])
    const view = ours.current as ClashView
    expect(view).toMatchObject({ settled: true, claim: 'ready' })
    expect(view.days.filter(day => day.played)).toHaveLength(config.crews.clash.duelWeekdays.length)
    const flipped = { win: 'loss', loss: 'win', draw: 'draw' } as const
    expect(theirs.current!.result).toBe(flipped[view.result!])
    const coins = (await post(players.Ash, 'game/sync', {}, at(6, 21))).json.club.state.coins as number
    const claimed = await post(players.Ash, 'crew/clash/claim', { week: WEEK }, at(6, 21))
    expect(claimed.status, JSON.stringify(claimed.json)).toBe(200)
    const reward = (claimed.json.rewards as Array<{ kind: string, amount: number }>).filter(entry => entry.kind === 'coins').reduce((sum, entry) => sum + entry.amount, 0)
    expect(claimed.json.club.state.coins).toBe(coins + reward)
    expect(codeOf(await post(players.Ash, 'crew/clash/claim', { week: WEEK }, at(6, 22)))).toBe('clash-claimed')
    // Next Monday, last week is still there with its chest, and a new week is paired.
    const monday = await clash(players.Ivy, at(0, 9, 0, WEEK + 1))
    expect(monday.previous).toMatchObject({ week: WEEK, settled: true, claim: 'ready' })
    expect(monday.current!.week).toBe(WEEK + 1)
  })
})

describe('the ladder', () => {
  const LADDER = WEEK + 4
  let made = 0
  async function crew(name: string, members: number, strength: number): Promise<number> {
    made++
    const row = await payload.create({ collection: 'crews', data: { name, nameKey: `ladder${made}`, crest: 0, kitPrimary: '#000000', kitSecondary: '#ffffff', joinMode: 'open', inviteCode: `LAD${made}XYZ`, members, strength, superMark: 1, treasury: 0 }, overrideAccess: true })
    return row.id
  }

  it('pairs every crew on Monday, closest first, then wider, then a ghost, then a house crew; a crew too small sits out', async () => {
    const close = [await crew('Close One', 5, 500), await crew('Close Two', 6, 502)]
    const wide = [await crew('Wide One', 5, 600), await crew('Wide Two', 10, 608)]
    const trio = [await crew('Trio One', 5, 700), await crew('Trio Two', 5, 701), await crew('Trio Three', 5, 702)]
    const alone = await crew('Alone', 5, 900)
    const small = await crew('Small', 2, 800)
    const result = await clashJob(payload, at(0, 3, 30, LADDER))
    expect(result.clashesPaired).toBeGreaterThanOrEqual(8)
    const rows = (await payload.find({ collection: 'clashes', where: { week: { equals: LADDER } }, pagination: false, overrideAccess: true, depth: 0 })).docs
    const of = (id: number) => rows.find(row => row.crew === id)
    expect(close.map(id => of(id)?.step)).toEqual(['close', 'close'])
    expect(of(close[0])!.opponent).toBe(close[1])
    expect(wide.map(id => of(id)?.step)).toEqual(['wide', 'wide'])
    const trioSteps = trio.map(id => of(id)!.step).sort()
    expect(trioSteps).toEqual(['close', 'close', 'ghost'])
    const ghost = trio.find(id => of(id)!.step === 'ghost')!
    expect(trio).toContain(of(ghost)!.opponent)
    expect(of(alone)).toMatchObject({ step: 'house', opponent: null })
    expect(of(small)).toBeUndefined()
    // Run again, nothing changes.
    expect((await clashJob(payload, at(0, 4, 0, LADDER))).clashesPaired).toBe(0)
  })

  it('settles every week past full time, whether or not anyone looked', async () => {
    const result = await clashJob(payload, at(6, 21, 0, LADDER))
    expect(result.clashesSettled).toBeGreaterThan(0)
    const open = await payload.find({ collection: 'clashes', where: { and: [{ week: { equals: LADDER } }, { status: { equals: 'open' } }] }, overrideAccess: true })
    expect(open.docs).toHaveLength(0)
  })

  it('never pairs a crew into a week with no duel day left: it waits for Monday', async () => {
    const late = await crew('Late Bloomer', 5, 950)
    expect((await clashJob(payload, at(5, 21, 0, LADDER))).clashesPaired).toBe(0)
    expect((await payload.find({ collection: 'clashes', where: { crew: { equals: late } }, overrideAccess: true })).docs).toHaveLength(0)
    await clashJob(payload, at(0, 3, 30, LADDER + 1))
    expect((await payload.find({ collection: 'clashes', where: { crew: { equals: late } }, overrideAccess: true })).docs.map(row => row.week)).toEqual([LADDER + 1])
  })

  it('runs from the daily cleanup', async () => {
    const response = await call('GET', '/api/cron/cleanup', { headers: { authorization: 'Bearer test-cron-secret' } })
    expect(response.status).toBe(200)
    expect(response.json.removed).toHaveProperty('clashesPaired')
    expect(response.json.removed).toHaveProperty('clashesSettled')
  })
})
