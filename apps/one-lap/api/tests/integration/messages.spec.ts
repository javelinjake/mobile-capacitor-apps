import type { FcmSender, PushMessage } from '@ld/backend'
import type { Payload } from 'payload'
import type { Session } from './harness'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { setSenderForTests } from '../../cms/messages/tell'
import { boot, call, guest } from './harness'
import { driver, idOf, joinCrew, lapBy, loadTracks, sendLap, startCrew, THURSDAY, trackFor } from './race-helpers'

let payload: Payload
const sent: Array<{ token: string, message: PushMessage }> = []
const sender: FcmSender = {
  send: async (token, message) => {
    sent.push({ token, message })
    return 'sent'
  },
}

async function withPhone(name: string): Promise<Session> {
  const session = await driver(name)
  await session.post('/api/actions/push/register', { token: `phone-${idOf(session)}`, platform: 'ios' })
  return session
}
const heardBy = (session: Session) => sent.filter(one => one.token === `phone-${idOf(session)}`).map(one => one.message.body)
const tick = async (at: string) => (await call('GET', '/api/cron/race-tick', { origin: null, headers: { 'authorization': 'Bearer test-cron-secret', 'x-debug-now': at } })).json

beforeAll(async () => {
  payload = await boot()
  setSenderForTests(sender)
  await loadTracks(payload, ['2026-12-21', '2026-12-23', THURSDAY, '2026-12-28'])
})
beforeEach(() => {
  sent.length = 0
})
afterAll(() => setSenderForTests(undefined))

describe('what is asked of a phone', () => {
  it('is one message a day at most, each kind with its own switch, and quiet from eleven', async () => {
    const leah = await withPhone('Leah')
    expect((await leah.post('/api/actions/notifications/prefs', {})).json).toEqual({ types: ['lost-first', 'two-hours-left', 'week-won'], disabledTypes: [], quietHours: { start: '23:00', end: '08:00' }, timeZone: 'Europe/London', maxPerDay: 1 })
  })

  it('stops at one, whoever goes past them', async () => {
    const [leah, kofi, sana] = [await withPhone('Leah'), await withPhone('Kofi'), await withPhone('Sana')]
    const crew = await startCrew(leah, 'One a day')
    await joinCrew(kofi, crew.code)
    await joinCrew(sana, crew.code)
    await sendLap(leah, 'firstGo')
    await sendLap(kofi, 'ordinary')
    await sendLap(leah, 'quick')
    expect(heardBy(leah)).toHaveLength(1)
    // Kofi has had one, so Leah going past again later is not a second.
    expect(heardBy(kofi)).toHaveLength(1)
    await tick(`${THURSDAY}T22:00:00Z`)
    expect(heardBy(leah)).toHaveLength(1)
  })
})

