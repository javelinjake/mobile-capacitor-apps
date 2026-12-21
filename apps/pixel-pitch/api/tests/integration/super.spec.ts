import type { SuperLine, SuperView, Ticket } from '@ld/pixel-pitch-core'
import type { Payload } from 'payload'
import { randomUUID } from 'node:crypto'
import { DEFAULT_CONFIG, perfectTaps, superSchedule } from '@ld/pixel-pitch-core'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { superJob } from '../../cms/crew/super'
import { clearGameCache } from '../../cms/game/load'
import { DAY, found, HOUR, tuned } from './game-helpers'
import { boot, guest, Session } from './harness'

// The Super Computer Clash: one game a week for the whole crew. These tests are the proof that the arcade go is the
// server's score and one go (recorded as it starts, so leaving and replaying is no second try), that the week
// settles from the line-ups in force at kick-off a few minutes after it, that late joiners sit it out, that beating
// it moves the crew up a Mark, and that a chest pays once, to the players who played.

const config = DEFAULT_CONFIG
// Monday 30 November 2026, midday: kick-off is Saturday 5 December at 19:00, the joining deadline Friday 00:00.
const MONDAY = Date.UTC(2026, 10, 30, 12)
let payload: Payload
let week: number

function post(session: Session, path: string, body: unknown = {}, at = MONDAY) {
  return session.post(`/api/${path}`, body, { headers: { 'idempotency-key': randomUUID(), 'x-debug-now': String(at) } })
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
  await found(session, MONDAY - 3 * DAY, `${name} Town`)
  const club = (await payload.find({ collection: 'clubs', where: { owner: { equals: session.user.id } }, overrideAccess: true })).docs[0]
  const state = club.state as { league: Record<string, unknown> }
  await payload.update({ collection: 'clubs', id: club.id, data: { tier: 4, state: { ...state, league: { ...state.league, tier: 4 } } as never }, overrideAccess: true })
  return session
}

const codeOf = (response: { json: { errors?: Array<{ data?: { code?: string } }> } }) => response.json.errors?.[0]?.data?.code

let alice: Session
let bob: Session
let carol: Session
let dave: Session
let crewId: string
let kickoffAt: number

beforeAll(async () => {
  payload = await boot()
  // Starter squads are far from Mk I's real entry rating: a low one, and a target any crew of three reaches.
  await payload.updateGlobal({ slug: 'game-config', data: { config: { ...config, crews: { ...config.crews, super: { ...config.crews.super, firstEntry: 10, firstTarget: 1 } } } }, overrideAccess: true })
  clearGameCache()
  ;[alice, bob, carol] = await Promise.all([player('Alice'), player('Bob'), player('Carol')])
  const made = await post(alice, 'crew/create', { name: 'Harbour Crew', joinMode: 'open' })
  crewId = made.json.crew.crew.id
  await post(bob, 'crew/join', { crewId })
  await post(carol, 'crew/join', { crewId })
  kickoffAt = superSchedule((await post(alice, 'crew/super')).json.current.week, config).kickoffAt
  week = (await post(alice, 'crew/super')).json.current.week
})

afterAll(async () => {
  await payload.updateGlobal({ slug: 'game-config', data: { config: { ...config } }, overrideAccess: true })
  clearGameCache()
})

