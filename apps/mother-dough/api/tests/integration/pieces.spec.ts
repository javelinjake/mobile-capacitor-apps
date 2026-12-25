import type { Payload } from 'payload'
import type { Player } from './game-helpers'
import { DAY, FAMILY, HOUR } from '@ld/mother-dough-core'
import { beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { ask, family, giveTo, hours, lookAt, orphan, refusal, splitOff, takeHome } from './game-helpers'
import { boot, call, guest } from './harness'

let payload: Payload
let priya: Player

beforeAll(async () => {
  payload = await boot()
})

beforeEach(async () => {
  priya = await takeHome('moira', 'Priya’s')
})

describe('taking one home', () => {
  it('gives you a starter of your own, one split further from the founder', async () => {
    expect(priya.mine).toMatchObject({ name: 'Priya’s', founder: 'moira', generation: 1, isNameHidden: false, record: { look: 'blue', feeds: 0, town: null } })
    const code = await splitOff(priya, hours(6))
    expect((await lookAt(code)).json).toEqual({
      ref: code,
      isOpened: false,
      from: { id: priya.mine.id, name: 'Priya’s', look: 'blue' },
      founder: 'moira',
      generation: 2,
      living: expect.any(Number),
    })
    const gerald = await takeHome(code.toLowerCase(), '  Gerald ')
    expect(gerald.mine).toMatchObject({ name: 'Gerald', parent: priya.mine.id, generation: 2, founder: 'moira' })
    expect((await lookAt(code)).json.isOpened).toBe(true)
  })

  it('makes one starter from one piece, however many open it at once', async () => {
    const code = await splitOff(priya, hours(6))
    const crowd = await Promise.all([1, 2, 3, 4].map(() => guest()))
    const answers = await Promise.all(crowd.map(session => ask(session, 'take-home', { ref: code, name: 'Gerald' })))
    expect(answers.map(({ status }) => status).sort()).toEqual([201, 409, 409, 409])
    expect(refusal(answers.find(({ status }) => status === 409)!)).toEqual([409, 'already-opened'])
    expect((await family(priya)).relatives.filter(({ parent }) => parent === priya.mine.id)).toHaveLength(1)
  })

  it('gives the first answer again when the same thing is asked twice', async () => {
    const code = await splitOff(priya, hours(6))
    const session = await guest()
    const first = await ask(session, 'take-home', { ref: code, name: 'Gerald' }, { key: 'the-same-key' })
    const again = await ask(session, 'take-home', { ref: code, name: 'Gerald' }, { key: 'the-same-key' })
    expect(again.json).toEqual(first.json)
  })

  it('is one each, even with two taps at once', async () => {
    const session = await guest()
    const answers = await Promise.all(['Gerald', 'Geraldine'].map(name => ask(session, 'take-home', { ref: 'moira', name })))
    expect(answers.map(({ status }) => status).sort()).toEqual([201, 409])
    expect(refusal(await ask(session, 'take-home', { ref: 'ted', name: 'Another' }))).toEqual([409, 'one-each'])
  })

  it('can’t be done with a name that isn’t fit for a label, whatever the app thinks', async () => {
    const session = await guest()
    const code = await splitOff(priya, hours(6))
    for (const name of ['', 'Big Shit', 'Gerald the Seventh', 'gerald.com', '07700 900123', undefined, { a: 1 }])
      expect(refusal(await ask(session, 'take-home', { ref: code, name })), String(name)).toEqual([400, 'bad-name'])
    expect((await lookAt(code)).json.isOpened).toBe(false)
  })

  it('needs a real piece', async () => {
    const session = await guest()
    for (const ref of ['ABCD2345', 'nobody', '', undefined, 7])
      expect(refusal(await ask(session, 'take-home', { ref, name: 'Gerald' })), String(ref)).toEqual([404, 'no-such-piece'])
    expect(refusal(await lookAt('ABCD2345'))).toEqual([404, 'no-such-piece'])
  })

  it('needs a player, but looking doesn’t', async () => {
    const before = await payload.count({ collection: 'users', overrideAccess: true })
    expect((await call('GET', '/api/game/orphan')).status).toBe(200)
    expect((await payload.count({ collection: 'users', overrideAccess: true })).totalDocs).toBe(before.totalDocs)
    for (const what of ['mine', 'take-home', 'jar', 'split', 'family', 'rename', 'report'])
      expect((await call('POST', `/api/game/${what}`, { body: {}, headers: { 'idempotency-key': what } })).status, what).toBe(401)
  })
})

describe('splitting', () => {
  it('goes by the server’s clock, and no quicker than anybody’s can double', async () => {
    expect(refusal(await ask(priya.session, 'split'))).toEqual([409, 'too-soon'])
    expect(refusal(await ask(priya.session, 'split', {}, { at: hours(4.9) }))).toEqual([409, 'too-soon'])
    await splitOff(priya, hours(5.1))
    expect(refusal(await ask(priya.session, 'split', { to: 'shelf' }, { at: hours(10) }))).toEqual([409, 'too-soon'])
    await splitOff(priya, hours(10.2))
  })

  it('makes one piece when it is asked twice at once', async () => {
    const answers = await Promise.all([1, 2, 3].map(() => ask(priya.session, 'split', {}, { at: hours(6) })))
    expect(answers.map(({ status }) => status).sort()).toEqual([201, 409, 409])
    expect((await family(priya, hours(6))).waiting).toHaveLength(1)
  })

  it('is refused to somebody with nothing in the jar', async () => {
    expect(refusal(await ask(await guest(), 'split'))).toEqual([404, 'nobody-home'])
  })
})

describe('the orphans’ shelf', () => {
  // Nothing on it but what each test puts there.
  beforeEach(async () => {
    await payload.delete({ collection: 'gifts', where: { openedAt: { exists: false } }, overrideAccess: true })
  })

  it('has a piece on it at once if it was left there, or a week after nobody opened it', async () => {
    const now = hours(6)
    const sent = await splitOff(priya, now)
    expect((await orphan(now + 6 * DAY)).ref).not.toBe(sent)
    expect((await orphan(now + 7 * DAY + 1000)).ref).toBe(sent)

    const left = await splitOff(await takeHome('moira', 'Bubbles'), now, 'shelf')
    expect((await orphan(now + HOUR)).ref).toBe(left)
    const stranger = await takeHome(left, 'Stodge', now + HOUR)
    expect(stranger.mine.founder).toBe('moira')
    expect((await orphan(now + HOUR)).ref).not.toBe(left)
  })

  it('still lets the friend open the link until somebody has taken it', async () => {
    const now = hours(6)
    const code = await splitOff(priya, now)
    expect((await takeHome(code, 'Late', now + 30 * DAY)).mine.parent).toBe(priya.mine.id)
    expect(refusal(await ask(await guest(), 'take-home', { ref: code, name: 'Later' }))).toEqual([409, 'already-opened'])
  })

  it('is never empty: the game has a piece of one of its own, from the biggest family with room', async () => {
    const piece = await orphan()
    expect(piece).toMatchObject({ ref: 'moira', isOpened: false, from: { name: null, look: 'green' }, generation: 1 })
    expect(piece.living).toBeGreaterThan(0)
    expect(piece.living).toBeLessThan(FAMILY.niceSize)
  })
})

describe('a new phone', () => {
  it('gets him back as he was last seen', async () => {
    const { mine } = (await ask(priya.session, 'mine')).json
    expect(mine).toEqual(priya.mine)
    expect((await ask(await guest(), 'mine')).json).toEqual({ mine: null })
    await giveTo(priya, 'Gerald', hours(6))
  })
})
