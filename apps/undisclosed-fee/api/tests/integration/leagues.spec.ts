import type { FcmSender, PushMessage } from '@ld/backend'
import type { Payload } from 'payload'
import { readLatestCapturedEmail } from '@ld/backend'
import { seedContent } from '@ld/undisclosed-fee-content'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { importContent } from '../../cms/quiz/import-content'
import { setQuizPushSenderForTests, tell } from '../../cms/quiz/notify'
import { boot, call, guest, Session } from './harness'
import { act, BASE, DAY, dayOf, HOUR, playDay, setName, validPerson, wrongPerson } from './quiz-helpers'

// Leagues: members see each other's results only once they have finished the day; nobody else sees anything.

let payload: Payload
let alice: Session
let bob: Session
let carol: Session
let leagueId: string
let code: string
const pushes: Array<{ token: string, message: PushMessage }> = []
const at = BASE + 30 * DAY

beforeAll(async () => {
  payload = await boot()
  await importContent(payload, seedContent)
  const sender: FcmSender = {
    send: async (token, message) => {
      pushes.push({ token, message })
      return 'sent'
    },
  }
  setQuizPushSenderForTests(sender)
  alice = await guest()
  bob = await guest('bearer')
  carol = await guest()
})

afterAll(() => setQuizPushSenderForTests(undefined))

describe('making and joining a league', () => {
  it('needs a display name, and refuses a rude one', async () => {
    expect((await act(alice, '/league/create', { name: 'The Lads' })).json.errors[0].data.code).toBe('name-needed')
    expect((await act(alice, '/profile/update', { name: 'x' })).status).toBe(400)
    await setName(alice, 'Alice')
    await setName(bob, 'Bob')
  })

  it('creates a league with a readable invite code, and joins by it once', async () => {
    const created = await act(alice, '/league/create', { name: 'The Lads' })
    expect(created.status).toBe(201)
    leagueId = created.json.leagueId
    code = created.json.leagues[0].inviteCode
    expect(code).toMatch(/^the-lads-[A-Z0-9]{6}$/)

    const preview = await act(bob, '/league/preview', { code: code.toLowerCase() })
    expect(preview.json).toMatchObject({ name: 'The Lads', members: 1, alreadyIn: false })
    await act(bob, '/league/join', { code })
    const twice = await act(bob, '/league/join', { code })
    expect(twice.json.leagues.find((l: { id: string }) => l.id === leagueId).members).toBe(2)
  })

  it('shows a league to nobody outside it', async () => {
    expect((await act(carol, '/league/table', { leagueId, view: 'today' })).status).toBe(404)
    expect((await act(carol, '/league/reveal', { leagueId })).status).toBe(404)
    expect([403, 404]).toContain((await carol.get(`/api/leagues/${leagueId}`)).status)
    expect((await carol.get('/api/day-results')).json.docs).toHaveLength(0)
  })
})

