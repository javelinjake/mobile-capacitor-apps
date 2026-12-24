import type { Payload } from 'payload'
import type { Session } from './harness'
import { beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { boot, call, guest } from './harness'
import { ask, nightsAway, playNight, scoreBody, tableFor, tonight } from './tonight-helpers'

let payload: Payload
let priya: Session
let marcus: Session
let stranger: Session

beforeAll(async () => {
  payload = await boot()
})

beforeEach(async () => {
  priya = await guest()
  marcus = await guest('bearer')
  stranger = await guest()
})

const theTable = async (session: Session) => (await ask(session, 'tables')).json.tables[0]

describe('a mates’ table', () => {
  it('is started by one player and joined by another with its code', async () => {
    const { code } = await tableFor(priya, [marcus, 'Marcus'])
    expect(code).toMatch(/^[A-Z2-9]{6}$/)
    expect(await theTable(marcus)).toMatchObject({
      name: 'Quiz team',
      code,
      rows: [],
      stillToPlay: [{ name: 'Marcus', isMe: true }, { name: 'Priya', isMe: false }],
    })
  })

  it('takes a code typed in lower case, with a space after it', async () => {
    const { code } = await tableFor(priya)
    expect((await ask(marcus, 'join', { code: `${code.toLowerCase()} `, name: 'Marcus' })).status).toBe(200)
  })

  it('has one seat for a player who joins twice', async () => {
    const { code } = await tableFor(priya, [marcus, 'Marcus'])
    await ask(marcus, 'join', { code, name: 'Marcus again' })
    expect((await theTable(priya)).stillToPlay).toHaveLength(2)
  })

  it('is full at 20', async () => {
    const { code } = await tableFor(priya)
    const crowd: Session[] = []
    for (let i = 0; i < 20; i++)
      crowd.push(await guest())
    const answers = await Promise.all(crowd.map((mate, i) => ask(mate, 'join', { code, name: `Mate ${i}` })))
    expect(answers.filter(({ status }) => status === 200)).toHaveLength(19)
    expect(answers.find(({ status }) => status !== 200)?.status).toBe(409)
    expect((await theTable(priya)).stillToPlay).toHaveLength(20)
  })

  it('is one of five at most', async () => {
    for (let i = 0; i < 5; i++)
      expect((await ask(priya, 'start-table', { name: 'Priya', table: `Table ${i}` })).status).toBe(201)
    const sixth = await ask(priya, 'start-table', { name: 'Priya', table: 'One more' })
    expect([sixth.status, sixth.json.errors[0].data.code]).toEqual([400, 'too-many-tables'])
    expect((await ask(priya, 'tables')).json.tables).toHaveLength(5)
  })

  it.each([
    ['nobody', ''],
    ['a name that is too long', 'Bartholomew the Third'],
    ['a rude one', 'shithead'],
  ])('is not joined by %s', async (_, name) => {
    const { code } = await tableFor(priya)
    const answer = await ask(marcus, 'join', { code, name })
    expect([answer.status, answer.json.errors[0].data.code]).toEqual([400, 'bad-name'])
  })

  it('is left by asking, and its code stops working when the last one goes', async () => {
    const { id, code } = await tableFor(priya, [marcus, 'Marcus'])
    expect((await ask(marcus, 'leave', { table: id })).json.tables).toEqual([])
    expect((await theTable(priya)).stillToPlay).toEqual([{ name: 'Priya', isMe: true }])
    await ask(priya, 'leave', { table: id })
    const late = await ask(marcus, 'join', { code, name: 'Marcus' })
    expect([late.status, late.json.errors[0].data.code]).toEqual([404, 'no-such-table'])
  })
})

describe('a score', () => {
  it('is worked out by the server from the darts, and goes on every table the player is at', async () => {
    await tableFor(priya, [marcus, 'Marcus'])
    const night = playNight(tonight(), 1)
    const answer = await ask(priya, 'score', scoreBody(night))
    expect(answer.status, JSON.stringify(answer.json)).toBe(200)
    expect((await theTable(marcus)).rows).toEqual([{ name: 'Priya', isMe: false, matchesWon: 1, dartsUsed: night.darts.length }])
    expect((await theTable(marcus)).stillToPlay).toEqual([{ name: 'Marcus', isMe: true }])
  })

  it('is there already for a player who sits down after playing', async () => {
    await ask(marcus, 'score', scoreBody(playNight(tonight(), 1)))
    const { code } = await tableFor(priya)
    await ask(marcus, 'join', { code, name: 'Marcus' })
    expect((await theTable(priya)).rows).toMatchObject([{ name: 'Marcus', matchesWon: 1 }])
  })

  it('counts once a night: the first one stands, even when two arrive together', async () => {
    await tableFor(priya)
    await ask(priya, 'score', scoreBody(playNight(tonight(), 0)))
    await Promise.all([1, 1, 1].map(wins => ask(priya, 'score', scoreBody(playNight(tonight(), wins)))))
    expect((await theTable(priya)).rows).toMatchObject([{ matchesWon: 0 }])
    const { totalDocs } = await payload.count({ collection: 'nights', where: { owner: { equals: priya.user!.id } }, overrideAccess: true })
    expect(totalDocs).toBe(1)
  })

  it('is refused when the run could not have happened, or is not finished', async () => {
    const night = playNight(tonight(), 1)
    const { rules, run } = scoreBody(night)
    const refused = async (body: Record<string, unknown>) => (await ask(priya, 'score', body)).json.errors[0].data.code
    expect(await refused({ rules, run: { ...run, darts: run.darts.slice(0, 5) } })).toBe('bad-run')
    expect(await refused({ rules, run: { ...run, mats: ['fat', 'golden', 'last'] } })).toBe('bad-run')
    expect(await refused({ rules, run: { darts: 'all of them', mats: [] } })).toBe('bad-run')
    expect(await refused({ rules, run: { ...run, matchesWon: 9, darts: [] } })).toBe('bad-run')
    expect(await refused({ rules: rules + 1, run })).toBe('other-rules')
  })

  it('counts for the date on the phone, a day either side of the server’s, and no further', async () => {
    await tableFor(priya)
    const tomorrow = nightsAway(1)
    expect((await ask(priya, 'score', { date: tomorrow, ...scoreBody(playNight(tomorrow, 1)) })).status).toBe(200)
    expect((await ask(priya, 'tables', { date: tomorrow })).json.tables[0].rows).toHaveLength(1)
    expect((await theTable(priya)).rows).toEqual([])
    const lastWeek = nightsAway(-7)
    const late = await ask(priya, 'score', { date: lastWeek, ...scoreBody(playNight(lastWeek, 1)) })
    expect(late.json.errors[0].data.code).toBe('not-tonight')
  })
})

describe('somebody who is not at the table', () => {
  it('cannot see it, or who is at it, or how they did', async () => {
    const { id } = await tableFor(priya, [marcus, 'Marcus'])
    await ask(priya, 'score', scoreBody(playNight(tonight(), 1)))
    expect((await ask(stranger, 'tables')).json.tables).toEqual([])
    for (const collection of ['tables', 'table-seats', 'nights'])
      expect((await stranger.get(`/api/${collection}?limit=100`)).json.docs ?? [], collection).toEqual([])
    expect([403, 404]).toContain((await stranger.get(`/api/tables/${id}`)).status)
  })

  it('gets the same answer for leaving somebody else’s table as for one that was never there', async () => {
    const { id } = await tableFor(priya)
    const theirs = await ask(stranger, 'leave', { table: id })
    const nobodys = await ask(stranger, 'leave', { table: '999999' })
    expect([theirs.status, theirs.json]).toEqual([nobodys.status, nobodys.json])
  })

  it('cannot see it any more after leaving', async () => {
    const { id } = await tableFor(priya, [marcus, 'Marcus'])
    await ask(marcus, 'leave', { table: id })
    expect((await ask(marcus, 'tables')).json.tables).toEqual([])
    expect((await marcus.get('/api/tables')).json.docs ?? []).toEqual([])
  })
})

describe('writing round the back', () => {
  it('is not allowed, even to your own rows', async () => {
    const { id } = await tableFor(priya, [marcus, 'Marcus'])
    await ask(priya, 'score', scoreBody(playNight(tonight(), 0)))
    const { docs: [night] } = (await priya.get('/api/nights')).json
    const { docs: [seat] } = (await priya.get('/api/table-seats')).json
    const tries = [
      priya.patch(`/api/nights/${night.id}`, { matchesWon: 9 }),
      priya.post('/api/nights', { date: tonight(), matchesWon: 9, dartsUsed: 27 }),
      priya.patch(`/api/tables/${id}`, { name: 'Mine now' }),
      priya.delete(`/api/tables/${id}`),
      priya.patch(`/api/table-seats/${seat.id}`, { name: 'Marcus' }),
    ]
    for (const { status } of await Promise.all(tries))
      expect([403, 404]).toContain(status)
    expect((await theTable(marcus)).rows).toMatchObject([{ name: 'Priya', matchesWon: 0 }])
  })

  it('needs a player to be signed in', async () => {
    for (const what of ['start-table', 'join', 'leave', 'score', 'tables'])
      expect((await call('POST', `/api/tonight/${what}`, { body: { date: tonight() }, headers: { 'idempotency-key': what } })).status, what).toBe(401)
  })
})

describe('asking twice', () => {
  it('starts one table when the answer to the first got lost', async () => {
    const body = { name: 'Priya', table: 'Quiz team' }
    const first = await ask(priya, 'start-table', body, 'the-same-key')
    const again = await ask(priya, 'start-table', body, 'the-same-key')
    expect(again.json).toEqual(first.json)
    expect((await ask(priya, 'tables')).json.tables).toHaveLength(1)
  })
})
