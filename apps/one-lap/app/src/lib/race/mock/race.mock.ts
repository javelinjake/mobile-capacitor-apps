import type { Crew, Driver, LapResponse, Me, Pace, PastTrack, RaceLap, RefusalCode, TrackId, TrackTable, WeekRow } from '@ld/one-lap-core'
import type { DrivenLap, RaceApi } from '../race-api.types'
import type { Mate } from './mates'
import type { MockCrew, MockLap, World } from './world'
import { ApiError } from '@ld/api-client'
import { arrivalOf, closesAt, daysOf, daysOfWeek, isLevelOpen, levelById, MOST_IN_A_CREW, raceDay, rankLaps, replay, seasonById, seasonOf, weekOf, weekTable, winnersOf } from '@ld/one-lap-core'
import { addDays, isDayKey } from '@ld/utils/date/local-time'
import { mockNow } from './clock'
import { mockLevels, mockStars } from './levels'
import { mateLap, mateLevelLap, MATES, mockTrack, PAST_YOU, STRANGER } from './mates'
import { changeWorld, MY_ID, openCrews, readWorld } from './world'

// The server's part, played on the phone: the same rules from the same package, with robots for mates.

function refuse(code: RefusalCode, message: string, status = 400): never {
  throw new ApiError(status, message, { errors: [{ message, data: { code } }] })
}

/** Every call goes through here, so with no signal every one fails the way a real one would. */
async function reach(): Promise<number> {
  await new Promise(resolve => setTimeout(resolve, 20))
  if (!navigator.onLine)
    throw new TypeError('Failed to fetch')
  return mockNow()
}

function myLaps(world: World, id: TrackId, now: number): RaceLap[] {
  const kept = world.laps.filter(lap => lap.track === id).map(({ track: _, ...lap }) => lap)
  const old = world.hasPast && !levelById(id) && id < world.began ? mateLap(PAST_YOU, id, 'normal', now) : null
  return old && !kept.some(lap => lap.pace === 'normal' && !lap.isAfter) ? [...kept, { ...old, userId: MY_ID }] : kept
}

function lapsOn(world: World, crews: readonly MockCrew[], id: TrackId, now: number, pace?: Pace): RaceLap[] {
  const ids = new Set(crews.flatMap(crew => crew.members.map(member => member.userId)))
  const lapOf = (mate: Mate, one: Pace) => (levelById(id) ? mateLevelLap(mate, id, one) : mateLap(mate, id, one, now)) ?? []
  const theirs = MATES.filter(mate => ids.has(mate.id)).flatMap(mate => (['normal', 'slower'] as const).flatMap(one => lapOf(mate, one)))
  return [...myLaps(world, id, now), ...theirs].filter(lap => pace === undefined || lap.pace === pace)
}

function crewWeek(world: World, crew: MockCrew, monday: string, pace: Pace, now: number): WeekRow[] {
  const today = raceDay(now)
  return weekTable(crew.members, daysOfWeek(monday), day => (day < today ? rankLaps(lapsOn(world, [crew], day, now, pace).filter(lap => !lap.isAfter)) : []))
}

const lastMonday = (now: number) => addDays(weekOf(raceDay(now)), -7)

const sentCrews = (world: World, now: number): Crew[] => world.crews.map(crew => ({ ...crew, winners: winnersOf(crewWeek(world, crew, lastMonday(now), 'normal', now)) }))

const sentMe = ({ me }: World): Me => ({ id: MY_ID, ...me })

function driversIn(world: World, crews: readonly MockCrew[]): Driver[] {
  const ids = new Set(crews.flatMap(crew => crew.members.map(member => member.userId)))
  const { id, name, colour } = sentMe(world)
  return [{ id, name, colour }, ...MATES.filter(mate => ids.has(mate.id)).map(mate => ({ id: mate.id, name: mate.name, colour: mate.colour }))]
}

function tableOf(world: World, id: TrackId, now: number): TrackTable {
  return { me: sentMe(world), drivers: driversIn(world, world.crews), crews: sentCrews(world, now), laps: lapsOn(world, world.crews, id, now) }
}

