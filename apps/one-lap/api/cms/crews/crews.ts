import type { ActionContext } from '@ld/backend'
import type { Crew, CrewMember, Pace, WeekRow } from '@ld/one-lap-core'
import type { TrackTime } from '../race/laps'
import type { Reads } from '../race/shared'
import { findAll } from '@ld/backend'
import { daysOfWeek, raceDay, weekOf, weekTable, winnersOf } from '@ld/one-lap-core'
import { addDays } from '@ld/utils/date/local-time'
import { timesOver } from '../race/laps'
import { idOf, me, ownerOf, refuse, server } from '../race/shared'

export interface CrewDoc { id: number, name: string, code: string }

/** A group and who is in it now, in the order they joined. */
export interface CrewWithMembers extends CrewDoc { members: CrewMember[] }

const inIt = { leftAt: { exists: false } } as const

async function withMembers({ payload, req }: Reads, crews: CrewDoc[]): Promise<CrewWithMembers[]> {
  if (crews.length === 0)
    return []
  const docs = await findAll(payload, { collection: 'crew-members', where: { and: [{ crew: { in: crews.map(crew => crew.id) } }, inIt] }, ...server, req })
  const members = docs.sort((a, b) => Date.parse(a.since) - Date.parse(b.since) || a.id - b.id)
  return crews.map(crew => ({
    ...crew,
    members: members.filter(doc => idOf(doc.crew) === crew.id).map(doc => ({ userId: String(ownerOf(doc)), since: raceDay(Date.parse(doc.since)) })),
  }))
}

async function crewsById({ payload, req }: Reads, ids: number[]): Promise<CrewDoc[]> {
  if (ids.length === 0)
    return []
  const docs = await findAll(payload, { collection: 'crews', where: { and: [{ id: { in: ids } }, { closedAt: { exists: false } }] }, ...server, req })
  return docs.map(({ id, name, code }) => ({ id, name, code }))
}

/** The groups somebody is in, the one they joined first at the top. */
export async function crewsOf(ctx: Reads, userId: number): Promise<CrewWithMembers[]> {
  const mine = await findAll(ctx.payload, { collection: 'crew-members', where: { and: [{ owner: { equals: userId } }, inIt] }, ...server, req: ctx.req })
  const order = mine.sort((a, b) => Date.parse(a.since) - Date.parse(b.since) || a.id - b.id).map(doc => idOf(doc.crew))
  const crews = await crewsById(ctx, order)
  return withMembers(ctx, crews.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id)))
}

/** Every group there is, for the timed jobs. */
export async function everyCrew(ctx: Reads): Promise<CrewWithMembers[]> {
  const docs = await findAll(ctx.payload, { collection: 'crews', where: { closedAt: { exists: false } }, ...server, req: ctx.req })
  return withMembers(ctx, docs.map(({ id, name, code }) => ({ id, name, code })))
}

/** One of the caller's groups, or a no that does not say whether it exists. */
export async function requireCrew(ctx: ActionContext, id: unknown): Promise<CrewWithMembers> {
  const crew = (await crewsOf(ctx, me(ctx))).find(one => String(one.id) === String(id))
  if (!crew)
    throw refuse('crew-missing', 'That group isn’t one of yours.', 404)
  return crew
}

const lapsIn = (times: readonly TrackTime[], pace: Pace) => (day: string) => times.filter(lap => lap.track === day && lap.pace === pace)

/** A group's week, from Monday. `today` is still open, so it has no points yet: those come when it closes. */
export async function crewWeek(ctx: Reads, crew: CrewWithMembers, week: string, pace: Pace, today: string): Promise<WeekRow[]> {
  const days = daysOfWeek(week)
  const closed = days.filter(day => day < today)
  return weekTable(crew.members, days, lapsIn(await timesOver(ctx, closed, crew.members.map(member => Number(member.userId))), pace))
}

/** Who wears the gold wing in each group: last week's winner at either pace. Reads everyone's times once. */
export async function wingsIn(ctx: Reads, crews: CrewWithMembers[], today: string): Promise<Map<number, string[]>> {
  const days = daysOfWeek(addDays(weekOf(today), -7))
  const everyone = [...new Set(crews.flatMap(crew => crew.members.map(member => Number(member.userId))))]
  const times = await timesOver(ctx, days, everyone)
  return new Map(crews.map(crew => [crew.id, [...new Set((['normal', 'slower'] as const).flatMap(pace => winnersOf(weekTable(crew.members, days, lapsIn(times, pace)))))]]))
}

export async function sentCrews(ctx: Reads, crews: CrewWithMembers[], today: string): Promise<Crew[]> {
  const wings = await wingsIn(ctx, crews, today)
  return crews.map(({ id, name, code, members }) => ({ id: String(id), name, code, members, winners: wings.get(id)! }))
}
