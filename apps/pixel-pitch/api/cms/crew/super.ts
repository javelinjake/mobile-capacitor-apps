import type { ActionContext } from '@ld/backend'
import type { CrewGo, LineupSnapshot, SuperComputer, SuperLine, SuperMember, SuperView, SuperWeekView } from '@ld/pixel-pitch-core'
import type { Payload } from 'payload'
import type { Crew, CrewMember, SuperGame } from '../../payload-types'
import type { LoadedGame } from '../game/load'
import type { CrewDb } from './crew-data'
import { findAll, lockRows, withTransaction } from '@ld/backend'
import { crewWeek, goCounts, markName, settleSuper, superChest, superComputer, superSchedule, superStanding, takeSnapshot } from '@ld/pixel-pitch-core'
import { createLocalReq } from 'payload'
import { loadGame } from '../game/load'
import { readState, toOwnedCard } from '../game/mutate-club'
import { toSnapshot } from '../game/snapshots'
import { crewSalt, everyMember, findCrew, lineupScores, membersOf, refuse, relId } from './crew-data'

// The Super Computer Clash on the server. A crew's week is one `super-games` record, made when a member first looks
// and settled a few minutes after Saturday's kick-off (`settlesAt`, so a go begun before kick-off can finish), the
// first time anyone looks or by the daily job: every member's game is played from the line-up in force at kick-off,
// so it makes no difference who opens the app first. Every write locks the crew's row first.

type GoMap = Record<string, CrewGo>

const time = (value: string | null | undefined) => (value ? Date.parse(value) : null)

/** Each player's line-up in force at `at`: their newest snapshot before it, or their line-up now for a player with none. */
async function lineupsAt(ctx: CrewDb, owners: number[], at: number, game: LoadedGame): Promise<Map<number, LineupSnapshot>> {
  const lineups = new Map<number, LineupSnapshot>()
  for (const owner of owners) {
    const found = await ctx.payload.find({ collection: 'lineup-snapshots', where: { and: [{ owner: { equals: owner } }, { at: { less_than_equal: new Date(at).toISOString() } }] }, sort: '-at', limit: 1, depth: 0, overrideAccess: true, req: ctx.req })
    if (found.docs[0])
      lineups.set(owner, toSnapshot(found.docs[0]))
  }
  const missing = owners.filter(owner => !lineups.has(owner))
  if (missing.length > 0) {
    const [clubs, cards] = await Promise.all([
      ctx.payload.find({ collection: 'clubs', where: { owner: { in: missing } }, pagination: false, limit: missing.length, depth: 0, overrideAccess: true, req: ctx.req }),
      findAll(ctx.payload, { collection: 'cards', where: { owner: { in: missing } }, depth: 0, overrideAccess: true, req: ctx.req }),
    ])
    for (const club of clubs.docs) {
      const owner = relId(club.owner as never) as number
      const own = cards.filter(card => relId(card.owner as never) === owner).map(toOwnedCard)
      lineups.set(owner, takeSnapshot(readState(club, game.config), own, game.players, game.config))
    }
  }
  return lineups
}

