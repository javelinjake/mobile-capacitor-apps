import type { SentLevel } from '@ld/one-lap-core'
import type { Payload } from 'payload'
import type { Session } from './harness'
import { LEVELS, starsFor, starTimesOf } from '@ld/one-lap-core'
import { beforeAll, describe, expect, it } from 'vitest'
import { roughMap } from '../../cms/race/tracks'
import { boot, guest } from './harness'
import { ask, buySeason, driver, idOf, joinCrew, lapBy, leaveCrew, loadTracks, sendLap, startCrew, THURSDAY, trackFor } from './race-helpers'

const ids = LEVELS.map(level => level.id)
const FIRST = 'village-1'
const SECOND = 'village-2'

let payload: Payload

const levelsFor = async (session: Session): Promise<SentLevel[]> => (await ask(session, '/race/levels')).json.levels
const levelFor = async (session: Session, id: string) => (await levelsFor(session)).find(level => level.id === id)!
const refusal = (answer: { json: { errors: Array<{ data: { code: string } }> } }) => answer.json.errors[0]!.data.code

beforeAll(async () => {
  payload = await boot()
  await loadTracks(payload, [THURSDAY, ...ids])
})

describe('the levels', () => {
  it('are free, all fifty, in order, as small maps with the times to beat', async () => {
    const { json, status } = await ask(await guest(), '/race/levels')
    expect(status).toBe(200)
    expect(json.levels.map((level: SentLevel) => level.id)).toEqual(ids)
    const { name, points, quick } = trackFor(FIRST)
    expect(json.levels[0]).toEqual({ id: FIRST, name, map: roughMap(points), stars: starTimesOf(quick), mine: { normal: null, slower: null }, mates: [] })
  })

  it('open one at a time: a lap of a closed one is refused, and a star opens it', async () => {
    const jo = await guest()
    // Quick enough for three stars, and still refused: what counts is the track before.
    const early = await sendLap(jo, 'quick', { track: SECOND })
    expect(early.status).toBe(403)
    expect(refusal(early)).toBe('level-locked')
    expect(early.json.errors[0].message).toContain(trackFor(FIRST).name)
    expect((await levelFor(jo, SECOND)).mine.normal).toBeNull()

    // Round, but too slowly for a star.
    expect(starsFor(lapBy('firstGo', FIRST).steps, starTimesOf(trackFor(FIRST).quick).normal)).toBe(0)
    expect((await sendLap(jo, 'firstGo', { track: FIRST })).json).toMatchObject({ track: FIRST, isKept: true })
    expect((await sendLap(jo, 'quick', { track: SECOND })).status).toBe(403)

    // A star, and then the same lap is taken.
    expect((await sendLap(jo, 'ordinary', { track: FIRST })).json.isKept).toBe(true)
    expect((await sendLap(jo, 'quick', { track: SECOND })).json).toMatchObject({ track: SECOND, steps: lapBy('quick', SECOND).steps, isKept: true, isLate: false })
    expect((await levelFor(jo, SECOND)).mine).toEqual({ normal: lapBy('quick', SECOND).steps, slower: null })
  })

  it('count a star in the slower car, against its own times', async () => {
    const jo = await guest()
    expect((await sendLap(jo, 'quick', { track: FIRST, pace: 'slower' })).status).toBe(200)
    expect((await levelFor(jo, FIRST)).mine).toEqual({ normal: null, slower: lapBy('quick', FIRST, 'slower').steps })
    expect((await sendLap(jo, 'quick', { track: SECOND })).status).toBe(200)
  })

  it('open the next cup at eighteen stars, and not before', async () => {
    const jo = await guest()
    for (const id of ids.slice(0, 5))
      expect((await sendLap(jo, 'quick', { track: id })).status, id).toBe(200)
    const answer = await sendLap(jo, 'quick', { track: 'harbour-1' })
    expect(refusal(answer)).toBe('level-locked')
    expect(answer.json.errors[0].message).toContain('18 stars from the Village Cup')
    expect((await sendLap(jo, 'quick', { track: ids[5]! })).status).toBe(200)
    expect((await sendLap(jo, 'quick', { track: 'harbour-1' })).status).toBe(200)
    expect((await sendLap(jo, 'quick', { track: 'harbour-3' })).status).toBe(403)
  })

  it('let a phone fetch one that is not open yet, to have it before the signal goes', async () => {
    const { json, status } = await ask(await guest(), '/race/track', { track: SECOND })
    expect(status).toBe(200)
    expect(json).toMatchObject({ track: { id: SECOND, feel: 'Quick and open', points: trackFor(SECOND).points, quick: trackFor(SECOND).quick }, laps: [] })
  })

  it('are not found by a name that is nearly one', async () => {
    const jo = await guest()
    for (const track of ['village-0', 'village-11', 'village', 'Village-1', 'constructor', ['village-1'], { equals: FIRST }])
      expect((await ask(jo, '/race/track', { track })).status, JSON.stringify(track)).toBe(404)
  })
})

describe('mates on the levels', () => {
  it('show who has driven each, and give their ghost, to their groups and nobody else', async () => {
    const [leah, marcus, stranger] = [await driver('Leah'), await driver('Marcus'), await driver('Sid')]
    const crew = await startCrew(leah, 'Paddock')
    await joinCrew(marcus, crew.code)
    // Not the quick robot's: everybody is sent that one, for the pace car.
    await sendLap(leah, 'ordinary', { track: FIRST })
    await sendLap(marcus, 'firstGo', { track: FIRST })

    expect((await levelFor(marcus, FIRST)).mates).toEqual([idOf(leah)])
    expect((await levelFor(marcus, SECOND)).mates).toEqual([])
    const { json } = await ask(marcus, '/race/track', { track: FIRST })
    expect(json.laps.find((lap: { userId: string }) => lap.userId === idOf(leah))).toMatchObject({ steps: lapBy('ordinary', FIRST).steps, changes: lapBy('ordinary', FIRST).changes, isAfter: false })

    expect((await levelFor(stranger, FIRST)).mates).toEqual([])
    const seen = JSON.stringify([(await ask(stranger, '/race/levels')).json, (await ask(stranger, '/race/track', { track: FIRST })).json])
    expect(seen).not.toContain('Leah')
    expect(seen).not.toContain(JSON.stringify(lapBy('ordinary', FIRST).changes))

    // And no longer to somebody who has left.
    await leaveCrew(marcus, crew.id)
    expect((await levelFor(marcus, FIRST)).mates).toEqual([])
  })

  it('are worth nothing in the week, and never in the day\'s table or the past', async () => {
    const jo = await driver('Jo')
    const crew = await startCrew(jo, 'Just me')
    await buySeason(payload, jo)
    await sendLap(jo, 'quick', { track: FIRST })
    expect((await ask(jo, '/race/today')).json.laps).toEqual([])
    const week = (await ask(jo, '/crew/week', { crewId: crew.id }, '2026-12-25T12:00:00Z')).json
    expect(week.rows.map((row: { total: number }) => row.total)).toEqual([0])
    expect((await ask(jo, '/race/past', {}, '2026-12-25T12:00:00Z')).json.tracks.map((track: { day: string, steps: number | null }) => [track.day, track.steps])).toEqual([[THURSDAY, null]])
  })

  it('have no link to share, because a link talks about a day', async () => {
    const jo = await driver('Jo')
    await sendLap(jo, 'quick', { track: FIRST })
    expect(refusal(await ask(jo, '/race/share', { day: FIRST }))).toBe('lap-missing')
  })
})