function requireSeason(world: World, day: string, now: number, message: string) {
  if (day !== raceDay(now) && !world.me.seasons.includes(seasonOf(day).id))
    refuse('season-needed', message, 403)
}

function giveName(myName: string | undefined) {
  const name = myName?.trim()
  if (name)
    changeWorld(world => ({ ...world, me: { ...world.me, name } }))
  else if (readWorld().me.name === null)
    refuse('name-needed', 'Say who you are first, so your mates know it’s you.')
}

function keepLap(lap: MockLap): boolean {
  const { laps } = readWorld()
  const same = (one: MockLap) => one.track === lap.track && one.pace === lap.pace && one.isAfter === lap.isAfter
  const before = laps.find(same)
  if (before && before.steps <= lap.steps)
    return false
  changeWorld(world => ({ ...world, laps: [...world.laps.filter(one => !same(one)), lap] }))
  return true
}

/** A level, or a day that has come. Anything else has no track, as far as anybody is told. */
function requireTrack(id: TrackId, now: number) {
  if (!levelById(id) && (!isDayKey(id) || id > raceDay(now)))
    refuse('no-track', 'There is no track for that day.', 404)
}

function takeLap({ track: id, pace, changes }: DrivenLap, now: number): LapResponse {
  requireTrack(id, now)
  const steps = replay(mockTrack(id), changes, pace) ?? refuse('bad-lap', 'That steering doesn’t get round the track.', 422)
  const level = levelById(id)
  if (level && !isLevelOpen(level, mockStars(readWorld())))
    refuse('level-locked', 'That track isn’t open yet.', 403)
  const arrival = level ? 'counts' : arrivalOf(id, now, steps)
  if (arrival === 'over')
    requireSeason(readWorld(), id, now, `${mockTrack(id).name} has closed.`)
  const isLate = arrival === 'late'
  const isKept = keepLap({ track: id, userId: MY_ID, pace, steps, changes, setAt: new Date(now).toISOString(), isLate, isAfter: arrival === 'over' })
  return { now, track: id, steps, isKept, isLate, ...tableOf(readWorld(), id, now) }
}

function crewFor(code: string): MockCrew {
  const wanted = code.trim().toLowerCase()
  const crew = [...readWorld().crews, ...openCrews()].find(one => one.code.toLowerCase() === wanted)
  return crew ?? refuse('invite-missing', 'That code doesn’t open a group. Check it, or ask for a new link.', 404)
}

const MESSAGE_TYPES = ['lost-first', 'two-hours-left', 'week-won']

