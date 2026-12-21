import type { Payload } from 'payload'
import type { Session } from './harness'
import { feeForShare } from '@ld/undisclosed-fee-core'
import { edition, seedContent } from '@quiz-fixture'
import { beforeAll, describe, expect, it } from 'vitest'
import { importContent } from '../../cms/quiz/import-content'
import { boot, call, guest } from './harness'
import { act, BASE, DAY, dayOf, dayQuestions, HOUR, MINUTE, playDay, questions, validPerson, wrongPerson } from './quiz-helpers'

const DEFAULT_CONFIG = edition.config

// The daily five on the server: answers never leave it, the clock is its own, and a fee is fixed when signed.

let payload: Payload
let alice: Session
let bob: Session

beforeAll(async () => {
  payload = await boot()
  await importContent(payload, seedContent)
  alice = await guest()
  bob = await guest('bearer')
})

describe('answers stay on the server', () => {
  it('lets nobody but an admin read questions or matchdays, while people are public', async () => {
    expect((await alice.get('/api/questions')).status).toBe(403)
    expect((await alice.get('/api/matchdays')).status).toBe(403)
    expect((await call('GET', '/api/questions')).status).toBe(403)
    const pool = await alice.get('/api/people?limit=5')
    expect(pool.status).toBe(200)
    expect(pool.json.docs).toHaveLength(5)
  })

  it('serves a question with no answers in it', async () => {
    const at = BASE + 7 * DAY
    const next = await act(alice, '/quiz/next', {}, at)
    expect(next.status).toBe(200)
    expect(next.json.day).toBe(dayOf(at))
    const question = dayQuestions(at)[0]!
    expect(next.json.question.prompt).toBe(question.prompt)
    const text = JSON.stringify(next.json)
    for (const answer of question.answers)
      expect(text).not.toContain(`"${answer.person}"`)
    const today = await act(alice, '/quiz/today', {}, at + 1000)
    expect(JSON.stringify(today.json)).not.toContain(question.answers[0]!.person)
  })
})

describe('playing a day', () => {
  const at = BASE

  it('signs a valid answer at its band, a wrong one and a late one as panic buys', async () => {
    const list = dayQuestions(at)
    const day = dayOf(at)

    const first = await act(bob, '/quiz/next', {}, at)
    const common = validPerson(list[0]!, 0)
    const signed = await act(bob, '/quiz/answer', { day, index: 0, personId: common }, at + 5000)
    const share = list[0]!.answers.find(a => a.person === common)!.share
    expect(first.json.question.endsAt).toBe(at + DEFAULT_CONFIG.answerSeconds * 1000)
    expect(signed.json.signing).toMatchObject({ band: feeForShare(share, DEFAULT_CONFIG).band, fee: feeForShare(share, DEFAULT_CONFIG).fee, panic: null })

    await act(bob, '/quiz/next', {}, at + 10_000)
    const wrong = await act(bob, '/quiz/answer', { day, index: 1, personId: wrongPerson(list[1]!) }, at + 15_000)
    expect(wrong.json.signing).toMatchObject({ band: 'panic', fee: 50, panic: 'wrong' })

    await act(bob, '/quiz/next', {}, at + 20_000)
    const late = await act(bob, '/quiz/answer', { day, index: 2, personId: validPerson(list[2]!) }, at + 20_000 + 34_000)
    expect(late.json.signing).toMatchObject({ band: 'panic', panic: 'timeout' })
  })

  it('never changes a signing once made, and serves the open question again rather than a new one', async () => {
    const day = dayOf(at)
    const again = await act(bob, '/quiz/answer', { day, index: 1, personId: validPerson(dayQuestions(at)[1]!) }, at + 60_000)
    expect(again.json.signing).toMatchObject({ band: 'panic', panic: 'wrong' })
    const open = await act(bob, '/quiz/next', {}, at + 70_000)
    const reopened = await act(bob, '/quiz/next', {}, at + 80_000)
    expect(reopened.json.question.index).toBe(open.json.question.index)
    expect(reopened.json.question.servedAt).toBe(open.json.question.servedAt)
  })

  it('refuses a person not on file and a question not yet asked', async () => {
    const day = dayOf(at)
    expect((await act(bob, '/quiz/answer', { day, index: 3, personId: 'not-a-person' }, at + 81_000)).json.errors[0].data.code).toBe('unknown-person')
    expect((await act(bob, '/quiz/answer', { day, index: 4, personId: null }, at + 81_000)).json.errors[0].data.code).toBe('not-served')
  })

  it('adds up the day and says how it compares', async () => {
    const { answers } = await playDay(alice, at, (question, index) => (index % 2 ? validPerson(question, -1) : validPerson(question, 0)))
    expect(answers.at(-1)!.finished).toBe(true)
    const expected = answers.reduce((sum, a) => sum + a.signing.fee, 0)
    const summary = await act(alice, '/quiz/summary', {}, at + HOUR)
    expect(summary.json).toMatchObject({ finished: true, totalSpend: expected, day: dayOf(at) })
    expect((await act(alice, '/quiz/next', {}, at + HOUR)).json.errors[0].data.code).toBe('day-finished')
  })

  it('keeps every answer locked until you have finished, then lists them all, cheapest first, with yours marked', async () => {
    const carol = await guest()
    const locked = await act(carol, '/quiz/answers', { day: dayOf(at), index: 0 }, at + HOUR)
    expect(locked.status).toBe(403)
    expect(JSON.stringify(locked.json)).not.toContain(dayQuestions(at)[1]!.answers[0]!.person)
    // Bob started the day but has not finished it: still locked.
    expect((await act(bob, '/quiz/answers', { day: dayOf(at), index: 1 }, at + HOUR)).status).toBe(403)

    const question = dayQuestions(at)[1]!
    const open = await act(alice, '/quiz/answers', { day: dayOf(at), index: 1 }, at + HOUR)
    expect(open.status).toBe(200)
    const answers = open.json.answers as Array<{ personId: string, fee: number, mine: boolean, pickedToday: number }>
    expect(answers).toHaveLength(question.answers.length)
    expect(answers.map(a => a.fee)).toEqual([...answers.map(a => a.fee)].sort((a, b) => a - b))
    // Alice signed the last listed valid answer to question 2 (index 1).
    const signed = validPerson(question, -1)
    expect(answers.filter(a => a.mine).map(a => a.personId)).toEqual([signed])
    expect(answers.find(a => a.personId === signed)!.pickedToday).toBeGreaterThanOrEqual(1)
  })

  it('opens the answers to a player who never finished, once the day has closed', async () => {
    const late = await act(bob, '/quiz/answers', { day: dayOf(at), index: 1 }, at + 2 * DAY)
    expect(late.status).toBe(200)
    expect(late.json.answers).toHaveLength(dayQuestions(at)[1]!.answers.length)
  })
})