describe('before kick-off', () => {
  it('shows the week\'s Super Computer and who is in', async () => {
    const view = (await post(alice, 'crew/super')).json as SuperView
    expect(view.current).toMatchObject({ mark: 1, markName: 'Mk I', entry: 10, target: 1, settled: false, canGo: true, myGo: null, claim: 'none', kickoffAt })
    expect(view.current.members).toHaveLength(3)
    expect(view.current.members.every(member => member.in && member.short === 0 && !member.late)).toBe(true)
    expect(view.previous).toBeNull()
  })

  it('gives each member one arcade go, scored by the server from the taps', async () => {
    const started = await post(alice, 'crew/super/start', {}, MONDAY + HOUR)
    expect(started.status, JSON.stringify(started.json)).toBe(200)
    const ticket = started.json.club.state.ticket as Ticket
    expect(ticket).toMatchObject({ kind: 'super' })
    // Recorded the moment it starts.
    expect(((await post(alice, 'crew/super', {}, MONDAY + HOUR)).json as SuperView).current.myGo).toEqual({ score: 0, max: 0, open: true })
    const taps = perfectTaps(ticket.cabinet!, ticket.seed, tuned(ticket))
    const finished = await post(alice, 'crew/super/finish', { taps, score: 99_999 }, MONDAY + HOUR + 60_000)
    expect(finished.status, JSON.stringify(finished.json)).toBe(200)
    expect(finished.json).toMatchObject({ counted: true, week })
    expect(finished.json.score).toBe(finished.json.max)
    expect(finished.json.score).toBeLessThan(99_999)
    const view = (await post(alice, 'crew/super', {}, MONDAY + 2 * HOUR)).json as SuperView
    expect(view.current.myGo).toEqual({ score: finished.json.score, max: finished.json.max })
    expect(view.current.canGo).toBe(false)
    expect(codeOf(await post(alice, 'crew/super/start', {}, MONDAY + 3 * HOUR))).toBe('super-played')
  })

  it('is one go: started again it is the same ticket, and played long after it began it counts 0', async () => {
    const started = (await post(bob, 'crew/super/start', {}, MONDAY + HOUR)).json.club.state.ticket as Ticket
    // The app closed mid-go: starting again plays on with the same ticket, not a fresh try.
    const again = await post(bob, 'crew/super/start', {}, MONDAY + HOUR + 20_000)
    expect(again.status, JSON.stringify(again.json)).toBe(200)
    expect(again.json.club.state.ticket).toEqual(started)
    // Watched, quit, replayed knowing the pattern: it ends long after the go began.
    const taps = perfectTaps(started.cabinet!, started.seed, tuned(started))
    const late = await post(bob, 'crew/super/finish', { taps }, MONDAY + HOUR + 6 * 60_000)
    expect(late.json).toMatchObject({ counted: false, go: { held: 'late' } })
    expect(((await post(bob, 'crew/super', {}, MONDAY + 2 * HOUR)).json as SuperView).current.myGo).toMatchObject({ held: 'late' })
    expect(codeOf(await post(bob, 'crew/super/start', {}, MONDAY + 2 * HOUR))).toBe('super-played')
  })

  it('counts a go begun before kick-off and finished after, and settles a few minutes later', async () => {
    const started = (await post(carol, 'crew/super/start', {}, kickoffAt - 30_000)).json.club.state.ticket as Ticket
    const finished = await post(carol, 'crew/super/finish', { taps: perfectTaps(started.cabinet!, started.seed, tuned(started)) }, kickoffAt + 30_000)
    expect(finished.json).toMatchObject({ counted: true })
    const playing = (await post(carol, 'crew/super', {}, kickoffAt + 2 * 60_000)).json as SuperView
    expect(playing.current).toMatchObject({ settled: false, canGo: false, settlesAt: superSchedule(week, config).settlesAt })
  })

  it('leaves out a member who joins after the Friday deadline', async () => {
    dave = await player('Dave')
    const friday = kickoffAt - 7 * HOUR
    await post(dave, 'crew/join', { crewId }, friday)
    const view = (await post(dave, 'crew/super', {}, friday)).json as SuperView
    expect(view.current.members.find(member => member.self)).toMatchObject({ late: true, in: false })
    expect(view.current.canGo).toBe(false)
    expect(codeOf(await post(dave, 'crew/super/start', {}, friday))).toBe('super-late')
  })

  it('is the crew\'s alone', async () => {
    const outsider = await guest()
    const list = await outsider.get('/api/super-games')
    expect(list.status === 403 || list.json.docs.length === 0).toBe(true)
    expect((await bob.get('/api/super-games')).json.docs).toHaveLength(1)
    const id = (await bob.get('/api/super-games')).json.docs[0].id
    expect((await bob.patch(`/api/super-games/${id}`, { points: 9999, beaten: true })).status).toBeGreaterThanOrEqual(403)
    expect(codeOf(await post(outsider, 'crew/super'))).toBe('crew-none')
  })
})

