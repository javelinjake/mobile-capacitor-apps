import type { TrialTable } from '@ld/thatll-do-core'
import type { Payload } from 'payload'
import { randomUUID } from 'node:crypto'
import { beforeAll, describe, expect, it } from 'vitest'
import { boot, guest, Session } from './harness'

// The weekly trial. Mates on a table see each other's best go and first name; nobody else sees anything.

const HOUR = 3_600_000
const DAY = 24 * HOUR
/** A Wednesday in winter, when UK time is UTC. */
const WEDNESDAY = Date.parse('2027-01-06T12:00:00Z')
const WEEK = '2027-01-04'

let payload: Payload

function act(session: Session, path: string, body: unknown = {}, at = WEDNESDAY, key: string = randomUUID()) {
  return session.post(`/api/trial/${path}`, body, { headers: { 'idempotency-key': key, 'x-debug-now': String(at) } })
}

async function look(session: Session, at = WEDNESDAY): Promise<TrialTable> {
  return (await act(session, 'table', {}, at)).json as TrialTable
}

const sendGo = (session: Session, go: number, seconds: number, lost = 0, at = WEDNESDAY, week = WEEK) => act(session, 'go', { week, go, seconds, lost }, at)

/** Two guests on a table together. */
async function pair(at = WEDNESDAY) {
  const [jo, sam] = [await guest(), await guest('bearer')]
  const { json } = await act(jo, 'start', { name: 'Jo' }, at)
  await act(sam, 'join', { name: 'Sam', code: json.table.code }, at)
  return { jo, sam, code: json.table.code as string }
}

beforeAll(async () => {
  payload = await boot()
})

describe('a table', () => {
  it('is nobody\'s until they start one', async () => {
    const jo = await guest()
    expect(await look(jo)).toEqual({ now: WEDNESDAY, week: WEEK, table: null, won: [] })
    const started = await act(jo, 'start', { name: ' Jo ' })
    expect(started.status).toBe(201)
    expect(started.json.table).toMatchObject({ code: expect.stringMatching(/^[A-Z2-9]{6}$/), rows: [{ name: 'Jo', isYou: true }] })
  })

  it('is joined with its code, typed however, and joining twice changes nothing', async () => {
    const { sam, code } = await pair()
    const twice = await act(sam, 'join', { name: 'Sam', code: ` ${code.toLowerCase()} ` })
    expect(twice.json.table.rows.map((row: { name: string }) => row.name)).toEqual(['Jo', 'Sam'])
    expect((await act(await guest(), 'join', { name: 'Kit', code: 'AAAAAA' })).status).toBe(404)
  })

  it('needs a first name, and a clean one', async () => {
    const jo = await guest()
    for (const name of ['', '   ', 'Bartholomew the Third', '<b>', 'jo@example.com', 42, undefined])
      expect((await act(jo, 'start', { name })).status).toBe(400)
    expect((await look(jo)).table).toBeNull()
  })

  it('is one each: joining another gives up the first, and an empty one is closed', async () => {
    const jo = await guest()
    const first = (await act(jo, 'start', { name: 'Jo' })).json.table.code
    const { code } = await pair()
    const joined = await act(jo, 'join', { name: 'Jo', code })
    expect(joined.json.table.rows).toHaveLength(3)
    expect((await act(await guest(), 'join', { name: 'Kit', code: first })).status).toBe(404)
    await act(jo, 'leave')
    expect((await look(jo)).table).toBeNull()
  })

  it('has thirty places', async () => {
    const { jo, code } = await pair()
    const table = (await payload.find({ collection: 'trial-tables', where: { code: { equals: code } }, overrideAccess: true })).docs[0]
    const owner = jo.user!.id
    for (let i = 0; i < 28; i++)
      await payload.create({ collection: 'trial-places', overrideAccess: true, data: { owner, table: table.id, name: `Mate ${i}`, joinedAt: new Date(WEDNESDAY).toISOString(), settledTo: WEEK } as never })
    expect((await act(await guest(), 'join', { name: 'Kit', code })).status).toBe(409)
  })
})

describe('sending a go', () => {
  it('shows everyone on the table the best one, strays and all', async () => {
    const { jo, sam } = await pair()
    await sendGo(jo, 1, 58, 2)
    await sendGo(jo, 2, 63.4)
    await sendGo(sam, 1, 62.1)
    const { table } = await look(sam)
    expect(table!.rows).toEqual([
      expect.objectContaining({ place: 1, name: 'Sam', isYou: true, best: { seconds: 62.1, lost: 0 } }),
      expect.objectContaining({ place: 2, name: 'Jo', isYou: false, best: { seconds: 63.4, lost: 0 } }),
    ])
  })

  it('keeps the first result for each go, however it is sent again', async () => {
    const jo = await guest()
    await act(jo, 'start', { name: 'Jo' })
    const key = randomUUID()
    await act(jo, 'go', { week: WEEK, go: 1, seconds: 70, lost: 1 }, WEDNESDAY, key)
    await act(jo, 'go', { week: WEEK, go: 1, seconds: 70, lost: 1 }, WEDNESDAY, key)
    const better = await sendGo(jo, 1, 20)
    expect(better.status).toBe(200)
    expect(better.json.table.rows[0].best).toEqual({ seconds: 70, lost: 1 })
  })

  it('counts goes from before they joined a table', async () => {
    const jo = await guest()
    await sendGo(jo, 1, 44)
    expect((await act(jo, 'start', { name: 'Jo' })).json.table.rows[0].best).toEqual({ seconds: 44, lost: 0 })
  })

  it.each([
    ['a fourth go', { week: WEEK, go: 4, seconds: 60, lost: 0 }],
    ['no time at all', { week: WEEK, go: 1, seconds: 0.5, lost: 0 }],
    ['longer than there is', { week: WEEK, go: 1, seconds: 400, lost: 0 }],
    ['more lost than there were', { week: WEEK, go: 1, seconds: 60, lost: 61 }],
    ['fewer than none lost', { week: WEEK, go: 1, seconds: 60, lost: -3 }],
    ['text for a time', { week: WEEK, go: 1, seconds: '60', lost: 0 }],
    ['no week', { go: 1, seconds: 60, lost: 0 }],
  ])('refuses %s', async (_, body) => {
    const jo = await guest()
    expect((await act(jo, 'go', body)).status).toBe(400)
  })

  it('takes last week\'s until the end of Monday, and never next week\'s', async () => {
    const jo = await guest()
    const monday = Date.parse('2027-01-11T23:00:00Z')
    expect((await sendGo(jo, 1, 60, 0, monday)).status).toBe(200)
    expect((await sendGo(jo, 2, 60, 0, monday + 2 * HOUR)).status).toBe(409)
    expect((await sendGo(jo, 1, 60, 0, WEDNESDAY, '2027-01-11')).status).toBe(409)
  })
})