describe('the £50m misses', () => {
  const people = new Map(seedContent.people.map(person => [person.id, person]))
  // A day where question 1 can be missed with a valid answer to a later question of the right kind.
  const found = Array.from({ length: 20 }, (_, n) => BASE + (10 + n) * DAY).flatMap((at) => {
    const list = dayQuestions(at)
    const first = list[0]!
    for (let later = 1; later < list.length; later++) {
      const answer = list[later]!.answers.find(a => !first.answers.some(b => b.person === a.person) && (first.answerType === 'any' || people.get(a.person)?.kind === first.answerType))
      if (answer)
        return [{ at, later, person: answer.person }]
    }
    return []
  })[0]!

  it('names the kind of miss, and never a question still to come', async () => {
    expect(found).toBeDefined()
    const dan = await guest()
    const { answers } = await playDay(dan, found.at, (question, index) => (index === 0 ? found.person : index === 1 ? null : validPerson(question)))
    // On the night: question 1's miss cannot point at a question Dan has not played yet.
    const stamp = answers[0]!.signing.miss!
    expect(stamp.kind).not.toBe('wrong-question')
    expect(stamp.line).not.toMatch(/question \d/)
    expect(answers[1]!.signing.miss).toMatchObject({ kind: 'late', tag: DEFAULT_CONFIG.misses.copy.late.tag })
    expect(answers[2]!.signing.miss).toBeNull()

    // Once the five are done, it can say which question that name belonged to.
    const summary = await act(dan, '/quiz/summary', {}, found.at + HOUR)
    const miss = summary.json.signings[0].miss
    expect(miss.kind).toBe('wrong-question')
    expect(miss.line).toContain(`question ${found.later + 1}`)
    // The same joke every time it is asked for.
    expect(summary.json.signings[1].miss).toEqual(answers[1]!.signing.miss)
  })
})

