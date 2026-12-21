import type { FcmSender, PushMessage } from '@ld/backend'
import type { AnswerResponse, NextResponse, PastDayEntry, Question } from '@ld/undisclosed-fee-core'
import type { Payload } from 'payload'
import { readLatestCapturedEmail } from '@ld/backend'
import { dayCloses, pastDeadline } from '@ld/undisclosed-fee-core'
import { edition, seedContent } from '@quiz-fixture'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { importContent } from '../../cms/quiz/import-content'
import { setQuizPushSenderForTests } from '../../cms/quiz/notify'
import { boot, call, guest, Session } from './harness'
import { act, DAY, dayOf, dayQuestions, HOUR, MINUTE, playDay, setName, validPerson, wrongPerson } from './quiz-helpers'

const DEFAULT_CONFIG = edition.config
/** Days before the seed's questions come round again: five for football and rugby, eight for motorsport. */
const CYCLE = seedContent.matchdays.length
/**
 * How a day whose questions have come round is refused. With a cycle longer than the past-day window (motorsport's
 * eight days against seven), the day has left the window first.
 */
const REPEATED = CYCLE <= DEFAULT_CONFIG.pastDays ? 'past-repeat' : 'past-not-open'

// Past days: a closed day played late counts for nothing. Nothing anyone else sees, and nothing of the player's own
// that counts, may change because of one.

/** Monday 11 January 2027, mid-morning. Winter, so UK time is UTC. */
const MON = Date.parse('2027-01-11T10:00:00Z')
const TUE = MON + DAY
const monday = dayOf(MON)
const code = (response: { json: any }) => response.json?.errors?.[0]?.data?.code

let payload: Payload
let alice: Session
let bob: Session
let carol: Session
let leagueId: string
const pushes: Array<{ token: string, message: PushMessage }> = []

/** Plays a past day from `at` (from question `from` on), each answer `secondsEach` after its question. */
async function playPast(session: Session, day: string, at: number, pick: (question: Question, index: number) => string | null, from = 0, secondsEach = 5) {
  const list = dayQuestions(Date.parse(`${day}T12:00:00Z`))
  const answers: AnswerResponse[] = []
  let clock = at
  for (let index = from; index < 5; index++) {
    const next = await act(session, '/quiz/past/next', { day }, clock)
    if (next.status !== 200)
      throw new Error(`past next failed: ${next.status} ${JSON.stringify(next.json)}`)
    const served = next.json as NextResponse
    clock += secondsEach * 1000
    const answer = await act(session, '/quiz/past/answer', { day: served.day, index: served.question.index, personId: pick(list[index]!, index) }, clock)
    if (answer.status !== 200)
      throw new Error(`past answer failed: ${answer.status} ${JSON.stringify(answer.json)}`)
    answers.push(answer.json as AnswerResponse)
    clock += 1000
  }
  return { answers, end: clock }
}

const pastList = async (session: Session, at: number) => (await act(session, '/quiz/past/list', {}, at)).json.days as PastDayEntry[]
const owned = (collection: 'day-results' | 'signings' | 'past-plays', session: Session) => payload.count({ collection, where: { owner: { equals: session.user!.id } }, overrideAccess: true }).then(found => found.totalDocs)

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
  await setName(alice, 'Alice')
  await setName(bob, 'Bob')
  const created = await act(alice, '/league/create', { name: 'The Lads' }, MON)
  leagueId = created.json.leagueId
  await act(bob, '/league/join', { code: created.json.leagues[0].inviteCode }, MON)
  await bob.post('/api/actions/push/register', { token: 'bob-phone', platform: 'android' })
  await alice.post('/api/actions/push/register', { token: 'alice-phone', platform: 'ios' })
  // Bob and Carol play Monday for real. Alice misses it.
  await playDay(bob, MON, q => validPerson(q))
  await playDay(carol, MON + HOUR, q => wrongPerson(q))
})

afterAll(() => setQuizPushSenderForTests(undefined))

