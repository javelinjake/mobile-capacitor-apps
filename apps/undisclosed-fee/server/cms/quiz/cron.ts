import type { CronContext } from '@ld/backend'
import type { LeagueDoc } from '../leagues/data'
import type { DayResultDoc } from './play-store'
import { defineCron, findAll } from '@ld/backend'
import { dayCloses, dayWinners, fillGaps, formatFee, gameDay, gameWeek, rankWeek } from '@ld/undisclosed-fee-core'
import { addDays, localMinutes, UK_CLOCK } from '@ld/utils/date/local-time'
import { edition } from '../edition'
import { membersOf, totalsFor } from '../leagues/data'
import { loadQuiz } from './load'
import { tell } from './notify'
import { ownerOf } from './play-store'

// The timed alerts, every five minutes (Vercel cron): today's five at each player's usual play time, the evening
// reminder, and on Monday morning the week's result. Each is once-only by its key, so a retried or overlapping run
// sends nothing twice. Only players with a phone registered for push are looked at.

const all = { depth: 0, overrideAccess: true } as const
const BUDGET_MS = 40_000
const WEEKLY_HOUR = 8

async function pushOwners(ctx: CronContext): Promise<number[]> {
  const found = await findAll(ctx.payload, { collection: 'devices', ...all, select: { owner: true } })
  return [...new Set((found as unknown as Array<{ owner: number | { id: number } }>).map(ownerOf))]
}

export async function quizTick(ctx: CronContext): Promise<Record<string, number>> {
  const started = Date.now()
  const { now } = ctx
  const quiz = await loadQuiz(ctx.payload)
  const day = gameDay(now)
  const minute = localMinutes(now, UK_CLOCK)
  const owners = await pushOwners(ctx)
  const counts = { todaysFive: 0, evening: 0, weekly: 0 }
  if (owners.length === 0)
    return counts

  const [results, profiles] = await Promise.all([
    findAll(ctx.payload, { collection: 'day-results', where: { and: [{ day: { equals: day } }, { owner: { in: owners } }] }, ...all }),
    findAll(ctx.payload, { collection: 'profiles', where: { owner: { in: owners } }, ...all }),
  ])
  const played = new Map((results as unknown as DayResultDoc[]).map(doc => [ownerOf(doc), doc]))
  const usual = new Map((profiles as unknown as Array<{ owner: number | { id: number }, usualPlayMinute?: number | null }>).map(doc => [ownerOf(doc), doc.usualPlayMinute ?? null]))
  const hoursLeft = Math.max(1, Math.round((dayCloses(day) - now) / 3_600_000))

  for (const owner of owners) {
    if (Date.now() - started > BUDGET_MS)
      break
    const result = played.get(owner)
    const playAt = usual.get(owner) ?? quiz.config.notifications.defaultPlayHour * 60
    if (!result && minute >= playAt) {
      const sent = await tell(ctx.payload, { userId: owner, type: 'todays-five', key: `todays-five:${day}`, body: edition().copy.push.todaysFive, path: '/today' }, now)
      if (sent?.outcome === 'sent')
        counts.todaysFive += 1
    }
    if (!result?.finished && minute >= quiz.config.notifications.eveningReminderHour * 60) {
      const sent = await tell(ctx.payload, { userId: owner, type: 'evening-reminder', key: `evening:${day}`, body: fillGaps(edition().copy.push.eveningReminder, { left: hoursLeft === 1 ? 'An hour' : `${hoursLeft} hours`, fee: formatFee(quiz.config.missedDayFee) }), path: '/today' }, now)
      if (sent?.outcome === 'sent')
        counts.evening += 1
    }
  }

  if (day === gameWeek(day) && minute >= WEEKLY_HOUR * 60)
    counts.weekly = await settleWeeks(ctx, addDays(day, -7), started)
  return counts
}

/** Stores last week's final table for every league that played, and tells its members who won. */
async function settleWeeks(cron: CronContext, week: string, started: number): Promise<number> {
  // The league readers need only the database, which a cron has without a caller.
  const ctx = { payload: cron.payload, req: cron.req }
  const quiz = await loadQuiz(cron.payload)
  const days = Array.from({ length: 7 }, (_, i) => addDays(week, i))
  const leagues = await findAll(cron.payload, { collection: 'leagues', where: { closedAt: { exists: false } }, ...all }) as unknown as LeagueDoc[]
  const done = new Set((await findAll(cron.payload, { collection: 'league-weeks', where: { week: { equals: week } }, ...all }) as unknown as Array<{ league: number | { id: number } }>).map(doc => (typeof doc.league === 'object' ? doc.league.id : doc.league)))
  let settled = 0
  for (const league of leagues) {
    if (done.has(league.id))
      continue
    if (Date.now() - started > BUDGET_MS)
      break
    const members = await membersOf(ctx, league.id)
    if (members.length < 2)
      continue
    const results = await totalsFor(ctx, members.map(m => m.userId), days)
    // Last Sunday is closed, so `todayKey` is a day after the week: every day of it counts.
    const table = rankWeek({ members, days, todayKey: addDays(week, 7), results, config: quiz.config })
    const winners = dayWinners(table)
    await cron.payload.create({ collection: 'league-weeks', data: { league: league.id, week, table, winners } as never, ...all })
    settled += 1
    const names = table.filter(e => winners.includes(e.userId)).map(e => e.name)
    const body = fillGaps(edition().copy.push.weeklyResult, { winners: names.join(' and '), verb: names.length > 1 ? 'share' : 'wins', league: league.name })
    for (const member of members)
      await tell(cron.payload, { userId: member.userId, type: 'weekly-result', key: `weekly:${week}:${league.id}`, body, path: `/leagues/${league.id}` }, cron.now)
  }
  return settled
}

export const quizTickCron = defineCron({ path: '/cron/quiz-tick', handler: quizTick })