describe('skipping a question', () => {
  it('signs nobody for a £50m panic buy of its own, stored as a skip, and refuses a skip with a person', async () => {
    const at = BASE + 40 * DAY
    const day = dayOf(at)
    const fay = await guest()
    await act(fay, '/quiz/next', {}, at)
    const withPerson = await act(fay, '/quiz/answer', { day, index: 0, personId: validPerson(dayQuestions(at)[0]!), skipped: true }, at + 2000)
    expect(withPerson.status).toBe(400)
    const odd = await act(fay, '/quiz/answer', { day, index: 0, personId: null, skipped: 'yes' }, at + 2000)
    expect(odd.status).toBe(400)

    const skipped = await act(fay, '/quiz/answer', { day, index: 0, personId: null, skipped: true }, at + 3000)
    expect(skipped.status).toBe(200)
    expect(skipped.json.signing).toMatchObject({ band: 'panic', fee: DEFAULT_CONFIG.panicFee, panic: 'skip', person: null })
    expect(skipped.json.signing.miss).toMatchObject({ kind: 'intern', tag: DEFAULT_CONFIG.misses.copy.intern.tag })
    expect(DEFAULT_CONFIG.misses.copy.intern.lines).toContain(skipped.json.signing.miss.line)
    expect(skipped.json.totalSpend).toBe(DEFAULT_CONFIG.panicFee)

    const stored = await payload.find({ collection: 'signings', where: { index: { equals: 0 } }, sort: '-createdAt', limit: 1, overrideAccess: true, depth: 0 })
    expect(stored.docs[0]).toMatchObject({ panic: 'skip', fee: DEFAULT_CONFIG.panicFee })
    expect(stored.docs[0]!.person ?? null).toBeNull()

    // A null pick with no skip is still the clock running out, as older app versions send it.
    await act(fay, '/quiz/next', {}, at + 10_000)
    const gaveUp = await act(fay, '/quiz/answer', { day, index: 1, personId: null }, at + 12_000)
    expect(gaveUp.json.signing).toMatchObject({ panic: 'timeout', fee: DEFAULT_CONFIG.panicFee })
  })

  it('never lets a skip beat the clock: one after the deadline is a timeout', async () => {
    const at = BASE + 41 * DAY
    const gus = await guest()
    await act(gus, '/quiz/next', {}, at)
    const late = await act(gus, '/quiz/answer', { day: dayOf(at), index: 0, personId: null, skipped: true }, at + 5 * MINUTE)
    expect(late.json.signing.panic).toBe('timeout')
  })
})

describe('the window and midnight', () => {
  it('keeps the answers locked through the grace, while a game started before midnight can still be played', async () => {
    const erin = await guest()
    const start = Date.parse('2026-12-21T23:59:30Z')
    const day = dayOf(start)
    await act(erin, '/quiz/next', {}, start)
    await act(erin, '/quiz/answer', { day, index: 0, personId: validPerson(questions.get(dayQuestions(start)[0]!.id)!) }, start + 5000)
    await act(erin, '/quiz/next', {}, start + 10_000)
    // Past midnight, the second question still open: its answers would hand her the rest of the game.
    expect((await act(erin, '/quiz/answers', { day, index: 1 }, start + MINUTE)).status).toBe(403)
    expect((await act(erin, '/quiz/answers', { day, index: 1 }, start + (DEFAULT_CONFIG.finishGraceMinutes + 1) * MINUTE)).status).toBe(200)
  })

  it('counts a game started before midnight for that day, and times out what is left after the grace', async () => {
    const dave = await guest()
    const start = Date.parse('2026-12-20T23:59:30Z')
    const day = dayOf(start)
    await act(dave, '/quiz/next', {}, start)
    const answered = await act(dave, '/quiz/answer', { day, index: 0, personId: validPerson(questions.get(dayQuestions(start)[0]!.id)!) }, start + 5000)
    expect(answered.json.finished).toBe(false)

    const afterMidnight = await act(dave, '/quiz/next', {}, start + 2 * MINUTE)
    expect(afterMidnight.status).toBe(200)
    // The question says which day it belongs to, so the app files the answer there and not under the new day.
    expect(afterMidnight.json.day).toBe(day)
    const today = await act(dave, '/quiz/today', {}, start + 2 * MINUTE + 1000)
    expect(today.json.day).toBe(day)

    const later = start + DEFAULT_CONFIG.finishGraceMinutes * MINUTE + HOUR
    const summary = await act(dave, '/quiz/summary', { day }, later)
    expect(summary.json).toMatchObject({ finished: true, panicBuys: 4 })
    const next = await act(dave, '/quiz/today', {}, later)
    expect(next.json).toMatchObject({ day: dayOf(later), status: 'not-started' })
  })
})

describe('dated matchdays', () => {
  // Far from every other test's day.
  const at = BASE + 200 * DAY

  it('serves an imported day on its date, and the rotation either side of it', async () => {
    const other = seedContent.matchdays.find(m => m.questions[0] !== dayQuestions(at)[0]!.id)!
    const dated = { ...seedContent, matchdays: [{ day: dayOf(at), questions: other.questions }] }
    await importContent(payload, dated)
    await importContent(payload, dated)
    const carol = await guest()
    expect((await act(carol, '/quiz/next', {}, at)).json.question.prompt).toBe(questions.get(other.questions[0]!)!.prompt)
    expect((await act(carol, '/quiz/next', {}, at + DAY)).json.question.prompt).toBe(dayQuestions(at + DAY)[0]!.prompt)
  })
})
