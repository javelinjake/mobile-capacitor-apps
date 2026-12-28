import type { Payload } from 'payload'
import type { Session } from './harness'
import { starTimes, starTimesOf } from '@ld/one-lap-core'
import { beforeAll, describe, expect, it } from 'vitest'
import { roughMap } from '../../cms/race/tracks'
import { boot, call, guest } from './harness'
import { ask, buySeason, driver, idOf, joinCrew, lapBy, loadTracks, sendLap, startCrew, THURSDAY, trackFor } from './race-helpers'

const WEDNESDAY = '2026-12-23'
const FRIDAY = '2026-12-25'

let payload: Payload
let leah: Session

const lapsOf = async (session: Session) => (await payload.find({ collection: 'laps', where: { owner: { equals: session.user!.id } }, overrideAccess: true, depth: 0 })).docs

beforeAll(async () => {
  payload = await boot()
  await loadTracks(payload, ['2026-12-01', WEDNESDAY, THURSDAY, FRIDAY])
  leah = await driver('Leah')
})

describe('today', () => {
  it('needs a session', async () => {
    for (const path of ['/race/today', '/race/lap', '/race/track', '/race/past', '/race/levels', '/race/me', '/race/share', '/race/shared'])
      expect((await call('POST', `/api${path}`, { body: {} })).status, path).toBe(401)
  })

  it('sends the day\'s track, when it closes and who you are', async () => {
    const { json, status } = await ask(leah, '/race/today')
    expect(status).toBe(200)
    expect(json).toMatchObject({ day: THURSDAY, closesAt: Date.parse('2026-12-25T00:00:00Z'), track: { name: trackFor(THURSDAY).name, points: trackFor(THURSDAY).points, quick: trackFor(THURSDAY).quick, stars: starTimesOf(trackFor(THURSDAY).quick) }, me: { id: idOf(leah), name: 'Leah', seasons: [] }, crews: [], laps: [] })
  })

  it('changes at midnight in the UK', async () => {
    expect((await ask(leah, '/race/today', {}, '2026-12-24T23:59:59Z')).json.track.id).toBe(THURSDAY)
    expect((await ask(leah, '/race/today', {}, '2026-12-25T00:00:00Z')).json.track.id).toBe(FRIDAY)
  })

  it('never gives away tomorrow\'s, whoever asks and however', async () => {
    const owner = await guest()
    await buySeason(payload, owner)
    for (const [path, body] of [['/race/track', { track: FRIDAY }], ['/race/lap', { track: FRIDAY, changes: lapBy('quick', FRIDAY).changes }]] as const) {
      const answer = await ask(owner, path, body)
      expect(answer.status, path).toBe(404)
      // The same as for a day that has no track, so it does not even say there is one.
      expect(answer.json).toEqual((await ask(owner, path, { ...body, track: '2031-01-01' })).json)
    }
    const everything = JSON.stringify([
      (await ask(owner, '/race/today')).json,
      (await ask(owner, '/race/past')).json,
      (await owner.get(`/api/tracks?where[key][equals]=${FRIDAY}`)).json,
      (await owner.get('/api/tracks')).json,
    ])
    expect(everything).not.toContain(trackFor(FRIDAY).name)
    expect(everything).not.toContain(FRIDAY)
  })

  it('says so on a day with no track', async () => {
    expect((await ask(leah, '/race/today', {}, '2027-06-01T12:00:00Z')).json.track).toBeNull()
  })
})