export const mockRaceApi: RaceApi = {
  async today() {
    const now = await reach()
    const day = raceDay(now)
    return { now, day, closesAt: closesAt(day), track: mockTrack(day), ...tableOf(readWorld(), day, now) }
  },
  async track(id) {
    const now = await reach()
    requireTrack(id, now)
    if (!levelById(id))
      requireSeason(readWorld(), id, now, 'That track comes with the season.')
    return { now, track: mockTrack(id), ...tableOf(readWorld(), id, now) }
  },
  async levels() {
    const now = await reach()
    const world = readWorld()
    return { now, me: sentMe(world), drivers: driversIn(world, world.crews), crews: sentCrews(world, now), levels: mockLevels(world, world.crews) }
  },
  async sendLap(lap) {
    return takeLap(lap, await reach())
  },
  async past(id) {
    const now = await reach()
    const world = readWorld()
    const season = seasonById(id) ?? seasonOf(raceDay(now))
    const tracks = daysOf(season).filter(day => day < raceDay(now)).reverse().map((day): PastTrack => {
      const { name, points, stars } = mockTrack(day)
      const mine = myLaps(world, day, now).filter(lap => lap.pace === 'normal').map(lap => lap.steps)
      return { day, name, map: points.filter((_, i) => i % 8 === 0), steps: mine.length > 0 ? Math.min(...mine) : null, stars: stars.normal }
    })
    const seasons = [seasonOf(raceDay(now)), ...world.me.seasons.flatMap(one => seasonById(one) ?? [])]
    return { now, season, isOwned: world.me.seasons.includes(season.id), seasons: seasons.filter((one, i) => seasons.findIndex(other => other.id === one.id) === i), tracks }
  },
  async saveMe({ name, colour }) {
    const now = await reach()
    if (name !== undefined)
      giveName(name)
    if (colour !== undefined)
      changeWorld(world => ({ ...world, me: { ...world.me, colour } }))
    return { now, me: sentMe(readWorld()) }
  },
  async shareLap({ day, name }) {
    const now = await reach()
    giveName(name)
    return { now, token: `mine${day.replaceAll('-', '')}pace` }
  },
  /** `kofi-yesterday-lap` is one whose day is over. Anything else opens Kofi's lap of today. */
  async sharedLap(token) {
    const now = await reach()
    if (token.startsWith('gone'))
      refuse('lap-missing', 'That link doesn’t go to a lap any more.', 404)
    const isOver = token.includes('yesterday')
    const day = isOver ? addDays(raceDay(now), -1) : raceDay(now)
    const lap = mateLap(STRANGER, day, 'normal', now)
    return { now, driver: { name: STRANGER.name, colour: STRANGER.colour }, day, trackName: mockTrack(day).name, pace: 'normal', steps: lap?.steps ?? 3000, changes: isOver ? null : lap?.changes ?? null }
  },
  async startCrew(name, myName) {
    const now = await reach()
    giveName(myName)
    const id = `crew-${readWorld().crews.length + 1}`
    const crew: MockCrew = { id, name: name.trim(), code: `${name.trim().split(' ')[0]!.toLowerCase()}-K7MQ2P`, members: [{ userId: MY_ID, since: raceDay(now) }] }
    const world = changeWorld(old => ({ ...old, crews: [...old.crews, crew] }))
    return { now, crewId: id, crews: sentCrews(world, now) }
  },
  async joinCrew(code, myName) {
    const now = await reach()
    giveName(myName)
    const crew = crewFor(code)
    if (crew.members.some(member => member.userId === MY_ID))
      return { now, crewId: crew.id, crews: sentCrews(readWorld(), now) }
    if (crew.members.length >= MOST_IN_A_CREW)
      throw new ApiError(409, 'That group is full.')
    const joined = { ...crew, members: [...crew.members, { userId: MY_ID, since: raceDay(now) }] }
    const world = changeWorld(old => ({ ...old, crews: [...old.crews, joined] }))
    return { now, crewId: crew.id, crews: sentCrews(world, now) }
  },
  async leaveCrew(crewId) {
    const now = await reach()
    const world = changeWorld(old => ({ ...old, crews: old.crews.filter(crew => crew.id !== crewId) }))
    return { now, crewId, crews: sentCrews(world, now) }
  },
  async previewCrew(code) {
    const now = await reach()
    const { name, members } = crewFor(code)
    return { now, name, members: members.length, isFull: members.length >= MOST_IN_A_CREW, isIn: members.some(member => member.userId === MY_ID) }
  },
  async week(crewId, pace) {
    const now = await reach()
    const world = readWorld()
    const crew = world.crews.find(one => one.id === crewId) ?? refuse('crew-missing', 'That group isn’t one of yours.', 404)
    const today = raceDay(now)
    const before = crewWeek(world, crew, lastMonday(now), pace, now)
    const winners = winnersOf(before)
    return {
      now,
      crewId,
      week: weekOf(today),
      days: daysOfWeek(weekOf(today)),
      today,
      pace,
      drivers: driversIn(world, [crew]),
      rows: crewWeek(world, crew, weekOf(today), pace, now),
      last: winners.length === 0 ? null : { winners, by: before[0]!.total - (before.find(row => row.place > 1)?.total ?? 0) },
    }
  },
  async messages() {
    await reach()
    return { types: MESSAGE_TYPES, disabledTypes: readWorld().disabledTypes, quietHours: null, timeZone: 'Europe/London', maxPerDay: 3 }
  },
  async changeMessages({ disabledTypes }) {
    if (disabledTypes)
      changeWorld(world => ({ ...world, disabledTypes }))
    return mockRaceApi.messages()
  },
}