/** Settles a week: plays every qualifier from their line-up at kick-off, and moves the crew up a Mark if beaten. */
async function settle(ctx: CrewDb, row: SuperGame, crew: Crew, game: LoadedGame, now: number): Promise<SuperGame> {
  const sc = superComputer(row.mark, row.week, game.config)
  const { kickoffAt } = superSchedule(row.week, game.config)
  const rows = await everyMember(ctx, crew.id)
  const owners = [...new Set(rows.map(entry => relId(entry.owner as never) as number))]
  const [lineups, clubs] = await Promise.all([
    lineupsAt(ctx, owners, kickoffAt, game),
    ctx.payload.find({ collection: 'clubs', where: { owner: { in: owners } }, pagination: false, limit: owners.length || 1, depth: 0, overrideAccess: true, req: ctx.req }),
  ])
  const names = new Map(clubs.docs.map(club => [relId(club.owner as never) as number, club.name]))
  const arcade = (row.arcade ?? {}) as GoMap
  const members: SuperMember[] = rows.map((entry) => {
    const owner = relId(entry.owner as never) as number
    return { id: String(entry.id), owner: String(owner), clubName: names.get(owner) ?? 'A club', joinedAt: time(entry.since) ?? 0, leftAt: time(entry.leftAt), lineup: lineups.get(owner) ?? null, arcade: arcade[String(owner)] ?? null }
  })
  const result = settleSuper(String(crew.id), members, sc, game.config, crewSalt(ctx.payload, row.week))
  const settled = await ctx.payload.update({ collection: 'super-games', id: row.id, data: { status: 'settled', lines: result.lines as never, points: result.points, beaten: result.beaten, settledAt: new Date(now).toISOString() }, depth: 0, overrideAccess: true, req: ctx.req })
  if (result.beaten && crew.superMark <= row.mark)
    await ctx.payload.update({ collection: 'crews', id: crew.id, data: { superMark: row.mark + 1 }, depth: 0, overrideAccess: true, req: ctx.req })
  return settled
}

async function weekRow(ctx: CrewDb, crewId: number, week: number): Promise<SuperGame | null> {
  const found = await ctx.payload.find({ collection: 'super-games', where: { and: [{ crew: { equals: crewId } }, { week: { equals: week } }] }, limit: 1, depth: 0, overrideAccess: true, req: ctx.req })
  return found.docs[0] ?? null
}

export interface SuperWeek {
  crew: Crew
  row: SuperGame
  sc: SuperComputer
  previous: SuperGame | null
}

/**
 * The crew's week now, with the crew's row locked: any earlier week still open is settled first (so the Mark is
 * right), this week's record is made if it is not there yet, and settled once its result is due.
 */
export async function superWeek(ctx: CrewDb, crewId: number, game: LoadedGame, now: number): Promise<SuperWeek> {
  await lockRows(ctx.req, 'crews', 'id', crewId)
  const week = crewWeek(now, game.config)
  const open = await ctx.payload.find({ collection: 'super-games', where: { and: [{ crew: { equals: crewId } }, { status: { equals: 'open' } }, { week: { less_than: week } }] }, sort: 'week', pagination: false, limit: 100, depth: 0, overrideAccess: true, req: ctx.req })
  for (const old of open.docs) {
    const crew = await findCrew(ctx, crewId)
    await settle(ctx, old, crew!, game, now)
  }
  let crew = (await findCrew(ctx, crewId))!
  let row = await weekRow(ctx, crewId, week)
  if (!row)
    row = await ctx.payload.create({ collection: 'super-games', data: { crew: crewId, week, mark: crew.superMark, status: 'open', arcade: {}, claimed: [] }, depth: 0, overrideAccess: true, req: ctx.req })
  if (row.status === 'open' && now >= superSchedule(week, game.config).settlesAt) {
    row = await settle(ctx, row, crew, game, now)
    crew = (await findCrew(ctx, crewId))!
  }
  return { crew, row, sc: superComputer(row.mark, week, game.config), previous: await weekRow(ctx, crewId, week - 1) }
}

/** The caller's go this week, if they have had it. */
export const goOf = (row: SuperGame, owner: number | string) => ((row.arcade ?? {}) as GoMap)[String(owner)] ?? null

function weekView(row: SuperGame, game: LoadedGame, owner: string, now: number, members: SuperWeekView['members']): SuperWeekView {
  const sc = superComputer(row.mark, row.week, game.config)
  const schedule = superSchedule(row.week, game.config)
  const lines = (row.lines ?? null) as SuperLine[] | null
  const mine = lines?.find(line => line.owner === owner)
  const claimed = ((row.claimed ?? []) as string[]).includes(owner)
  const myGo = goOf(row, owner)
  const me = members.find(member => member.self)
  return {
    week: row.week,
    mark: row.mark,
    markName: markName(row.mark),
    styleId: sc.style.id,
    styleLabel: sc.style.label,
    formation: sc.formation,
    rating: sc.rating,
    entry: sc.entry,
    target: sc.target,
    cabinet: sc.cabinet,
    kickoffAt: schedule.kickoffAt,
    settlesAt: schedule.settlesAt,
    joinedBy: schedule.joinedBy,
    settled: row.status === 'settled',
    members,
    lines,
    points: row.status === 'settled' ? row.points ?? 0 : null,
    beaten: row.status === 'settled' ? Boolean(row.beaten) : null,
    chest: superChest(row.mark, game.config),
    myGo,
    canGo: row.status === 'open' && now < schedule.kickoffAt && !myGo && Boolean(me) && !me!.late,
    claim: row.status === 'settled' && row.beaten && mine?.qualified ? (claimed ? 'claimed' : 'ready') : 'none',
  }
}