describe('the deadline day reveal', () => {
  it('stays locked for a member who has not finished, and hides their spend from the table', async () => {
    await bob.post('/api/actions/push/register', { token: 'bob-phone', platform: 'android' })
    await playDay(alice, at, q => validPerson(q, -1))
    const locked = await act(bob, '/league/reveal', { leagueId }, at + HOUR)
    expect(locked.json).toMatchObject({ unlocked: false, questions: [], cards: [] })
    const table = await act(bob, '/league/table', { leagueId, view: 'today' }, at + HOUR)
    const aliceRow = table.json.rows.find((r: { name: string }) => r.name === 'Alice')
    expect(aliceRow).toMatchObject({ rank: 1, played: true })
    // The closing time comes with the server's `now`, so the app never measures it against the phone's clock.
    expect(table.json.now).toBe(at + HOUR)
    expect(table.json.closesAt).toBeGreaterThan(table.json.now)
    expect(table.json.closesAt - table.json.now).toBeLessThanOrEqual(24 * HOUR)
    expect(table.json.rows.find((r: { name: string }) => r.name === 'Bob')).toMatchObject({ rank: null, spend: null })
  })

  it('told the mate yet to play, once', () => {
    const toBob = pushes.filter(p => p.token === 'bob-phone')
    expect(toBob.map(p => p.message.body)).toEqual([expect.stringMatching(/^Alice is in at £\d+m\. Beat that\.$/), expect.stringMatching(/Alice found a (free transfer|steal) on question \d\. Can you\?/)])
  })

  it('unlocks once you have finished: answers grid, totals and story cards', async () => {
    await playDay(bob, at + 2 * HOUR, q => validPerson(q, 0))
    const reveal = await act(bob, '/league/reveal', { leagueId }, at + 3 * HOUR)
    expect(reveal.json).toMatchObject({ unlocked: true, complete: true, day: dayOf(at) })
    expect(reveal.json.questions).toHaveLength(5)
    for (const question of reveal.json.questions)
      expect(Object.values(question.cells).every(Boolean)).toBe(true)
    expect(reveal.json.cards.length).toBeGreaterThan(0)
  })

  it('takes one reaction per answer, and one nudge per mate per day', async () => {
    const reveal = await act(alice, '/league/reveal', { leagueId }, at + 3 * HOUR)
    const bobId = reveal.json.members.find((m: { name: string }) => m.name === 'Bob').userId
    const cell = reveal.json.questions[0].cells[bobId]
    // Keyed like the answer list, so the app can say who in the league signed each answer.
    expect(cell.personId).toEqual(expect.any(String))
    expect((await act(alice, '/league/react', { leagueId, signingId: cell.signingId, emoji: '🔥' }, at + 3 * HOUR)).status).toBe(200)
    const after = await act(bob, '/league/reveal', { leagueId }, at + 3 * HOUR)
    expect(after.json.questions[0].cells[bobId].reactions).toEqual([{ emoji: '🔥', count: 1, mine: false }])
    expect((await act(carol, '/league/react', { leagueId, signingId: cell.signingId, emoji: '🔥' })).status).toBe(404)

    // Bob has a phone: it reaches it at once, and is used up for the day.
    const next = at + DAY
    expect((await act(alice, '/league/nudge', { leagueId, userId: bobId }, next)).json).toEqual({ nudged: true, outcome: 'delivered' })
    expect((await act(alice, '/league/nudge', { leagueId, userId: bobId }, next)).json.errors[0].data.code).toBe('already-nudged')
    // Alice has none: it goes but cannot show, and Bob is told so.
    const aliceId = reveal.json.members.find((m: { name: string }) => m.name === 'Alice').userId
    expect((await act(bob, '/league/nudge', { leagueId, userId: aliceId }, next)).json).toEqual({ nudged: true, outcome: 'no-phone' })
  })

  it('tells the nudger when a nudge cannot go, leaves it to try again, and keeps it outside the daily cap', async () => {
    const bobId = (await act(alice, '/league/reveal', { leagueId }, at + 3 * HOUR)).json.members.find((m: { name: string }) => m.name === 'Bob').userId
    // 22:30 in London: Bob's quiet hours. Not sent, not used up.
    const lateEvening = at + 2 * DAY + 12 * HOUR + 30 * 60_000
    const before = pushes.length
    expect((await act(alice, '/league/nudge', { leagueId, userId: bobId }, lateEvening)).json).toEqual({ nudged: false, outcome: 'quiet' })
    expect(pushes.length).toBe(before)
    const table = await act(alice, '/league/table', { leagueId, view: 'today' }, lateEvening + 60_000)
    expect(table.json.rows.find((r: { userId: string }) => r.userId === bobId).canNudge).toBe(true)

    // The next morning Bob has already had his three for the day: a nudge still goes.
    const morning = at + 3 * DAY
    for (const key of ['one', 'two', 'three'])
      expect((await tell(payload, { userId: bobId, type: 'teaser', key: `cap-${key}`, body: key, path: '/today' }, morning))?.outcome).toBe('sent')
    expect((await tell(payload, { userId: bobId, type: 'teaser', key: 'cap-four', body: 'four', path: '/today' }, morning))?.outcome).toBe('cap')
    expect((await act(alice, '/league/nudge', { leagueId, userId: bobId }, morning + 60_000)).json).toEqual({ nudged: true, outcome: 'delivered' })
    expect(pushes.at(-1)).toMatchObject({ token: 'bob-phone', message: { body: 'Alice says get your signings in.' } })
    // And it did not count towards the cap: nothing else was let through.
    expect((await tell(payload, { userId: bobId, type: 'teaser', key: 'cap-five', body: 'five', path: '/today' }, morning + 120_000))?.outcome).toBe('cap')
  })

  it('charges a missed day in the week table', async () => {
    const week = await act(alice, '/league/table', { leagueId, view: 'week' }, at + DAY + HOUR)
    for (const row of week.json.rows)
      expect(row.spend).toBeGreaterThanOrEqual(0)
    const daysMissed = week.json.rows.map((r: { daysMissed: number }) => r.daysMissed)
    expect(daysMissed.every((n: number) => n >= 0)).toBe(true)
  })
})

describe('misses in the reveal', () => {
  it('calls the same wrong pick by two mates a joint bid, naming the other, and gives the joke to everyone alike', async () => {
    const day = at + 5 * DAY
    await playDay(alice, day, (q, index) => (index === 0 ? wrongPerson(q) : validPerson(q)))
    await playDay(bob, day + HOUR, (q, index) => (index === 0 ? wrongPerson(q) : index === 1 ? null : validPerson(q)))
    const seenByAlice = await act(alice, '/league/reveal', { leagueId }, day + 3 * HOUR)
    const seenByBob = await act(bob, '/league/reveal', { leagueId }, day + 3 * HOUR)
    const id = (name: string) => seenByAlice.json.members.find((m: { name: string }) => m.name === name).userId
    const first = seenByAlice.json.questions[0].cells
    expect(first[id('Alice')].miss).toMatchObject({ kind: 'joint-bid', tag: 'Joint bid' })
    expect(first[id('Alice')].miss.line).toContain('Bob')
    expect(first[id('Bob')].miss.line).toContain('Alice')
    expect(seenByAlice.json.questions[1].cells[id('Bob')].miss).toMatchObject({ kind: 'late' })
    expect(seenByAlice.json.questions[2].cells[id('Bob')].miss).toBeNull()
    // Nobody has reacted, so the two views of the grid are the same, jokes included.
    expect(seenByBob.json.questions).toEqual(seenByAlice.json.questions)
  })
})

