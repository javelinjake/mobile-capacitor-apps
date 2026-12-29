import type { Payload } from 'payload'
import type { Session } from './harness'
import { playFair, resultOf } from '@ld/flea-market-core'
import { beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { ask, playUntilSold, SUNDAY, sunday, tableFor } from './fair-helpers'
import { boot, call, guest } from './harness'

let payload: Payload
let priya: Session
let marcus: Session
let stranger: Session

const [one, two] = [playUntilSold(1), playUntilSold(2)]
const takingsOf = (moves: typeof one) => resultOf(playFair(SUNDAY, moves)!).takings

beforeAll(async () => {
  payload = await boot()
})

beforeEach(async () => {
  priya = await guest()
  marcus = await guest('bearer')
  stranger = await guest()
})

const theTable = async (session: Session) => (await ask(session, 'tables')).json.tables[0]
const refusal = ({ status, json }: Awaited<ReturnType<typeof ask>>) => [status, json.errors[0].data.code]

describe('a Sunday table', () => {
  it('is started by one player and joined by another with its code', async () => {
    const { code } = await tableFor(priya, [marcus, 'Marcus'])
    expect(code).toMatch(/^[A-Z2-9]{6}$/)
    expect(await theTable(marcus)).toMatchObject({
      name: 'Harbour Lane',
      code,
      rows: [],
      stillToPlay: [{ name: 'Marcus', isMe: true }, { name: 'Priya', isMe: false }],
    })
  })

  it('takes a code typed in lower case, with a space after it', async () => {
    const { code } = await tableFor(priya)
    expect((await ask(marcus, 'join', { code: `${code.toLowerCase()} `, name: 'Marcus' })).status).toBe(200)
  })

  it('has one place for a player who joins twice', async () => {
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
    expect(refusal(await ask(priya, 'start-table', { name: 'Priya', table: 'One more' }))).toEqual([400, 'too-many-tables'])
    expect((await ask(priya, 'tables')).json.tables).toHaveLength(5)
  })

  it.each([
    ['nobody', ''],
    ['a name that is too long', 'Bartholomew the Third'],
    ['a rude one', 'shithead'],
  ])('is not joined by %s', async (_, name) => {
    const { code } = await tableFor(priya)
    expect(refusal(await ask(marcus, 'join', { code, name }))).toEqual([400, 'bad-name'])
  })

  it('is left by asking, and its code stops working when the last one goes', async () => {
    const { id, code } = await tableFor(priya, [marcus, 'Marcus'])
    expect((await ask(marcus, 'leave', { table: id })).json.tables).toEqual([])
    expect((await theTable(priya)).stillToPlay).toEqual([{ name: 'Priya', isMe: true }])
    await ask(priya, 'leave', { table: id })
    expect(refusal(await ask(marcus, 'join', { code, name: 'Marcus' }))).toEqual([404, 'no-such-table'])
  })

  it('never seats somebody at a table the last player is just leaving', async () => {
    for (let i = 0; i < 6; i++) {
      const host = await guest()
      const { id, code } = await tableFor(host)
      const late = await guest()
      const [, joined] = await Promise.all([ask(host, 'leave', { table: id }), ask(late, 'join', { code, name: 'Late' })])
      const tables = (await ask(late, 'tables')).json.tables
      const friend = await ask(await guest(), 'join', { code, name: 'Friend' })
      expect([tables.length, friend.status]).toEqual(joined.status === 200 ? [1, 200] : [0, 404])
    }
  })

  it('can be looked at and joined all week, until the next Sunday', async () => {
    const { code } = await tableFor(priya)
    await ask(priya, 'send', sunday(one))
    expect((await ask(marcus, 'join', { code, name: 'Marcus' }, { on: '2027-01-14' })).json.tables[0].rows).toHaveLength(1)
    expect((await ask(priya, 'tables', {}, { on: '2027-01-16' })).status).toBe(200)
    expect(refusal(await ask(priya, 'tables', {}, { on: '2027-01-18' }))).toEqual([400, 'not-sunday'])
  })
})

describe('a Sunday', () => {
  it('is played again by the server, which works out the takings, and goes on every table the player is at', async () => {
    await tableFor(priya, [marcus, 'Marcus'])
    const answer = await ask(priya, 'send', { ...sunday(two), takings: 5000 })
    expect(answer.status, JSON.stringify(answer.json)).toBe(200)
    expect(await theTable(marcus)).toMatchObject({
      rows: [{ name: 'Priya', isMe: false, takings: takingsOf(two), sold: 2, tookEveryFirstOffer: true }],
      stillToPlay: [{ name: 'Marcus', isMe: true }],
    })
  })

  it('keeps what everybody did a secret until you have had your own go', async () => {
    await tableFor(priya, [marcus, 'Marcus'])
    await ask(priya, 'send', sunday(two))
    // His best price would say how high somebody Marcus is about to meet will go.
    expect((await theTable(marcus)).rows[0]).toMatchObject({ takings: takingsOf(two), best: null, moves: null })
    await ask(marcus, 'send', sunday(one))
    expect((await theTable(marcus)).rows.map((row: { moves: string }) => row.moves).sort()).toEqual([sunday(one).moves, sunday(two).moves].sort())
  })

  it('is there already for a player who sits down after playing', async () => {
    await ask(marcus, 'send', sunday(one))
    const { code } = await tableFor(priya)
    await ask(marcus, 'join', { code, name: 'Marcus' })
    expect((await theTable(priya)).rows).toMatchObject([{ name: 'Marcus', sold: 1 }])
  })

  it('counts once: the first one stands, even when two arrive together', async () => {
    await tableFor(priya)
    await ask(priya, 'send', sunday(one))
    await Promise.all([1, 2, 3].map(() => ask(priya, 'send', sunday(two))))
    expect((await theTable(priya)).rows).toMatchObject([{ sold: 1 }])
    const { totalDocs } = await payload.count({ collection: 'fairs', where: { owner: { equals: priya.user!.id } }, overrideAccess: true })
    expect(totalDocs).toBe(1)
  })

  it('can be a day with nothing sold', async () => {
    await tableFor(priya)
    expect((await ask(priya, 'send', sunday([]))).status).toBe(200)
    expect((await theTable(priya)).rows).toMatchObject([{ takings: 0, sold: 0, best: null }])
  })

  it('is refused when it could not have happened', async () => {
    const { rules, moves } = sunday(one)
    const refused = async (body: Record<string, unknown>) => refusal(await ask(priya, 'send', body))[1]
    expect(await refused({ rules, moves: moves.replace('v ', '') })).toBe('bad-fair')
    expect(await refused({ rules, moves: 'a0.0.900' })).toBe('bad-fair')
    expect(await refused({ rules, moves: ['v'] })).toBe('bad-fair')
    expect(await refused({ rules })).toBe('bad-fair')
    expect(await refused({ rules: rules + 1, moves })).toBe('other-rules')
  })

  it('counts while it is Sunday anywhere, and no longer', async () => {
    const send = async (on: string) => {
      const answer = await ask(await guest(), 'send', sunday(one), { on })
      return answer.status === 200 ? 'counts' : refusal(answer)[1]
    }
    expect(await send('2027-01-09')).toBe('counts')
    expect(await send('2027-01-11')).toBe('counts')
    expect(await send('2027-01-12')).toBe('not-sunday')
    expect(refusal(await ask(priya, 'send', { date: '2027-01-11', ...sunday(one) }))).toEqual([400, 'not-sunday'])
  })
})

describe('somebody who is not at the table', () => {
  it('cannot see it, or who is at it, or how they did', async () => {
    const { id } = await tableFor(priya, [marcus, 'Marcus'])
    await ask(priya, 'send', sunday(one))
    expect((await ask(stranger, 'tables')).json.tables).toEqual([])
    for (const collection of ['tables', 'table-seats', 'fairs'])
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
    await ask(priya, 'send', sunday(one))
    const { docs: [fair] } = (await priya.get('/api/fairs')).json
    const { docs: [seat] } = (await priya.get('/api/table-seats')).json
    const tries = [
      priya.patch(`/api/fairs/${fair.id}`, { takings: 900 }),
      priya.post('/api/fairs', { date: SUNDAY, takings: 900, sold: 9, walked: 0, moves: 'v' }),
      priya.patch(`/api/tables/${id}`, { name: 'Mine now' }),
      priya.delete(`/api/tables/${id}`),
      priya.patch(`/api/table-seats/${seat.id}`, { name: 'Marcus' }),
    ]
    for (const { status } of await Promise.all(tries))
      expect([403, 404]).toContain(status)
    expect((await theTable(marcus)).rows).toMatchObject([{ name: 'Priya', takings: takingsOf(one) }])
  })

  it('needs a player to be signed in', async () => {
    for (const what of ['start-table', 'join', 'leave', 'send', 'tables'])
      expect((await call('POST', `/api/fair/${what}`, { body: { date: SUNDAY }, headers: { 'idempotency-key': what } })).status, what).toBe(401)
  })
})

describe('asking twice', () => {
  it('starts one table when the answer to the first got lost', async () => {
    const body = { name: 'Priya', table: 'Harbour Lane' }
    const first = await ask(priya, 'start-table', body, { key: 'the-same-key' })
    const again = await ask(priya, 'start-table', body, { key: 'the-same-key' })
    expect(again.json).toEqual(first.json)
    expect((await ask(priya, 'tables')).json.tables).toHaveLength(1)
  })
})