describe('sending a lap', () => {
  it('works the time out from the steering', async () => {
    const { json, status } = await sendLap(leah, 'ordinary')
    expect(status, JSON.stringify(json)).toBe(200)
    expect(json).toMatchObject({ steps: lapBy('ordinary').steps, isKept: true, isLate: false })
    expect(json.laps).toMatchObject([{ userId: idOf(leah), steps: lapBy('ordinary').steps, isAfter: false }])
  })

  it('takes no notice of a time that comes with it', async () => {
    const answer = await ask(leah, '/race/lap', { track: THURSDAY, changes: lapBy('ordinary').changes, steps: 1, time: 0.1 })
    expect(answer.json.steps).toBe(lapBy('ordinary').steps)
  })

  it('never lets a slower lap replace a quicker one, whichever way they arrive', async () => {
    const kofi = await guest()
    await Promise.all([sendLap(kofi, 'ordinary'), sendLap(kofi, 'quick'), sendLap(kofi, 'ordinary'), sendLap(kofi, 'quick')])
    expect((await lapsOf(kofi)).map(lap => lap.steps)).toEqual([lapBy('quick').steps])
    expect((await sendLap(kofi, 'ordinary')).json).toMatchObject({ isKept: false, steps: lapBy('ordinary').steps })
    expect((await lapsOf(kofi)).map(lap => lap.steps)).toEqual([lapBy('quick').steps])
  })

  it('keeps the first of two laps in the same time, so sending one again does not lose a tie', async () => {
    const sana = await guest()
    await sendLap(sana, 'quick', { at: '2026-12-24T09:00:00Z' })
    expect((await sendLap(sana, 'quick', { at: '2026-12-24T19:00:00Z' })).json.isKept).toBe(false)
    expect((await lapsOf(sana))[0]!.setAt).toBe('2026-12-24T09:00:00.000Z')
  })

  it('keeps the slower car\'s laps apart', async () => {
    const mo = await guest()
    await sendLap(mo, 'quick')
    const { json } = await sendLap(mo, 'quick', { pace: 'slower' })
    expect(json.isKept).toBe(true)
    expect(json.steps).toBe(lapBy('quick', THURSDAY, 'slower').steps)
    expect((await lapsOf(mo)).map(lap => lap.pace).sort()).toEqual(['normal', 'slower'])
  })

  it('refuses steering that is not a lap', async () => {
    const good = lapBy('quick').changes
    for (const changes of [undefined, 'left', [[0, 2]], [[10, 1], [5, 0]], [[-1, 1]], [[1.5, 1]], [...good, [20_000, 1]], [[0, 1]], Array.from({ length: 4001 }, (_, i) => [i, i % 2])]) {
      const answer = await ask(leah, '/race/lap', { track: THURSDAY, changes })
      expect(answer.status, JSON.stringify(changes)?.slice(0, 40)).toBe(422)
      expect(answer.json.errors[0].data.code).toBe('bad-lap')
    }
  })
})

describe('midnight', () => {
  it('counts a lap started at 23:59:50 for the day it was started', async () => {
    const jo = await guest()
    // It crosses the line about 13 seconds into Friday.
    const seconds = lapBy('quick').steps / 120
    const at = new Date(Date.parse('2026-12-24T23:59:50Z') + seconds * 1000 + 800).toISOString()
    expect(at > '2026-12-25T00:00:05Z').toBe(true)
    const { json, status } = await sendLap(jo, 'quick', { at })
    expect(status, JSON.stringify(json)).toBe(200)
    expect(json).toMatchObject({ track: THURSDAY, isKept: true, isLate: false })
    // Their next lap is on the new track.
    expect((await ask(jo, '/race/today', {}, at)).json).toMatchObject({ day: FRIDAY, laps: [] })
  })

  it('takes a lap that could not be sent for an hour, and marks it late', async () => {
    const jo = await guest()
    expect((await sendLap(jo, 'quick', { at: '2026-12-25T00:40:00Z' })).json).toMatchObject({ isKept: true, isLate: true })
    expect((await lapsOf(jo))[0]).toMatchObject({ isLate: true, isAfter: false })
  })

  it('refuses it after that, unless they have the season, and then it is only for them', async () => {
    const [jo, owner] = [await driver('Jo'), await driver('Olu')]
    const late = { at: '2026-12-25T01:00:01Z' }
    const refused = await sendLap(jo, 'quick', late)
    expect(refused.status).toBe(403)
    expect(refused.json.errors[0].data.code).toBe('season-needed')

    const crew = await startCrew(owner, 'Night owls')
    await joinCrew(jo, crew.code)
    await sendLap(jo, 'ordinary')
    await buySeason(payload, owner)
    expect((await sendLap(owner, 'quick', late)).json).toMatchObject({ isKept: true, isLate: false })
    expect((await ask(owner, '/race/track', { track: THURSDAY }, late.at)).json.laps).toHaveLength(2)

    // Quicker than Jo, but driven after the day closed: no points, and Jo cannot see it.
    const week = (await ask(jo, '/crew/week', { crewId: crew.id }, late.at)).json
    expect(week.rows.map((row: { userId: string, total: number }) => [row.userId, row.total])).toEqual([[idOf(jo), 2], [idOf(owner), 0]])
    await buySeason(payload, jo)
    expect((await ask(jo, '/race/track', { track: THURSDAY }, late.at)).json.laps.map((lap: { userId: string }) => lap.userId)).toEqual([idOf(jo)])
  })

  it('has one UK day when the clocks change', async () => {
    // Midnight in British Summer Time is 23:00 UTC the day before.
    expect((await ask(leah, '/race/today', {}, '2027-03-28T22:59:00Z')).json.day).toBe('2027-03-28')
    expect((await ask(leah, '/race/today', {}, '2027-03-28T23:00:00Z')).json.day).toBe('2027-03-29')
  })
})