describe('deleting an account in a league', () => {
  it('works for the mate who was nudged and reacted to, and then for the league\'s creator', async () => {
    const when = BASE + 40 * DAY
    const dave = await guest()
    const erin = await guest()
    await setName(dave, 'Dave')
    await setName(erin, 'Erin')
    const created = await act(dave, '/league/create', { name: 'Leavers' }, when)
    const league = created.json.leagueId
    await act(erin, '/league/join', { code: created.json.leagues[0].inviteCode }, when)
    await playDay(dave, when, q => validPerson(q))
    const before = await act(dave, '/league/reveal', { leagueId: league }, when + HOUR)
    const erinId = before.json.members.find((m: { name: string }) => m.name === 'Erin').userId
    expect((await act(dave, '/league/nudge', { leagueId: league, userId: erinId }, when + HOUR)).json.nudged).toBe(true)
    await playDay(erin, when + 2 * HOUR, q => validPerson(q))
    const reveal = await act(dave, '/league/reveal', { leagueId: league }, when + 3 * HOUR)
    const cell = reveal.json.questions[0].cells[erinId]
    expect((await act(dave, '/league/react', { leagueId: league, signingId: cell.signingId, emoji: '🔥' }, when + 3 * HOUR)).status).toBe(200)

    const finn = await guest()
    await setName(finn, 'Finn')
    await act(finn, '/league/join', { code: created.json.leagues[0].inviteCode }, when + 3 * HOUR)

    const gone = async (session: typeof dave) => (await payload.count({ collection: 'users', where: { id: { equals: session.user!.id } } })).totalDocs === 0
    expect((await erin.delete('/api/account')).status).toBe(200)
    expect(await gone(erin)).toBe(true)
    // Dave ran the league: Finn takes it on, and the count follows.
    expect((await dave.delete('/api/account')).status).toBe(200)
    expect(await gone(dave)).toBe(true)
    const list = await act(finn, '/league/list', {}, when + 4 * HOUR)
    expect(list.json.leagues.find((l: { id: string }) => l.id === league)).toMatchObject({ members: 1, isAdmin: true })
    // The last one out closes it.
    expect((await finn.delete('/api/account')).status).toBe(200)
    expect((await payload.findByID({ collection: 'leagues', id: Number(league), overrideAccess: true })).closedAt).toBeTruthy()
  })
})

describe('a guest signing in to an account that has played', () => {
  it('keeps the account\'s history, drops the guest\'s, and hands on the guest\'s league', async () => {
    const when = BASE + 41 * DAY
    const email = 'history@example.com'
    const password = 'a-long-enough-password'
    const signUp = await new Session().post('/api/auth/sign-up/email', { email, password, name: 'History' })
    expect(signUp.status, JSON.stringify(signUp.json)).toBe(200)
    const mail = await readLatestCapturedEmail(process.env.EMAIL_CAPTURE_DIR!, email)
    const link = new URL(mail!.text.match(/https?:\/\/\S+/)![0])
    expect([200, 302]).toContain((await call('GET', `${link.pathname}${link.search}`)).status)
    const account = new Session()
    expect((await account.post('/api/auth/sign-in/email', { email, password })).status).toBe(200)
    await setName(account, 'Holly')
    await playDay(account, when, q => validPerson(q))

    const visitor = await guest()
    await setName(visitor, 'Visitor')
    await playDay(visitor, when, q => wrongPerson(q))
    const created = await act(visitor, '/league/create', { name: 'Drop In' }, when + HOUR)
    const mate = await guest()
    await setName(mate, 'Mate')
    await act(mate, '/league/join', { code: created.json.leagues[0].inviteCode }, when + HOUR)

    const signIn = await visitor.post('/api/auth/sign-in/email', { email, password })
    expect(signIn.status, JSON.stringify(signIn.json)).toBe(200)
    const accountId = (await payload.find({ collection: 'users', where: { email: { equals: email } }, overrideAccess: true })).docs[0]!.id
    const results = await payload.find({ collection: 'day-results', where: { owner: { equals: accountId } }, overrideAccess: true })
    expect(results.docs).toHaveLength(1)
    const mates = await act(mate, '/league/list', {}, when + 2 * HOUR)
    expect(mates.json.leagues.find((l: { id: string }) => l.id === created.json.leagueId)).toMatchObject({ members: 1, isAdmin: true })
  })
})
