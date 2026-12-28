import type { CronContext } from '@ld/backend'
import type { CrewWithMembers } from '../crews/crews'
import type { Reads } from '../race/shared'
import { defineCron, findAll } from '@ld/backend'
import { pointsWords, raceDay, weekOf } from '@ld/one-lap-core'
import { localMinutes, UK_CLOCK } from '@ld/utils/date/local-time'
import { crewWeek, everyCrew, wingsIn } from '../crews/crews'
import { ownerOf, server } from '../race/shared'
import { trackOf } from '../race/tracks'
import { tell } from './tell'

// The two messages that go at a time of day, looked at every ten minutes. Each has a key, so one person hears each once
// however many times this runs. Only people with a phone signed up for messages are looked at.

/** Ten at night in the UK: two hours left. */
const LAST_CALL = 22 * 60
const LAST_CALL_ENDS = 23 * 60
/** Monday morning, once it is a civil hour. */
const MONDAY = { from: 8 * 60, to: 12 * 60 }
/** Only somebody in the week's top three has anything to lose. */
const IN_IT = 3

async function withPhones({ payload, req }: Reads): Promise<Set<string>> {
  const devices = await findAll(payload, { collection: 'devices', select: { owner: true }, ...server, req })
  return new Set(devices.map(device => String(ownerOf(device))))
}

/** "Chalk Pit closes at midnight. You're on 18 points." */
async function lastCall(ctx: Reads, crews: CrewWithMembers[], phones: Set<string>, now: number): Promise<number> {
  const day = raceDay(now)
  const track = await trackOf(ctx, day, now)
  if (!track)
    return 0
  const drove = new Set((await findAll(ctx.payload, { collection: 'laps', where: { track: { equals: day } }, select: { owner: true }, ...server, req: ctx.req })).map(lap => String(ownerOf(lap))))
  const waiting = new Map<string, number>()
  for (const crew of crews.filter(one => one.members.some(member => phones.has(member.userId) && !drove.has(member.userId)))) {
    for (const row of await crewWeek(ctx, crew, weekOf(day), 'normal', day)) {
      if (row.place <= IN_IT && row.total > 0 && phones.has(row.userId) && !drove.has(row.userId))
        waiting.set(row.userId, Math.max(row.total, waiting.get(row.userId) ?? 0))
    }
  }
  let sent = 0
  for (const [userId, points] of waiting) {
    const result = await tell(ctx.payload, { userId, type: 'two-hours-left', key: `two-hours:${day}`, body: `${track.name} closes at midnight. You’re on ${pointsWords(points)}.`, path: '/' }, now)
    sent += result?.outcome === 'sent' ? 1 : 0
  }
  return sent
}

/** "You won the week. Enjoy the gold wing." */
async function winners(ctx: Reads, crews: CrewWithMembers[], phones: Set<string>, now: number): Promise<number> {
  const day = raceDay(now)
  const won = new Set([...(await wingsIn(ctx, crews, day)).values()].flat().filter(userId => phones.has(userId)))
  let sent = 0
  for (const userId of won) {
    const result = await tell(ctx.payload, { userId, type: 'week-won', key: `week-won:${day}`, body: 'You won the week. Enjoy the gold wing.', path: '/week' }, now)
    sent += result?.outcome === 'sent' ? 1 : 0
  }
  return sent
}

export async function raceTick({ payload, req, now }: CronContext): Promise<Record<string, number>> {
  const minute = localMinutes(now, UK_CLOCK)
  const day = raceDay(now)
  const isLastCall = minute >= LAST_CALL && minute < LAST_CALL_ENDS
  const isMonday = weekOf(day) === day && minute >= MONDAY.from && minute < MONDAY.to
  if (!isLastCall && !isMonday)
    return { lastCall: 0, winners: 0 }
  const ctx = { payload, req }
  const phones = await withPhones(ctx)
  const crews = phones.size === 0 ? [] : await everyCrew(ctx)
  return {
    lastCall: isLastCall ? await lastCall(ctx, crews, phones, now) : 0,
    winners: isMonday ? await winners(ctx, crews, phones, now) : 0,
  }
}

export const raceTickCron = defineCron({ path: '/cron/race-tick', handler: raceTick })
