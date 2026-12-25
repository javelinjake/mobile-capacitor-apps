import type { Payload } from 'payload'
import type { Player } from './game-helpers'
import { DAY } from '@ld/mother-dough-core'
import { sql } from '@payloadcms/db-postgres'
import { createLocalReq } from 'payload'
import { beforeAll, describe, expect, it } from 'vitest'
import { familyNumbers } from '../../cms/family/numbers'
import { ask, family, fed, giveTo, hours, lookAt, refusal, splitOff, takeHome } from './game-helpers'
import { boot, guest } from './harness'

let payload: Payload

beforeAll(async () => {
  payload = await boot()
})

const find = async (player: Player, name: string | null) => (await family(player)).relatives.find(relative => relative.name === name && !relative.founder)

describe('the family', () => {
  let priya: Player
  let gerald: Player
  let stodge: Player

  beforeAll(async () => {
    priya = await takeHome('moira', 'Priya’s')
    gerald = await giveTo(priya, 'Gerald', hours(6))
    stodge = await giveTo(priya, 'Stodge', hours(12))
  })

  it('is everyone who came from the same founder, joined to the one they were split from', async () => {
    const littleG = await giveTo(gerald, 'Little G', hours(12))
    const { mine, living, relatives, waiting } = await family(gerald)
    expect(mine).toBe(gerald.mine.id)
    expect(living).toBe(4)
    expect(waiting).toEqual([])
    expect(relatives.map(({ name, founder, generation, isMine }) => [founder ?? name, generation, isMine])).toEqual([
      ['moira', 0, false],
      ['Priya’s', 1, false],
      ['Gerald', 2, true],
      ['Little G', 3, false],
      ['Stodge', 2, false],
    ])
    expect(relatives.find(({ name }) => name === 'Little G')!.parent).toBe(gerald.mine.id)
    expect(relatives.filter(({ founder }) => founder)[0]!.living).toBe(false)
    expect((await family(littleG)).relatives).toHaveLength(5)
  })

  it('says nothing about who anybody is', async () => {
    const answer = JSON.stringify(await family(gerald))
    expect(answer).not.toMatch(/owner|email|record|user/i)
  })

  it('shows a piece nobody has opened to the one who gave it, and nobody else', async () => {
    const code = await splitOff(stodge, hours(18))
    expect((await family(stodge)).waiting).toEqual([{ code, sentAt: expect.any(Number), shelfAt: expect.any(Number) }])
    expect((await family(gerald)).waiting).toEqual([])
    expect((await gerald.session.get('/api/gifts')).json.docs.map((gift: { code: string }) => gift.code)).not.toContain(code)
  })

  it('has a town only from somebody who turned it on, and only from the list', async () => {
    expect((await find(gerald, 'Stodge'))!.town).toBeNull()
    const record = { ...stodge.mine.record, town: 'inverness' }
    expect((await ask(stodge.session, 'jar', { record })).status).toBe(200)
    expect((await find(gerald, 'Stodge'))!.town).toBe('inverness')
    expect(refusal(await ask(stodge.session, 'jar', { record: { ...record, town: '1 The Lane, Leeds' } }))).toEqual([400, 'bad-jar'])
    await ask(stodge.session, 'jar', { record: stodge.mine.record })
    expect((await find(gerald, 'Stodge'))!.town).toBeNull()
  })

  it('counts nobody as living who hasn’t been fed for a fortnight, and keeps them in the tree', async () => {
    const later = Date.now() + 15 * DAY
    await ask(gerald.session, 'jar', { record: fed(gerald.mine, later) }, { at: later })
    const { living, relatives } = await family(gerald, later)
    expect(living).toBe(1)
    expect(relatives).toHaveLength(5)
    expect(relatives.find(({ name }) => name === 'Stodge')!.living).toBe(false)
  })

  it('is refused to somebody with nothing in the jar', async () => {
    expect(refusal(await ask(await guest(), 'family'))).toEqual([404, 'nobody-home'])
  })
})

describe('the numbers the game is judged by', () => {
  it('count only players who have had long enough to split', async () => {
    const count = async (now: number) => familyNumbers(await createLocalReq({}, payload), { now, daysAtLeast: 7 })
    expect(await count(Date.now())).toEqual({ players: 0, gaveAPiece: 0, pieceTakenHome: 0, stillFeeding: 0 })
    // Priya's, Gerald, Stodge and Little G. Little G has given nothing away, and nobody opened Stodge's.
    expect(await count(Date.now() + 8 * DAY)).toEqual({ players: 4, gaveAPiece: 3, pieceTakenHome: 2, stillFeeding: 4 })
  })
})

describe('a jar', () => {
  it('is kept as the phone sent it, and nothing in it is ever in the future', async () => {
    const { session, mine } = await takeHome('ted', 'Grumbles')
    const now = Date.now()
    const record = { ...fed(mine, now + 9 * DAY), bakes: { ...mine.record.bakes, loaf: 3 }, look: 'teapot' }
    expect((await ask(session, 'jar', { record }, { at: now })).status).toBe(200)
    const kept = (await ask(session, 'mine')).json.mine.record
    expect(kept).toEqual({ ...record, lastFedAt: now, jar: { ...record.jar, fedAt: now } })
  })

  it('is refused if it isn’t one', async () => {
    const { session, mine } = await takeHome('ted', 'Grumbles')
    for (const record of [undefined, {}, { ...mine.record, feeds: -1 }, { ...mine.record, jar: { ...mine.record.jar, flour: 99 } }])
      expect(refusal(await ask(session, 'jar', { record }))).toEqual([400, 'bad-jar'])
  })
})

