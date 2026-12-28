import type { Payload } from 'payload'
import type { Session } from './harness'
import { beforeAll, describe, expect, it } from 'vitest'
import { boot, call, guest } from './harness'
import { ask, buySeason, driver, idOf, joinCrew, leaveCrew, loadTracks, sendLap, startCrew, THURSDAY } from './race-helpers'

const WEEK = ['2026-12-21', '2026-12-22', '2026-12-23', THURSDAY, '2026-12-25', '2026-12-26', '2026-12-27']
const at = (day: string, time = '12:00') => `${day}T${time}:00Z`
const code = (response: { json: any }) => response.json.errors[0].data.code

let payload: Payload

beforeAll(async () => {
  payload = await boot()
  await loadTracks(payload, ['2026-12-17', ...WEEK])
})

describe('starting and joining', () => {
  it('needs a session and a name', async () => {
    for (const path of ['/crew/create', '/crew/preview', '/crew/join', '/crew/leave', '/crew/week'])
      expect((await call('POST', `/api${path}`, { body: {}, headers: { 'idempotency-key': 'x' } })).status, path).toBe(401)
    const nobody = await guest()
    expect(code(await ask(nobody, '/crew/create', { name: 'Tuesday league' }, at(THURSDAY), 'no-name'))).toBe('name-needed')
    // Refused is not done: the same tap works once they have said who they are.
    const made = await ask(nobody, '/crew/create', { name: 'Tuesday league', myName: 'Priya' }, at(THURSDAY), 'no-name')
    expect(made.status).toBe(201)
    expect(made.json.crews).toMatchObject([{ name: 'Tuesday league', members: [{ userId: idOf(nobody), since: THURSDAY }], winners: [] }])
    expect(made.json.crews[0].code).toMatch(/^tuesday-[2-9A-HJKMNP-Z]{6}$/)
  })

  it('starts one group however many times the tap arrives', async () => {
    const leah = await driver('Leah')
    const answers = await Promise.all([1, 2, 3].map(() => ask(leah, '/crew/create', { name: 'Once' }, at(THURSDAY), 'once')))
    expect(answers.some(answer => answer.status === 201)).toBe(true)
    expect((await payload.count({ collection: 'crews', where: { name: { equals: 'Once' } }, overrideAccess: true })).totalDocs).toBe(1)
  })

  it('says what a link opens, and not who is in it', async () => {
    const [leah, kofi] = [await driver('Leah'), await guest()]
    const crew = await startCrew(leah, 'Hairpin')
    const preview = await ask(kofi, '/crew/preview', { code: crew.code.toLowerCase() })
    expect(preview.json).toEqual({ now: expect.any(Number), name: 'Hairpin', members: 1, isFull: false, isIn: false })
    expect((await ask(leah, '/crew/preview', { code: crew.code })).json.isIn).toBe(true)
    expect(code(await ask(kofi, '/crew/preview', { code: 'hairpin-AAAAAA' }))).toBe('invite-missing')
    expect(code(await ask(kofi, '/crew/preview', { code: { exists: true } }))).toBe('invite-missing')
  })

  it('refuses names nobody should have to read', async () => {
    const leah = await driver('Leah')
    for (const name of ['', 'x', 'W4nkers', 'A group with much too long a name'])
      expect(code(await ask(leah, '/crew/create', { name }, at(THURSDAY), `bad-${name}`)), name).toBe('bad-name')
  })

  it('stops at twenty people', async () => {
    const leah = await driver('Leah')
    const crew = await startCrew(leah, 'Full house')
    for (let i = 0; i < 19; i++) {
      const { user } = await guest()
      await payload.create({ collection: 'crew-members', overrideAccess: true, data: { owner: user!.id, crew: Number(crew.id), since: at(THURSDAY) } })
    }
    const last = await driver('Last')
    expect((await ask(last, '/crew/preview', { code: crew.code })).json).toMatchObject({ members: 20, isFull: true })
    expect((await joinCrew(last, crew.code)).status).toBe(409)
  })
})