describe('winning', () => {
  it('is counted once the week is over, once, for the best on the table', async () => {
    const { jo, sam } = await pair()
    await sendGo(jo, 1, 58, 2)
    await sendGo(sam, 1, 62)
    expect((await look(sam, WEDNESDAY + 5 * DAY)).won).toEqual([])
    const nextWednesday = WEDNESDAY + 7 * DAY
    const both = await Promise.all([look(sam, nextWednesday), look(jo, nextWednesday), look(sam, nextWednesday)])
    expect(both.map(({ won }) => won)).toEqual([[WEEK], [], [WEEK]])
    // A new week, a clean table.
    expect(both[0].table!.rows.every(row => !row.best)).toBe(true)
    expect((await look(sam, nextWednesday + 14 * DAY)).won).toEqual([WEEK])
  })

  it('needs somebody to beat, and somebody who was there at the time', async () => {
    const jo = await guest()
    const { code } = (await act(jo, 'start', { name: 'Jo' })).json.table
    await sendGo(jo, 1, 30)
    // Kit had a go that week too, but only joined the table on the Tuesday after.
    const kit = await guest()
    await sendGo(kit, 1, 90)
    await act(kit, 'join', { name: 'Kit', code }, WEDNESDAY + 6 * DAY)
    expect((await look(jo, WEDNESDAY + 7 * DAY)).won).toEqual([])
  })

  it('still counts for somebody who has left the table since', async () => {
    const { jo, sam } = await pair()
    await sendGo(jo, 1, 40)
    await sendGo(sam, 1, 50)
    await act(jo, 'leave', {}, WEDNESDAY + 7 * DAY)
    await look(sam, WEDNESDAY + 7 * DAY)
    expect((await look(jo, WEDNESDAY + 7 * DAY)).won).toEqual([WEEK])
  })
})

describe('who can see what', () => {
  it('shows a table, its places, its goes and its wins to nobody outside it, by any route', async () => {
    const { jo, code } = await pair()
    await sendGo(jo, 1, 50)
    const stranger = await guest()
    for (const slug of ['trial-tables', 'trial-places', 'trial-goes', 'trial-wins'])
      expect((await stranger.get(`/api/${slug}`)).json.docs ?? [], slug).toHaveLength(0)
    // Even a mate gets only what the table shows: a best go, not every go.
    expect((await jo.get('/api/trial-tables')).json.docs.map((doc: { code: string }) => doc.code)).toEqual([code])
  })

  it('lets nobody write a go, a place or a win except through the actions', async () => {
    const jo = await guest()
    const data = { week: WEEK, go: 1, seconds: 5, lost: 0, name: 'Jo', code: 'ABCDEF', settledTo: WEEK, joinedAt: '2027-01-01', table: 1 }
    for (const slug of ['trial-tables', 'trial-places', 'trial-goes', 'trial-wins'])
      expect((await jo.post(`/api/${slug}`, data)).status, slug).toBe(403)
  })

  it('answers nobody without a session', async () => {
    expect((await act(new Session(), 'table')).status).toBe(401)
  })
})

describe('deleting everything', () => {
  it('takes them off the table, and leaves everyone else on it', async () => {
    const { jo, sam } = await pair()
    await sendGo(jo, 1, 50)
    await sendGo(sam, 1, 60)
    const { status } = await jo.delete('/api/account')
    expect(status).toBeLessThan(300)
    const { table } = await look(sam)
    expect(table!.rows).toEqual([expect.objectContaining({ name: 'Sam', isYou: true })])
    for (const slug of ['trial-places', 'trial-goes', 'trial-wins'] as const)
      expect((await payload.count({ collection: slug, where: { owner: { equals: jo.user!.id } }, overrideAccess: true })).totalDocs, slug).toBe(0)
  })

  it('closes a table with nobody left on it', async () => {
    const jo = await guest()
    const { code } = (await act(jo, 'start', { name: 'Jo' })).json.table
    await jo.delete('/api/account')
    expect((await act(await guest(), 'join', { name: 'Kit', code })).status).toBe(404)
  })
})