/** The Super Computer as the caller's crew sees it: this week (who is in, the goes, or the result) and last week. */
export async function superView(ctx: ActionContext, crewId: number, game: LoadedGame, now: number): Promise<SuperView> {
  const { row, sc, previous } = await superWeek(ctx, crewId, game, now)
  const self = String(ctx.user.id)
  const members = await membersOf(ctx, crewId)
  const scores = await lineupScores(ctx, members.map(entry => relId(entry.owner as never) as number), game)
  const standing = members.map((entry) => {
    const owner = String(relId(entry.owner as never))
    const score = scores.get(owner)?.score ?? entry.lineupScore
    const go = goOf(row, owner)
    return {
      id: String(entry.id),
      clubName: scores.get(owner)?.club.name ?? 'A club',
      lineupScore: score,
      self: owner === self,
      ...superStanding(score, time(entry.since) ?? 0, sc, game.config),
      // A go left open or held counts 0; none yet is null.
      arcadeShare: go ? (goCounts(go) && go.max > 0 ? go.score / go.max : 0) : null,
    }
  }).sort((a, b) => Number(b.in) - Number(a.in) || b.lineupScore - a.lineupScore)
  return {
    current: weekView(row, game, self, now, standing),
    previous: previous && previous.status === 'settled' ? weekView(previous, game, self, now, []) : null,
  }
}

/** The caller's crew, or a refusal: the Super Computer is a crew game. */
export function requireCrewId(active: CrewMember | null): number {
  if (!active)
    throw refuse('crew-none', 'Join a crew to take on the Super Computer.')
  return relId(active.crew as never) as number
}

/** How long the daily job spends settling Super Computer weeks, after the Clash's part. */
const SUPER_BUDGET_MS = 10_000

/**
 * The daily cleanup's part: settles every Super Computer week whose result is due and nobody has looked at since,
 * oldest first, each with its crew's row locked in its own transaction, so a quiet crew's week is played from the
 * line-ups at kick-off while those line-ups are still kept. Stops at its time budget; the rest settle next time.
 */
export async function superJob(payload: Payload, now = Date.now(), budgetMs = SUPER_BUDGET_MS): Promise<{ superSettled: number, superLeft: number }> {
  const started = Date.now()
  const game = await loadGame(payload)
  const open = await findAll(payload, { collection: 'super-games', where: { and: [{ status: { equals: 'open' } }, { week: { less_than_equal: crewWeek(now, game.config) } }] }, select: { week: true }, sort: 'week', depth: 0, overrideAccess: true })
  const due = open.filter(entry => now >= superSchedule(entry.week, game.config).settlesAt)
  let superSettled = 0
  for (const entry of due) {
    if (Date.now() - started > budgetMs)
      break
    const req = await createLocalReq({}, payload)
    await withTransaction(req, async () => {
      const db = { payload, req }
      const first = await payload.findByID({ collection: 'super-games', id: entry.id, depth: 0, overrideAccess: true, req })
      const crewId = relId(first.crew as never) as number
      await lockRows(req, 'crews', 'id', crewId)
      const row = await payload.findByID({ collection: 'super-games', id: entry.id, depth: 0, overrideAccess: true, req })
      const crew = await findCrew(db, crewId)
      if (row.status === 'open' && crew)
        await settle(db, row, crew, game, now)
    })
    superSettled++
  }
  return { superSettled, superLeft: due.length - superSettled }
}