describe('a group\'s table', () => {
  it('shows its members\' laps to each other and to nobody else', async () => {
    const [leah, kofi, stranger] = [await driver('Leah'), await driver('Kofi'), await driver('Stranger')]
    const crew = await startCrew(leah, 'Two of us')
    await joinCrew(kofi, crew.code)
    await sendLap(leah, 'quick')
    await sendLap(kofi, 'ordinary')
    await sendLap(stranger, 'quick')

    const { json } = await ask(kofi, '/race/today')
    expect(json.laps.map((lap: { userId: string }) => lap.userId).sort()).toEqual([idOf(leah), idOf(kofi)].sort())
    expect(json.drivers.map((one: { name: string }) => one.name).sort()).toEqual(['Kofi', 'Leah'])
    expect((await ask(stranger, '/race/today')).json).toMatchObject({ crews: [], laps: [{ userId: idOf(stranger) }] })
    expect(code(await ask(stranger, '/crew/week', { crewId: crew.id }))).toBe('crew-missing')
    expect(code(await ask(stranger, '/crew/week', { crewId: { exists: true } }))).toBe('crew-missing')
    expect(code(await leaveCrew(stranger, crew.id))).toBe('crew-missing')
  })

  it('adds points up from Monday, and counts nobody before they joined', async () => {
    const [leah, kofi, sana] = [await driver('Leah'), await driver('Kofi'), await driver('Sana')]
    const monday = at(WEEK[0]!)
    const crew = await startCrew(leah, 'Points', monday)
    await joinCrew(kofi, crew.code, monday)
    await sendLap(leah, 'quick', { track: WEEK[0], at: monday })
    await sendLap(kofi, 'ordinary', { track: WEEK[0], at: monday })
    // Drives on Monday, and joins on Wednesday: that lap is hers and not the group's.
    await sendLap(sana, 'quick', { track: WEEK[0], at: monday })
    await joinCrew(sana, crew.code, at(WEEK[2]!))
    await sendLap(sana, 'quick', { track: WEEK[2], at: at(WEEK[2]!) })
    await sendLap(leah, 'ordinary', { track: WEEK[2], at: at(WEEK[2]!) })

    const { json } = await ask(kofi, '/crew/week', { crewId: crew.id }, at(THURSDAY))
    expect(json).toMatchObject({ week: WEEK[0], days: WEEK, today: THURSDAY, last: null })
    const row = (session: Session) => json.rows.find((one: { userId: string }) => one.userId === idOf(session))
    expect(row(leah)).toMatchObject({ points: [2, null, 2, null, null, null, null], total: 4, place: 1 })
    expect(row(sana)).toMatchObject({ points: [null, null, 3, null, null, null, null], total: 3, place: 2 })
    expect(row(kofi)).toMatchObject({ points: [1, null, null, null, null, null, null], total: 1, place: 3 })

    // The next Monday starts again, and Leah wears the wing.
    const next = (await ask(kofi, '/crew/week', { crewId: crew.id }, '2026-12-28T09:00:00Z')).json
    expect(next.last).toEqual({ winners: [idOf(leah)], by: 1 })
    expect(next.rows.every((one: { total: number }) => one.total === 0)).toBe(true)
    expect((await ask(kofi, '/race/today', {}, '2026-12-28T09:00:00Z')).json.crews[0].winners).toEqual([idOf(leah)])
  })

  it('has a table of its own for the slower car', async () => {
    const [leah, kofi] = [await driver('Leah'), await driver('Kofi')]
    const crew = await startCrew(leah, 'Steady')
    await joinCrew(kofi, crew.code)
    await sendLap(leah, 'quick')
    await sendLap(kofi, 'quick', { pace: 'slower' })
    const totals = async (pace: string, day = '2026-12-25') => (await ask(leah, '/crew/week', { crewId: crew.id, pace }, at(day))).json.rows.map((row: { userId: string, total: number }) => [row.userId, row.total])
    // Nobody has points for a day that is still open.
    expect((await totals('normal', THURSDAY)).map(([, total]: [string, number]) => total)).toEqual([0, 0])
    expect(await totals('normal')).toEqual([[idOf(leah), 2], [idOf(kofi), 0]])
    expect(await totals('slower')).toEqual([[idOf(kofi), 2], [idOf(leah), 0]])
  })
})

describe('leaving', () => {
  it('takes your times out of the table, and lets you come back', async () => {
    const [leah, kofi] = [await driver('Leah'), await driver('Kofi')]
    const crew = await startCrew(leah, 'In and out')
    await joinCrew(kofi, crew.code)
    await sendLap(kofi, 'quick')
    expect((await leaveCrew(kofi, crew.id)).json.crews).toEqual([])
    expect((await ask(leah, '/race/today')).json.laps).toEqual([])
    expect((await ask(kofi, '/race/today')).json.laps).toHaveLength(1)

    expect((await joinCrew(kofi, crew.code)).status).toBe(200)
    expect((await ask(leah, '/race/today')).json.laps).toHaveLength(1)
  })

  it('closes a group when the last one goes, so its link stops working', async () => {
    const [leah, kofi] = [await driver('Leah'), await driver('Kofi')]
    const crew = await startCrew(leah, 'Closing')
    await leaveCrew(leah, crew.id)
    expect(code(await ask(kofi, '/crew/preview', { code: crew.code }))).toBe('invite-missing')
    expect(code(await joinCrew(kofi, crew.code))).toBe('invite-missing')
  })

  it('is what deleting an account does, for them and not for the rest', async () => {
    const [leah, kofi] = [await driver('Leah'), await driver('Kofi')]
    const both = await startCrew(leah, 'Both')
    const alone = await startCrew(leah, 'Alone')
    await joinCrew(kofi, both.code)
    await sendLap(leah, 'quick')
    await sendLap(kofi, 'ordinary')
    await buySeason(payload, leah)

    const kept = (await leah.get('/api/account/export')).json.data
    expect(kept.laps).toHaveLength(1)
    expect(kept.racers).toMatchObject([{ name: 'Leah' }])
    expect(kept['crew-members']).toHaveLength(2)

    const gone = await leah.delete('/api/account')
    expect(gone.status, JSON.stringify(gone.json)).toBe(200)
    for (const collection of ['laps', 'racers', 'crew-members', 'entitlements'] as const)
      expect((await payload.count({ collection, where: { owner: { equals: leah.user!.id } }, overrideAccess: true })).totalDocs, collection).toBe(0)

    const { json } = await ask(kofi, '/race/today')
    expect(json.crews).toMatchObject([{ name: 'Both', members: [{ userId: idOf(kofi) }] }])
    expect(json.laps).toHaveLength(1)
    expect((await payload.findByID({ collection: 'crews', id: Number(alone.id), overrideAccess: true })).closedAt).toBeTruthy()
    expect((await payload.findByID({ collection: 'crews', id: Number(both.id), overrideAccess: true })).closedAt).toBeFalsy()
    expect((await leah.get('/api/laps')).status).toBeGreaterThanOrEqual(401)
  })
})