describe('playing a missed day late', () => {
  const at = TUE + 2 * HOUR
  /** Everything that must not move, read at one fixed moment so the two readings can be compared whole. */
  const everythingThatCounts = async () => ({
    week: (await act(alice, '/league/table', { leagueId, view: 'week' }, at)).json,
    today: (await act(alice, '/league/table', { leagueId, view: 'today' }, at)).json,
    bobsWeek: (await act(bob, '/league/table', { leagueId, view: 'week' }, at)).json,
    alicesProfile: (await act(alice, '/profile/get', {}, at)).json,
    alicesToday: (await act(alice, '/quiz/today', {}, at)).json,
    alicesProfileRow: (await payload.find({ collection: 'profiles', where: { owner: { equals: alice.user!.id } }, overrideAccess: true, depth: 0 })).docs,
    bobsSummary: (await act(bob, '/quiz/summary', { day: monday }, at)).json,
    bobsAnswers: (await act(bob, '/quiz/answers', { day: monday, index: 0 }, at)).json,
    bobsReveal: (await act(bob, '/league/reveal', { leagueId, day: monday }, at)).json,
    leagues: (await act(bob, '/league/list', {}, at)).json,
  })

  it('offers the days before today that have not come round again, newest first', async () => {
    const days = await pastList(alice, TUE + HOUR)
    // The seed repeats every CYCLE days: the day CYCLE back has today's five, so CYCLE - 1 days are left.
    expect(days.map(entry => entry.day)).toEqual(Array.from({ length: CYCLE - 1 }, (_, i) => dayOf(TUE - (i + 1) * DAY)))
    expect(days.every(entry => entry.status === 'open' && entry.totalSpend === null)).toBe(true)
    expect((await pastList(bob, TUE + HOUR))[0]).toEqual({ day: monday, status: 'played', totalSpend: expect.any(Number) })
  })

  it('changes no table, profile, percentage, count, story or reveal, and sends no push', async () => {
    const before = await everythingThatCounts()
    const sent = pushes.length
    expect(before.bobsSummary.percentBeaten).toBe(100)

    const { answers } = await playPast(alice, monday, TUE + HOUR, q => validPerson(q, -1))
    expect(answers.at(-1)!.finished).toBe(true)
    const summary = await act(alice, '/quiz/past/summary', { day: monday }, at)
    expect(summary.json).toMatchObject({ day: monday, finished: true, totalSpend: answers.reduce((sum, a) => sum + a.signing.fee, 0), panicBuys: 0 })
    // Compared with the two who played it for real: cheaper than Carol's panic buys, at least.
    expect(summary.json.percentBeaten).toBeGreaterThanOrEqual(50)
    expect(summary.json.signings).toHaveLength(5)

    expect(await everythingThatCounts()).toEqual(before)
    expect(pushes.length).toBe(sent)
    expect(await owned('day-results', alice)).toBe(0)
    expect(await owned('signings', alice)).toBe(0)
    expect(await owned('past-plays', alice)).toBe(1)

    // Monday is still a missed day for Alice, at the missed-day fee, and she has still to play today.
    const mine = before.week.rows.find((row: { isMe: boolean }) => row.isMe)
    expect(mine).toMatchObject({ daysMissed: 1, spend: DEFAULT_CONFIG.missedDayFee })
    expect(before.alicesToday).toMatchObject({ status: 'not-started', signings: [] })
    expect(before.alicesProfile).toMatchObject({ daysPlayed: 0, averageSpend: null })
    expect(before.alicesProfileRow[0]!.usualPlayMinute ?? null).toBeNull()
    // In Bob's answers for Monday she is still yet to play.
    const her = before.bobsReveal.members.find((m: { name: string }) => m.name === 'Alice')
    expect(her).toMatchObject({ finished: false, totalSpend: null })
    expect(before.bobsReveal.questions.every((q: { cells: Record<string, unknown> }) => q.cells[her.userId] == null)).toBe(true)
  })

  it('does send a push when she plays today for real', async () => {
    const sent = pushes.length
    await playDay(alice, TUE + 3 * HOUR, q => validPerson(q))
    expect(pushes.length).toBeGreaterThan(sent)
    expect(pushes.at(-1)!.token).toBe('bob-phone')
  })

  it('lists the day as played late, and still as played for the two who played it', async () => {
    const days = await pastList(alice, at)
    expect(days[0]).toEqual({ day: monday, status: 'past-played', totalSpend: expect.any(Number) })
    expect((await act(alice, '/quiz/past/next', { day: monday }, at)).status).toBe(400)
    expect(code(await act(alice, '/quiz/past/next', { day: monday }, at))).toBe('past-finished')
  })

  it('marks her pick in the day\'s answers without adding to who signed what', async () => {
    const question = dayQuestions(MON)[0]!
    const hers = await act(alice, '/quiz/answers', { day: monday, index: 0 }, at)
    expect(hers.status).toBe(200)
    const answers = hers.json.answers as Array<{ personId: string, mine: boolean, pickedToday: number }>
    expect(answers.filter(a => a.mine).map(a => a.personId)).toEqual([validPerson(question, -1)])
    // Only Bob signed a valid answer to it for real.
    expect(answers.reduce((sum, a) => sum + a.pickedToday, 0)).toBe(1)
    expect(answers.find(a => a.personId === validPerson(question))!.pickedToday).toBe(1)
  })
})

