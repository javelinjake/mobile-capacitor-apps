import type { Pace, SteerChange } from '@ld/one-lap-core'
import type { Payload } from 'payload'
import type { Session } from './harness'
import { allTracks } from '@ld/one-lap-content'
import { driveWithRobot, ROBOTS } from '@ld/one-lap-core'
import { importTracks } from '../../cms/race/import-tracks'
import { guest } from './harness'

/** A Thursday in the middle of the season. Tests choose the server's clock, so they read the same all year. */
export const THURSDAY = '2026-12-24'
export const NOON = `${THURSDAY}T12:00:00Z`

const tracks = new Map(allTracks().map(track => [track.day, track]))
export const trackFor = (day: string) => tracks.get(day)!

/** Puts some days' tracks in the database, as `cms:tracks` does. The clock is before the season, so none is raced yet. */
export function loadTracks(payload: Payload, days: string[]) {
  return importTracks(payload, days.map(trackFor), Date.parse('2026-11-01T12:00:00Z'))
}

/** Asks the server something at a moment of the test's choosing. */
export function ask(session: Session, path: string, body: Record<string, unknown> = {}, at = NOON, key?: string) {
  return session.post(`/api${path}`, body, { headers: { 'x-debug-now': at, ...(key ? { 'idempotency-key': key } : {}) } })
}

export interface Driven { steps: number, changes: SteerChange[] }

const driven = new Map<string, Driven>()

/** A real lap of a day's track by one of the three robots. `quick` beats `ordinary`, which beats `firstGo`. */
export function lapBy(robot: keyof typeof ROBOTS, day = THURSDAY, pace: Pace = 'normal'): Driven {
  const key = `${robot}:${day}:${pace}`
  const known = driven.get(key)
  if (known)
    return known
  const lap = driveWithRobot(trackFor(day), ROBOTS[robot], pace)
  const made = { steps: lap.steps!, changes: lap.changes }
  driven.set(key, made)
  return made
}

export function sendLap(session: Session, robot: keyof typeof ROBOTS, { day = THURSDAY, pace = 'normal' as Pace, at = NOON } = {}) {
  return ask(session, '/race/lap', { day, pace, changes: lapBy(robot, day, pace).changes }, at)
}

let made = 0

/** A guest with a name. */
export async function driver(name: string, at = NOON): Promise<Session> {
  const session = await guest()
  await ask(session, '/race/me', { name }, at)
  return session
}

/** Starts a group, and gives its id and code. */
export async function startCrew(session: Session, name: string, at = NOON): Promise<{ id: string, code: string }> {
  const { json } = await ask(session, '/crew/create', { name }, at, `create-${made++}`)
  return json.crews.find((crew: { id: string }) => crew.id === json.crewId)
}

export const joinCrew = (session: Session, code: string, at = NOON) => ask(session, '/crew/join', { code }, at, `join-${made++}`)
export const leaveCrew = (session: Session, crewId: string, at = NOON) => ask(session, '/crew/leave', { crewId }, at, `leave-${made++}`)

export async function buySeason(payload: Payload, session: Session, season = 'winter-2026') {
  await payload.create({ collection: 'entitlements', overrideAccess: true, data: { owner: session.user!.id, entitlement: season, active: true } })
}

export const idOf = (session: Session) => String(session.user!.id)