describe('losing first place', () => {
  it('is told to whoever had it, once, and to nobody else', async () => {
    const [leah, kofi, sana] = [await withPhone('Leah'), await withPhone('Kofi'), await withPhone('Sana')]
    const crew = await startCrew(leah, 'First place')
    const other = await startCrew(kofi, 'Same people')
    await joinCrew(kofi, crew.code)
    await joinCrew(sana, crew.code)
    await joinCrew(leah, other.code)
    await sendLap(sana, 'firstGo')
    await sendLap(kofi, 'ordinary')
    expect(heardBy(sana)).toHaveLength(1)
    expect(heardBy(kofi)).toEqual([])
    sent.length = 0

    await sendLap(leah, 'quick')
    const gap = (lapBy('ordinary').steps - lapBy('quick').steps) / 120
    expect(heardBy(kofi)).toHaveLength(1)
    expect(heardBy(kofi)[0]).toMatch(/^Leah’s just gone \d+\.\d\d quicker than you\.$/)
    expect(Number(heardBy(kofi)[0]!.match(/[\d.]+\d/)![0])).toBeCloseTo(gap, 1)
    expect(heardBy(sana)).toEqual([])
    expect(heardBy(leah)).toEqual([])

    // Sending the same lap again is not news.
    await sendLap(leah, 'quick')
    expect(heardBy(kofi)).toHaveLength(1)
  })

  it('is not news when they were already in front', async () => {
    const [leah, kofi] = [await withPhone('Leah'), await withPhone('Kofi')]
    const crew = await startCrew(leah, 'In front')
    await joinCrew(kofi, crew.code)
    await sendLap(kofi, 'firstGo')
    await sendLap(leah, 'ordinary')
    sent.length = 0
    await sendLap(leah, 'quick')
    expect(sent).toEqual([])
  })

  it('stays quiet at night, and when they have turned it off', async () => {
    const [leah, kofi, sana] = [await withPhone('Leah'), await withPhone('Kofi'), await withPhone('Sana')]
    const crew = await startCrew(leah, 'Quiet')
    await joinCrew(kofi, crew.code)
    await joinCrew(sana, crew.code)
    await sana.post('/api/actions/notifications/update', { disabledTypes: ['lost-first'] })
    await sendLap(sana, 'firstGo')
    await sendLap(kofi, 'ordinary')
    await sendLap(leah, 'quick', { at: `${THURSDAY}T23:30:00Z` })
    expect(sent).toEqual([])
  })
})

describe('the ten o\'clock message', () => {
  it('goes to somebody in the week\'s top three who has not driven, once', async () => {
    const [leah, kofi] = [await withPhone('Leah'), await withPhone('Kofi')]
    const crew = await startCrew(leah, 'Ten o clock', '2026-12-21T09:00:00Z')
    await joinCrew(kofi, crew.code, '2026-12-21T09:00:00Z')
    await sendLap(leah, 'quick', { track: '2026-12-23', at: '2026-12-23T12:00:00Z' })
    await sendLap(kofi, 'ordinary', { track: '2026-12-23', at: '2026-12-23T12:00:00Z' })
    await sendLap(leah, 'quick')
    sent.length = 0

    expect(await tick(`${THURSDAY}T21:50:00Z`)).toMatchObject({ ok: true, lastCall: 0 })
    await tick(`${THURSDAY}T22:00:00Z`)
    expect(heardBy(kofi)).toEqual([`${trackFor(THURSDAY).name} closes at midnight. You’re on 1 point.`])
    expect(heardBy(leah)).toEqual([])
    await tick(`${THURSDAY}T22:10:00Z`)
    expect(heardBy(kofi)).toHaveLength(1)
  })

  it('leaves alone somebody with no points and no group', async () => {
    const alone = await withPhone('Alone')
    await tick(`${THURSDAY}T22:20:00Z`)
    expect(heardBy(alone)).toEqual([])
  })
})

describe('monday morning', () => {
  it('tells last week\'s winner about the wing, once', async () => {
    const [leah, kofi] = [await withPhone('Leah'), await withPhone('Kofi')]
    const crew = await startCrew(leah, 'Winners', '2026-12-21T09:00:00Z')
    await joinCrew(kofi, crew.code, '2026-12-21T09:00:00Z')
    await sendLap(leah, 'quick', { track: '2026-12-21', at: '2026-12-21T12:00:00Z' })
    await sendLap(kofi, 'ordinary', { track: '2026-12-21', at: '2026-12-21T12:00:00Z' })
    sent.length = 0

    await tick('2026-12-28T07:50:00Z')
    expect(heardBy(leah)).toEqual([])
    await tick('2026-12-28T08:00:00Z')
    await tick('2026-12-28T08:10:00Z')
    expect(heardBy(leah)).toEqual(['You won the week. Enjoy the gold wing.'])
    expect(heardBy(kofi)).toEqual([])
  })

  it('needs the timed job\'s secret', async () => {
    expect((await call('GET', '/api/cron/race-tick', { origin: null })).status).toBe(401)
    expect((await (await guest()).get('/api/cron/race-tick')).status).toBe(401)
  })
})