describe('what cannot be played as a past day', () => {
  const at = TUE + 4 * HOUR

  it('refuses today, a made-up date, a day outside the list, and anything that is not a day', async () => {
    const dave = await guest()
    expect(code(await act(dave, '/quiz/past/next', { day: dayOf(TUE) }, at))).toBe('past-not-open')
    expect(code(await act(dave, '/quiz/past/next', { day: dayOf(TUE + DAY) }, at))).toBe('past-not-open')
    expect(code(await act(dave, '/quiz/past/next', { day: '2027-02-30' }, at))).toBe('past-not-open')
    expect(code(await act(dave, '/quiz/past/next', { day: dayOf(TUE - 8 * DAY) }, at))).toBe('past-not-open')
    expect(code(await act(dave, '/quiz/past/next', { day: 'yesterday' }, at))).toBe('bad-request')
    expect(code(await act(dave, '/quiz/past/next', {}, at))).toBe('bad-request')
    expect(code(await act(dave, '/quiz/past/summary', { day: 7 }, at))).toBe('bad-request')
    expect(await owned('past-plays', dave)).toBe(0)
  })

  it('refuses a day still in its grace after midnight', async () => {
    const dave = await guest()
    const midnight = dayCloses(monday)
    expect(code(await act(dave, '/quiz/past/next', { day: monday }, midnight + 5 * MINUTE))).toBe('past-not-open')
    expect((await pastList(dave, midnight + 5 * MINUTE)).map(entry => entry.day)).not.toContain(monday)
    expect((await act(dave, '/quiz/past/next', { day: monday }, midnight + 16 * MINUTE)).status).toBe(200)
  })

  it('refuses a day really played, even one abandoned after a question', async () => {
    expect(code(await act(bob, '/quiz/past/next', { day: monday }, at))).toBe('past-played')
    const erin = await guest()
    expect((await act(erin, '/quiz/next', {}, MON + 2 * HOUR)).status).toBe(200)
    expect(code(await act(erin, '/quiz/past/next', { day: monday }, at))).toBe('past-played')
    expect((await pastList(erin, at))[0]).toMatchObject({ day: monday, status: 'played' })
    expect(await owned('past-plays', erin)).toBe(0)
  })

  it('never offers or serves the day that has today\'s five', async () => {
    const dave = await guest()
    const cycleBack = dayOf(TUE - CYCLE * DAY)
    expect(dayQuestions(TUE - CYCLE * DAY).map(q => q.id)).toEqual(dayQuestions(TUE).map(q => q.id))
    expect((await pastList(dave, at)).map(entry => entry.day)).not.toContain(cycleBack)
    expect(code(await act(dave, '/quiz/past/next', { day: cycleBack }, at))).toBe(REPEATED)
    // Nor a day whose five are already in the list under a newer day.
    expect(code(await act(dave, '/quiz/past/next', { day: dayOf(TUE - (CYCLE + 1) * DAY) }, at))).toBe(REPEATED)
    expect(await owned('past-plays', dave)).toBe(0)
  })

  it('needs a person on file, and a question that has been asked', async () => {
    const dave = await guest()
    expect((await act(dave, '/quiz/past/answer', { day: monday, index: 0, personId: null }, at)).status).toBe(404)
    await act(dave, '/quiz/past/next', { day: monday }, at)
    expect(code(await act(dave, '/quiz/past/answer', { day: monday, index: 0, personId: 'not-a-person' }, at + 1000))).toBe('unknown-person')
    expect(code(await act(dave, '/quiz/past/answer', { day: monday, index: 3, personId: null }, at + 1000))).toBe('not-served')
    expect(code(await act(dave, '/quiz/past/answer', { day: monday, index: '0', personId: null }, at + 1000))).toBe('bad-answer')
  })

  it('takes a skip as the intern\'s signing, the same as the daily five', async () => {
    const ian = await guest()
    await act(ian, '/quiz/past/next', { day: monday }, at)
    expect(code(await act(ian, '/quiz/past/answer', { day: monday, index: 0, personId: null, skipped: false }, at + 1000))).toBe('bad-answer')
    const skipped = await act(ian, '/quiz/past/answer', { day: monday, index: 0, personId: null, skipped: true }, at + 2000)
    expect(skipped.json.signing).toMatchObject({ panic: 'skip', fee: DEFAULT_CONFIG.panicFee, person: null, miss: { kind: 'intern' } })
    // Kept with the past play, where it reads back as a skip.
    const summary = await act(ian, '/quiz/past/summary', { day: monday }, at + 3000)
    expect(summary.json.signings[0]).toMatchObject({ panic: 'skip', miss: { kind: 'intern' } })
    expect(await owned('signings', ian)).toBe(0)
  })
})