describe('at kick-off', () => {
  let lines: SuperLine[]

  it('settles the week from the line-ups in force at kick-off, whoever looks first', async () => {
    // Bob changes his formation ten minutes after kick-off, before anyone has looked: it must not count.
    const before = (await payload.find({ collection: 'lineup-snapshots', where: { owner: { equals: bob.user!.id } }, sort: '-at', limit: 1, overrideAccess: true })).docs[0]
    const club = (await post(bob, 'game/sync', {}, kickoffAt + 5 * 60_000)).json
    await post(bob, 'game/lineup', { formation: club.club.state.formation === '3-1' ? '1-1-2' : '3-1', lineup: club.club.state.lineup }, kickoffAt + 10 * 60_000)
    const view = (await post(carol, 'crew/super', {}, kickoffAt + 30 * 60_000)).json as SuperView
    expect(view.current.settled).toBe(true)
    lines = view.current.lines!
    expect(lines.map(line => line.clubName).sort()).toEqual(['Alice Town', 'Bob Town', 'Carol Town', 'Dave Town'])
    expect(lines.find(line => line.clubName === 'Dave Town')).toMatchObject({ qualified: false, miss: 'late' })
    expect(lines.filter(line => line.qualified)).toHaveLength(3)
    expect(lines.find(line => line.clubName === 'Bob Town')!.lineupScore).toBeCloseTo(before.score, 0)
    expect(view.current.points).toBe(lines.reduce((sum, line) => sum + line.points, 0))
    expect(view.current.beaten).toBe(true)
    // Alice's go and Carol's (begun before kick-off) counted; Bob's, played long after it began, did not.
    expect(lines.find(line => line.clubName === 'Alice Town')!.arcadeShare).toBe(1)
    expect(lines.find(line => line.clubName === 'Carol Town')!.arcadeShare).toBe(1)
    expect(lines.find(line => line.clubName === 'Bob Town')!.arcadeShare).toBe(0)
  })

  it('gives the same result to everyone, and no more goes', async () => {
    const again = (await post(alice, 'crew/super', {}, kickoffAt + HOUR)).json as SuperView
    expect(again.current.lines).toEqual(lines)
    expect(codeOf(await post(bob, 'crew/super/start', {}, kickoffAt + HOUR))).toBe('super-played')
  })

  it('pays the chest once, to the members who played', async () => {
    const coins = async (session: Session) => (await post(session, 'game/sync', {}, kickoffAt + 2 * HOUR)).json.club.state.coins as number
    const before = await coins(bob)
    const claimed = await post(bob, 'crew/super/claim', { week }, kickoffAt + 2 * HOUR)
    expect(claimed.status, JSON.stringify(claimed.json)).toBe(200)
    expect(claimed.json.club.state.coins).toBe(before + claimed.json.rewards.find((reward: { kind: string }) => reward.kind === 'coins').amount)
    expect(codeOf(await post(bob, 'crew/super/claim', { week }, kickoffAt + 3 * HOUR))).toBe('super-claimed')
    expect(codeOf(await post(dave, 'crew/super/claim', { week }, kickoffAt + 3 * HOUR))).toBe('super-no-chest')
    // A week that is not a whole number is refused before anything is looked up, as the Clash and All-Comers claims do.
    for (const bad of ['soon', 1.5, undefined]) {
      const refused = await post(dave, 'crew/super/claim', { week: bad }, kickoffAt + 3 * HOUR)
      expect(refused.status).toBe(400)
      expect(refused.json.errors[0].message).toBe('Send week: the Super Computer week the chest is for.')
    }
    expect(((await post(bob, 'crew/super', {}, kickoffAt + 3 * HOUR)).json as SuperView).current.claim).toBe('claimed')
    expect(((await post(alice, 'crew/super', {}, kickoffAt + 3 * HOUR)).json as SuperView).current.claim).toBe('ready')
  })
})

describe('the next week', () => {
  it('brings the next Mark, with last week\'s result and chest still there', async () => {
    const nextMonday = kickoffAt + 2 * DAY
    const view = (await post(alice, 'crew/super', {}, nextMonday)).json as SuperView
    expect(view.current).toMatchObject({ week: week + 1, mark: 2, markName: 'Mk II', settled: false, canGo: true })
    expect(view.previous).toMatchObject({ week, mark: 1, settled: true, beaten: true, claim: 'ready' })
    expect((await post(alice, 'crew/super/claim', { week }, nextMonday)).status).toBe(200)
  })

  it('settles a week nobody looked at until after it ended, before the next one starts', async () => {
    const [erin, finn, gus] = await Promise.all([player('Erin'), player('Finn'), player('Gus')])
    const made = await post(erin, 'crew/create', { name: 'Quiet Crew' }, MONDAY)
    await post(finn, 'crew/join', { crewId: made.json.crew.crew.id }, MONDAY)
    await post(gus, 'crew/join', { crewId: made.json.crew.crew.id }, MONDAY)
    await post(erin, 'crew/super', {}, MONDAY)
    // Nobody looks again until the Wednesday after: last week settles first, and this week is Mk II.
    const view = (await post(finn, 'crew/super', {}, kickoffAt + 4 * DAY)).json as SuperView
    expect(view.previous).toMatchObject({ week, settled: true, beaten: true })
    expect(view.current).toMatchObject({ week: week + 1, mark: 2 })
  })

  it('is settled by the daily job when nobody looks, while the line-ups at kick-off are still kept', async () => {
    const [hal, ida, jo] = await Promise.all([player('Hal'), player('Ida'), player('Jo')])
    const made = await post(hal, 'crew/create', { name: 'Sleepy Crew' }, MONDAY)
    const sleepy = Number(made.json.crew.crew.id)
    await post(ida, 'crew/join', { crewId: sleepy }, MONDAY)
    await post(jo, 'crew/join', { crewId: sleepy }, MONDAY)
    await post(hal, 'crew/super', {}, MONDAY)
    const { settlesAt } = superSchedule(week, config)
    expect((await superJob(payload, settlesAt - 60_000)).superSettled).toBe(0)
    const ran = await superJob(payload, settlesAt + HOUR)
    expect(ran.superSettled).toBeGreaterThanOrEqual(1)
    expect(ran.superLeft).toBe(0)
    const row = (await payload.find({ collection: 'super-games', where: { and: [{ crew: { equals: sleepy } }, { week: { equals: week } }] }, overrideAccess: true })).docs[0]
    expect(row).toMatchObject({ status: 'settled', beaten: true })
    expect((await payload.findByID({ collection: 'crews', id: sleepy, overrideAccess: true })).superMark).toBe(2)
  })
})