describe('a big family', () => {
  it('sends the nearest 500, counts all of them, and is quick', async () => {
    const top = await takeHome('agnes', 'Top')
    const { drizzle } = payload.db as unknown as { drizzle: { execute: (query: unknown) => Promise<unknown> } }
    // A family of 3,000: each new one split from the one a third of the way back, so it is wide and deep.
    await drizzle.execute(sql`
      DO $$ DECLARE ids integer[] := ARRAY[${sql.raw(top.mine.id)}]; made integer; person integer; BEGIN
        FOR i IN 1..3000 LOOP
          INSERT INTO starters (parent_id, founder, generation, born)
            SELECT id, founder, generation + 1, now() FROM starters WHERE id = ids[1 + (i - 1) / 3] RETURNING id INTO made;
          ids := ids || made;
          INSERT INTO users (email, name, role) VALUES ('crowd' || i || '@example.com', 'x', 'member') RETURNING id INTO person;
          INSERT INTO keepers (owner_id, starter_id, name, name_status, reports, look, record, living_until, home_at)
            VALUES (person, made, 'Jar ' || i, 'fine', 0, 'red', '{}', now() + interval '1 day', now());
        END LOOP;
      END $$`)
    const started = performance.now()
    const { living, relatives } = await family(top)
    expect(performance.now() - started).toBeLessThan(1000)
    expect(living).toBe(3001)
    expect(relatives).toHaveLength(500)
    const sent = new Set(relatives.map(({ id }) => id))
    expect(relatives.filter(({ parent }) => parent !== null && !sent.has(parent))).toEqual([])
  })

  it('of twenty is read in well under a second', async () => {
    let player = await takeHome('kath', 'Jar 1')
    const first = player
    for (let i = 2; i <= 20; i++)
      player = await giveTo(player, `Jar ${i}`, hours(6 * i))
    const started = performance.now()
    const { relatives } = await family(first)
    expect(performance.now() - started).toBeLessThan(1000)
    expect(relatives).toHaveLength(21)
    expect((await family(player)).relatives).toHaveLength(21)
  })
})

describe('names', () => {
  let bad: Player
  let friends: Player[]

  beforeAll(async () => {
    bad = await takeHome('desmond', 'Borderline')
    friends = []
    for (const name of ['One', 'Two', 'Three', 'Four'])
      friends.push(await takeHome('desmond', name))
  })

  const report = ({ session }: Player, starter = bad.mine.id) => ask(session, 'report', { starter })
  const seenBy = async (player: Player) => (await family(player)).relatives.find(({ id }) => id === bad.mine.id)!.name

  it('are hidden from everybody else once three different people have reported them', async () => {
    const link = await splitOff(bad, hours(6))
    for (const friend of [friends[0]!, friends[0]!, friends[1]!])
      expect((await report(friend)).status).toBe(200)
    expect(await seenBy(friends[3]!)).toBe('Borderline')
    await report(friends[2]!)
    expect(await seenBy(friends[3]!)).toBeNull()
    expect((await lookAt(link)).json.from.name).toBeNull()
    expect(await seenBy(bad)).toBe('Borderline')
    expect((await ask(bad.session, 'mine')).json.mine.isNameHidden).toBe(true)
  })

  it('stay hidden if they are only written differently, and a better one shows again', async () => {
    expect((await ask(bad.session, 'rename', { name: 'BORDERLINE' })).json.mine.isNameHidden).toBe(true)
    expect((await ask(bad.session, 'rename', { name: 'Doris' })).json.mine).toMatchObject({ name: 'Doris', isNameHidden: false })
    expect(await seenBy(friends[3]!)).toBe('Doris')
    expect((await ask(bad.session, 'rename', { name: 'Borderline' })).json.mine.isNameHidden).toBe(true)
    expect(refusal(await ask(bad.session, 'rename', { name: 'Arsehole' }))).toEqual([400, 'bad-name'])
  })

  it('show again, whatever is reported, once somebody has looked and allowed it', async () => {
    await payload.update({ collection: 'keepers', where: { starter: { equals: Number(bad.mine.id) } }, data: { nameStatus: 'allowed' }, overrideAccess: true })
    await report(friends[3]!)
    expect(await seenBy(friends[0]!)).toBe('Borderline')
  })

  it('can’t be reported from another family, and the answer doesn’t say whether there is one', async () => {
    const stranger = await takeHome('mei', 'Cloudy')
    const theirs = await report(stranger)
    const nobodys = await report(stranger, '999999')
    expect(refusal(theirs)).toEqual([404, 'not-family'])
    expect(theirs.json).toEqual(nobodys.json)
    expect(refusal(await report(bad))).toEqual([404, 'not-family'])
  })
})

describe('writing round the back', () => {
  it('is not allowed, even to your own', async () => {
    const { session, mine } = await takeHome('pearl', 'Pudding')
    const { docs: [keeper] } = (await session.get('/api/keepers')).json
    expect(keeper.name).toBe('Pudding')
    const tries = [
      session.patch(`/api/keepers/${keeper.id}`, { name: 'Shit', nameStatus: 'allowed' }),
      session.post('/api/keepers', { starter: Number(mine.id), name: 'x', look: 'red', record: {} }),
      session.delete(`/api/keepers/${keeper.id}`),
      session.patch(`/api/starters/${mine.id}`, { generation: 0 }),
      session.post('/api/starters', { founder: 'moira', generation: 1, born: new Date().toISOString() }),
      session.post('/api/gifts', { from: Number(mine.id), code: 'FREE2345' }),
    ]
    for (const { status } of await Promise.all(tries))
      expect([403, 404]).toContain(status)
  })

  it('shows nobody anybody else’s', async () => {
    const nosy = await guest()
    for (const collection of ['keepers', 'starters', 'gifts', 'name-reports'])
      expect((await nosy.get(`/api/${collection}?limit=100`)).json.docs ?? [], collection).toEqual([])
  })
})