describe('the answers of a past day', () => {
  it('stay locked until its five are finished, and never show in a question', async () => {
    const fay = await guest()
    const at = TUE + 5 * HOUR
    const list = dayQuestions(MON)
    // Not played at all: nothing to ask about.
    expect((await act(fay, '/quiz/answers', { day: monday, index: 0 }, at)).status).toBe(400)
    const first = await act(fay, '/quiz/past/next', { day: monday }, at)
    expect(first.json.question).toMatchObject({ index: 0, prompt: list[0]!.prompt, servedAt: at, endsAt: at + DEFAULT_CONFIG.answerSeconds * 1000 })
    for (const answer of list[0]!.answers)
      expect(JSON.stringify(first.json)).not.toContain(`"${answer.person}"`)
    const locked = await act(fay, '/quiz/answers', { day: monday, index: 0 }, at + 1000)
    expect(locked.status).toBe(403)
    expect(code(locked)).toBe('locked')
    expect(JSON.stringify(locked.json)).not.toContain(list[0]!.answers[0]!.person)
    const signed = await act(fay, '/quiz/past/answer', { day: monday, index: 0, personId: validPerson(list[0]!) }, at + 5000)
    expect(signed.json).toMatchObject({ finished: false, signing: { panic: null, index: 0 } })
    expect((await act(fay, '/quiz/answers', { day: monday, index: 0 }, at + 6000)).status).toBe(403)

    await playPast(fay, monday, at + 10_000, q => validPerson(q), 1)
    const open = await act(fay, '/quiz/answers', { day: monday, index: 1 }, at + HOUR)
    expect(open.status).toBe(200)
    expect(open.json.answers).toHaveLength(list[1]!.answers.length)
  })

  it('wait for today\'s five when the questions have come round again', async () => {
    const gus = await guest()
    // CYCLE - 1 days back on Tuesday is CYCLE days back on Wednesday: the same five as Wednesday's.
    const day = dayOf(TUE - (CYCLE - 1) * DAY)
    await playPast(gus, day, TUE + 6 * HOUR, q => validPerson(q))
    expect((await act(gus, '/quiz/answers', { day, index: 0 }, TUE + 7 * HOUR)).status).toBe(200)
    const wednesday = TUE + DAY
    expect(dayQuestions(wednesday).map(q => q.id)).toEqual(dayQuestions(TUE - (CYCLE - 1) * DAY).map(q => q.id))
    const shut = await act(gus, '/quiz/answers', { day, index: 0 }, wednesday)
    expect(shut.status).toBe(403)
    expect(JSON.stringify(shut.json)).not.toContain(dayQuestions(wednesday)[0]!.answers[0]!.person)
    await playDay(gus, wednesday + HOUR, q => validPerson(q))
    expect((await act(gus, '/quiz/answers', { day, index: 0 }, wednesday + 2 * HOUR)).status).toBe(200)
  })
})