describe('past tracks', () => {
  it('shows finished days as rough maps, with your best on each', async () => {
    const { json } = await ask(leah, '/race/past', {}, '2026-12-25T12:00:00Z')
    expect(json).toMatchObject({ isOwned: false, season: { id: 'winter-2026', name: 'Winter' } })
    expect(json.seasons.map((season: { id: string }) => season.id)).toEqual(['winter-2026'])
    expect(json.tracks.map((track: { day: string, steps: number | null }) => [track.day, track.steps])).toEqual([[THURSDAY, lapBy('ordinary').steps], [WEDNESDAY, null], ['2026-12-01', null]])
    expect(json.tracks[0].stars).toEqual(starTimes(trackFor(THURSDAY).quick.normal.steps))
    expect(json.tracks[0].map).toEqual(roughMap(trackFor(THURSDAY).points))
    expect(json.tracks[0].map.length).toBeLessThan(trackFor(THURSDAY).points.length / 7)
  })

  it('only gives an old track to somebody with its season', async () => {
    const buyer = await guest()
    expect((await ask(buyer, '/race/track', { track: WEDNESDAY })).status).toBe(403)
    expect((await ask(buyer, '/race/track', { track: THURSDAY })).status).toBe(200)
    await buySeason(payload, buyer)
    expect((await ask(buyer, '/race/track', { track: WEDNESDAY })).json.track.points).toEqual(trackFor(WEDNESDAY).points)
    expect((await ask(buyer, '/race/past')).json.isOwned).toBe(true)
  })

  it('takes nonsense for a day without falling over', async () => {
    for (const day of [undefined, 7, 'yesterday', '2026-13-45', ['2026-12-24'], { equals: THURSDAY }])
      expect((await ask(leah, '/race/track', { track: day })).status, JSON.stringify(day)).toBe(404)
  })
})

describe('who you are', () => {
  it('saves a name and a free colour', async () => {
    const { json } = await ask(leah, '/race/me', { name: '  Leah   B ', colour: 'gulf-coast' })
    expect(json.me).toMatchObject({ name: 'Leah B', colour: 'gulf-coast' })
    expect((await payload.count({ collection: 'racers', where: { owner: { equals: leah.user!.id } }, overrideAccess: true })).totalDocs).toBe(1)
  })

  it('refuses a name nobody should have to read, and one that is too long', async () => {
    for (const name of ['', '   ', 'A name that is far too long', 'sh1t', 7])
      expect((await ask(leah, '/race/me', { name })).json.errors[0].data.code, String(name)).toBe('bad-name')
  })

  it('keeps the other colours for people with a season', async () => {
    const buyer = await guest()
    expect((await ask(buyer, '/race/me', { colour: 'grape' })).json.errors[0].data.code).toBe('season-needed')
    expect((await ask(buyer, '/race/me', { colour: 'beige' })).json.errors[0].data.code).toBe('bad-colour')
    await buySeason(payload, buyer)
    expect((await ask(buyer, '/race/me', { colour: 'grape' })).json.me).toMatchObject({ colour: 'grape', seasons: ['winter-2026'] })
  })
})

describe('sharing a lap', () => {
  it('makes one link for a day, which opens that lap and nothing else', async () => {
    const [sender, reader] = [await driver('Dev'), await guest()]
    await sendLap(sender, 'ordinary')
    const { token } = (await ask(sender, '/race/share', { day: THURSDAY })).json
    expect((await ask(sender, '/race/share', { day: THURSDAY })).json.token).toBe(token)

    const { json } = await ask(reader, '/race/shared', { token })
    expect(json).toEqual({ now: Date.parse('2026-12-24T12:00:00Z'), driver: { name: 'Dev', colour: expect.any(String) }, day: THURSDAY, trackName: trackFor(THURSDAY).name, pace: 'normal', steps: lapBy('ordinary').steps, changes: lapBy('ordinary').changes })
    expect(JSON.stringify(json)).not.toContain(`"${idOf(sender)}"`)

    // Quicker since: the link now says so.
    await sendLap(sender, 'quick')
    expect((await ask(reader, '/race/shared', { token })).json.steps).toBe(lapBy('quick').steps)
    // And once the day has closed, there is a time but nobody to race.
    expect((await ask(reader, '/race/shared', { token }, '2026-12-25T09:00:00Z')).json).toMatchObject({ steps: lapBy('quick').steps, changes: null })
  })

  it('needs a name and a lap', async () => {
    const nobody = await guest()
    expect((await ask(nobody, '/race/share', { day: THURSDAY })).json.errors[0].data.code).toBe('name-needed')
    expect((await ask(nobody, '/race/share', { day: THURSDAY, name: 'Bo' })).json.errors[0].data.code).toBe('lap-missing')
  })

  it('answers a wrong link plainly', async () => {
    for (const token of [undefined, '', 'nope', 'aaaaaaaaaaaaaaaa', { exists: true }])
      expect((await ask(leah, '/race/shared', { token })).status).toBe(404)
  })
})