describe('the clock on a past day', () => {
  let hal: Session
  const at = TUE + 8 * HOUR

  it('times out a question left open, and serves the open one again rather than a new one', async () => {
    hal = await guest()
    const first = await act(hal, '/quiz/past/next', { day: monday }, at)
    const again = await act(hal, '/quiz/past/next', { day: monday }, at + 10_000)
    expect(again.json.question).toEqual(first.json.question)
    // Too late: a panic buy, whoever was picked.
    const late = await act(hal, '/quiz/past/answer', { day: monday, index: 0, personId: validPerson(dayQuestions(MON)[0]!) }, at + 34_000)
    expect(late.json.signing).toMatchObject({ band: 'panic', fee: DEFAULT_CONFIG.panicFee, panic: 'timeout' })
    // Left open and walked away from: timed out by the next call.
    await act(hal, '/quiz/past/next', { day: monday }, at + MINUTE)
    const third = await act(hal, '/quiz/past/next', { day: monday }, at + 3 * MINUTE)
    expect(third.json.question.index).toBe(2)
    const signed = await act(hal, '/quiz/past/answer', { day: monday, index: 2, personId: validPerson(dayQuestions(MON)[2]!) }, at + 3 * MINUTE + 5000)
    expect(signed.json).toMatchObject({ finished: false, signing: { panic: null }, totalSpend: 2 * DEFAULT_CONFIG.panicFee + signed.json.signing.fee })
    // A signing never changes once made.
    const twice = await act(hal, '/quiz/past/answer', { day: monday, index: 0, personId: validPerson(dayQuestions(MON)[0]!) }, at + 4 * MINUTE)
    expect(twice.json.signing).toMatchObject({ band: 'panic', panic: 'timeout' })
  })

  it('can be picked up another day, while the day is still in the list', async () => {
    const thursday = MON + 3 * DAY
    const days = await pastList(hal, thursday)
    expect(days.find(entry => entry.day === monday)).toMatchObject({ status: 'started', totalSpend: expect.any(Number) })
    const next = await act(hal, '/quiz/past/next', { day: monday }, thursday)
    expect(next.json.question).toMatchObject({ index: 3, servedAt: thursday })
    await act(hal, '/quiz/past/answer', { day: monday, index: 3, personId: validPerson(dayQuestions(MON)[3]!) }, thursday + 5000)
  })

  it('is not served once its questions have come round again', async () => {
    const comeRound = MON + CYCLE * DAY
    // A started day that has left the window is finished with panic buys (the next test) rather than refused.
    expect(code(await act(hal, '/quiz/past/next', { day: monday }, comeRound))).toBe(REPEATED === 'past-repeat' ? 'past-repeat' : 'past-finished')
    expect((await pastList(hal, comeRound)).map(entry => entry.day)).not.toContain(monday)
  })

  it('ends in panic buys for what is left once the day has gone from the list', async () => {
    const gone = pastDeadline(monday, DEFAULT_CONFIG) + MINUTE
    expect((await pastList(hal, gone)).map(entry => entry.day)).not.toContain(monday)
    const summary = await act(hal, '/quiz/past/summary', { day: monday }, gone)
    expect(summary.json).toMatchObject({ finished: true, panicBuys: 3 })
    expect(summary.json.signings).toHaveLength(5)
    expect(summary.json.signings[4]).toMatchObject({ band: 'panic', panic: 'timeout' })
    expect(code(await act(hal, '/quiz/past/next', { day: monday }, gone))).toBe('past-finished')
    // A day that left the list unstarted cannot be started.
    const ida = await guest()
    expect(code(await act(ida, '/quiz/past/next', { day: monday }, gone))).toBe('past-not-open')
  })
})

describe('a past play belongs to its player', () => {
  it('cannot be read, answered or written by anyone else, or written directly at all', async () => {
    const hers = (await alice.get('/api/past-plays')).json.docs
    expect(hers).toHaveLength(1)
    expect((await carol.get('/api/past-plays')).json.docs).toHaveLength(0)
    expect([403, 404]).toContain((await carol.get(`/api/past-plays/${hers[0].id}`)).status)
    expect((await call('GET', '/api/past-plays')).json?.docs ?? []).toHaveLength(0)
    expect((await act(carol, '/quiz/past/summary', { day: monday }, TUE + 9 * HOUR)).status).toBe(404)
    expect((await act(carol, '/quiz/past/answer', { day: monday, index: 0, personId: null }, TUE + 9 * HOUR)).status).toBe(404)
    expect((await call('POST', '/api/quiz/past/list', { body: {} })).status).toBe(401)
    expect((await call('POST', '/api/quiz/past/next', { body: { day: monday }, headers: { 'idempotency-key': 'nobody' } })).status).toBe(401)
    expect([403, 404, 405]).toContain((await alice.patch(`/api/past-plays/${hers[0].id}`, { totalSpend: 0, finished: false })).status)
    expect([403, 404, 405]).toContain((await alice.post('/api/past-plays', { day: dayOf(MON - DAY), questionIds: [], startedAt: new Date(TUE).toISOString() })).status)
    expect([403, 404, 405]).toContain((await carol.delete(`/api/past-plays/${hers[0].id}`)).status)
    expect(await owned('past-plays', alice)).toBe(1)
  })

  it('is in her export, and goes with her account', async () => {
    const exported = await alice.get('/api/account/export')
    expect(exported.status).toBe(200)
    expect(exported.json.data['past-plays']).toHaveLength(1)
    expect(exported.json.data['past-plays'][0]).toMatchObject({ day: monday, finished: true })
    const id = alice.user!.id
    expect((await alice.delete('/api/account')).status).toBe(200)
    expect((await payload.count({ collection: 'past-plays', where: { owner: { equals: id } }, overrideAccess: true })).totalDocs).toBe(0)
    expect((await payload.count({ collection: 'past-plays', overrideAccess: true })).totalDocs).toBeGreaterThan(0)
  })
})

describe('a guest signing in to an account that played the same past day', () => {
  it('still signs in: the account keeps its own, and the guest\'s other past days move over', async () => {
    const email = 'late@example.com'
    const password = 'a-long-enough-password'
    const signUp = await new Session().post('/api/auth/sign-up/email', { email, password, name: 'Late' })
    expect(signUp.status, JSON.stringify(signUp.json)).toBe(200)
    const mail = await readLatestCapturedEmail(process.env.EMAIL_CAPTURE_DIR!, email)
    const link = new URL(mail!.text.match(/https?:\/\/\S+/)![0])
    expect([200, 302]).toContain((await call('GET', `${link.pathname}${link.search}`)).status)
    const account = new Session()
    expect((await account.post('/api/auth/sign-in/email', { email, password })).status).toBe(200)
    const kept = await playPast(account, monday, TUE + HOUR, q => validPerson(q))

    const visitor = await guest()
    await playPast(visitor, monday, TUE + 2 * HOUR, q => wrongPerson(q))
    const sunday = dayOf(MON - DAY)
    await playPast(visitor, sunday, TUE + 3 * HOUR, q => wrongPerson(q))

    const signIn = await visitor.post('/api/auth/sign-in/email', { email, password })
    expect(signIn.status, JSON.stringify(signIn.json)).toBe(200)
    const accountId = (await payload.find({ collection: 'users', where: { email: { equals: email } }, overrideAccess: true })).docs[0]!.id
    const plays = await payload.find({ collection: 'past-plays', where: { owner: { equals: accountId } }, overrideAccess: true, depth: 0, sort: '-day' })
    expect(plays.docs.map(doc => doc.day)).toEqual([monday, sunday])
    expect(plays.docs[0]!.totalSpend).toBe(kept.answers.at(-1)!.totalSpend)
    expect(plays.docs[1]!.totalSpend).toBe(5 * DEFAULT_CONFIG.panicFee)
    // Nothing of the guest's is left behind.
    expect((await payload.count({ collection: 'past-plays', where: { owner: { equals: visitor.user!.id } }, overrideAccess: true })).totalDocs).toBe(0)
  })
})
