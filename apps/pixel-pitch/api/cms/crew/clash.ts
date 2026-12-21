import type { ActionContext } from '@ld/backend'
import type { ClashCrew, ClashEntrant, ClashGoes, ClashKind, ClashRecord, ClashSide, ClashStatus, ClashView, DatedSnapshot, LineupSnapshot, PairingStep } from '@ld/pixel-pitch-core'
import type { Payload } from 'payload'
import type { Clash, Crew } from '../../payload-types'
import type { LoadedGame } from '../game/load'
import type { CrewDb } from './crew-data'
import { findAll, lockName, lockRows, withTransaction } from '@ld/backend'
import { advanceClash, canPairClash, clashChanged, clashFullTime, clashKey, clashTally, clashView, crewWeek, crewWeekday, duelSchedule, houseCrew, houseEntrants, houseGoes, isHomeCrew, pairCrews, snapshotAt, standingOf, takeSnapshot } from '@ld/pixel-pitch-core'
import { sql } from '@payloadcms/db-postgres'
import { createLocalReq } from 'payload'
import { loadGame } from '../game/load'
import { readState, toOwnedCard } from '../game/mutate-club'
import { toSnapshot } from '../game/snapshots'
import { crewSalt, everyMember, findCrew, membershipsOf, relId } from './crew-data'
import { notifyPlayers } from './notify'

// The Crew Clash on the server. Monday's pairing writes a `clashes` record per crew (the daily job, or the first time
// a member looks). Every look brings the week up to date with the core rules (`advanceClash`) on the pair's home
// record, locked: a day is drawn once and played once, for both crews, whoever looks first. Full time settles both
// records. The opponent's line-up only leaves the server in the view, and only from the day's reveal.

const time = (value: string | null | undefined) => (value ? Date.parse(value) : null)
const real = (step: string) => step === 'close' || step === 'wide'
const kindOf = (step: string): ClashKind => (real(step) ? 'crew' : step === 'ghost' ? 'ghost' : 'house')

async function rowFor(db: CrewDb, crewId: number, week: number): Promise<Clash | null> {
  const found = await db.payload.find({ collection: 'clashes', where: { and: [{ crew: { equals: crewId } }, { week: { equals: week } }] }, limit: 1, depth: 0, overrideAccess: true, req: db.req })
  return found.docs[0] ?? null
}

async function rowById(db: CrewDb, id: number): Promise<Clash> {
  return db.payload.findByID({ collection: 'clashes', id, depth: 0, overrideAccess: true, req: db.req })
}

async function pairRow(db: CrewDb, row: Clash, home: boolean): Promise<Clash | null> {
  const found = await db.payload.find({ collection: 'clashes', where: { and: [{ pairKey: { equals: row.pairKey } }, { home: { equals: home } }] }, limit: 1, depth: 0, overrideAccess: true, req: db.req })
  return found.docs[0] ?? null
}

// ---- Pairing ----

interface SqlDb { execute: (query: ReturnType<typeof sql>) => Promise<{ rowCount?: number | null }> }

/** The database session of the transaction on `req`, for the one write Payload's API is too slow for. */
async function transactionDb(req: CrewDb['req']): Promise<SqlDb> {
  const adapter = req.payload.db as unknown as { drizzle: SqlDb, sessions: Record<string, { db: SqlDb } | undefined> }
  const id = req.transactionID ? await req.transactionID : null
  return (id !== null && adapter.sessions[String(id)]?.db) || adapter.drizzle
}

/**
 * Pairs the week's unpaired crews (all of them, or only `only` and its opponent), under a lock so two crews pairing
 * at once never both take the same free crew. A crew under the minimum size gets no record: it is tried again when
 * a member next looks. Returns how many records it wrote.
 */
export async function pairWeek(db: CrewDb, game: LoadedGame, week: number, now: number, only?: number): Promise<number> {
  await lockName(db.req, `crew-pairing:${week}`)
  const paired = await findAll(db.payload, { collection: 'clashes', where: { week: { equals: week } }, select: { crew: true }, depth: 0, overrideAccess: true, req: db.req })
  const taken = new Set(paired.map(row => String(relId(row.crew as never))))
  if (only !== undefined && taken.has(String(only)))
    return 0
  const crews = await findAll(db.payload, { collection: 'crews', where: { and: [{ closedAt: { exists: false } }, { members: { greater_than: 0 } }] }, select: { members: true, strength: true }, depth: 0, overrideAccess: true, req: db.req })
  const free = crews.filter(crew => !taken.has(String(crew.id)))
  const byId = new Map(free.map(crew => [String(crew.id), crew]))
  const pairings = pairCrews(free.map(crew => ({ id: String(crew.id), members: crew.members, strength: crew.strength })), week, game.config)
  const wanted = only === undefined
    ? pairings
    : pairings.filter(entry => entry.crew === String(only) || (real(entry.step) && entry.opponent === String(only)))
  const pairedAt = new Date(now).toISOString()
  const rows = wanted.filter(entry => entry.step !== 'too-small').map((entry) => {
    const crew = byId.get(entry.crew)!
    const home = real(entry.step) ? isHomeCrew(entry.crew, entry.opponent) : true
    return sql`(${crew.id}, ${week}, ${entry.step}::"enum_clashes_step", ${entry.opponent ? Number(entry.opponent) : null}, ${clashKey(week, entry.crew, entry.step, entry.opponent)}, ${home}, ${crew.members}, ${crew.strength}, ${pairedAt}::timestamptz)`
  })
  // In batches straight into the table, in this transaction: 10,000 crews in seconds, where one create each would
  // take minutes. A crew paired by someone else meanwhile is left as it is.
  const table = await transactionDb(db.req)
  let written = 0
  for (let start = 0; start < rows.length; start += 500) {
    const result = await table.execute(sql`INSERT INTO "clashes" ("crew_id", "week", "step", "opponent_id", "pair_key", "home", "pair_members", "pair_strength", "paired_at") VALUES ${sql.join(rows.slice(start, start + 500), sql`, `)} ON CONFLICT ("crew_id", "week") DO NOTHING`)
    written += result.rowCount ?? 0
  }
  return written
}

// ---- The sides ----

/** Line-ups at any moment: each player's snapshots, and their line-up now for a player with none yet. */
async function lineupHistory(db: CrewDb, owners: number[], game: LoadedGame): Promise<(owner: number, at: number) => LineupSnapshot | null> {
  const found = await findAll(db.payload, { collection: 'lineup-snapshots', where: { owner: { in: owners } }, sort: 'at', depth: 0, overrideAccess: true, req: db.req })
  const history = new Map<number, DatedSnapshot[]>()
  for (const doc of found) {
    const owner = relId(doc.owner as never) as number
    history.set(owner, [...(history.get(owner) ?? []), toSnapshot(doc)])
  }
  const missing = owners.filter(owner => !history.has(owner))
  const now = new Map<number, LineupSnapshot>()
  if (missing.length > 0) {
    const [clubs, cards] = await Promise.all([
      db.payload.find({ collection: 'clubs', where: { owner: { in: missing } }, pagination: false, limit: missing.length, depth: 0, overrideAccess: true, req: db.req }),
      findAll(db.payload, { collection: 'cards', where: { owner: { in: missing } }, depth: 0, overrideAccess: true, req: db.req }),
    ])
    for (const club of clubs.docs) {
      const owner = relId(club.owner as never) as number
      now.set(owner, takeSnapshot(readState(club, game.config), cards.filter(card => relId(card.owner as never) === owner).map(toOwnedCard), game.players, game.config))
    }
  }
  // Before a player's first snapshot, their first one stands in: it is the nearest we know.
  return (owner, at) => {
    const list = history.get(owner)
    return list ? snapshotAt(list, at) ?? list[0] : now.get(owner) ?? null
  }
}

interface CrewSide {
  crew: Crew
  entrants: ClashEntrant[]
  /** Membership id to account id, for pushes and chests. */
  owners: Map<string, number>
}

/** A crew's members as the Clash sees them, past members too. Cached for the request. */
async function crewSide(db: CrewDb, crewId: number, game: LoadedGame, cache: Map<number, CrewSide>): Promise<CrewSide> {
  const known = cache.get(crewId)
  if (known)
    return known
  const crew = (await findCrew(db, crewId))!
  const rows = await everyMember(db, crewId)
  const owners = [...new Set(rows.map(row => relId(row.owner as never) as number))]
  const [lineupAt, clubs] = await Promise.all([
    lineupHistory(db, owners, game),
    db.payload.find({ collection: 'clubs', where: { owner: { in: owners } }, pagination: false, limit: owners.length || 1, depth: 0, overrideAccess: true, req: db.req }),
  ])
  const names = new Map(clubs.docs.map(club => [relId(club.owner as never) as number, club.name]))
  const side: CrewSide = {
    crew,
    entrants: rows.map((row) => {
      const owner = relId(row.owner as never) as number
      return { id: String(row.id), clubName: names.get(owner) ?? 'A club', joinedAt: time(row.since) ?? 0, leftAt: time(row.leftAt), lineupAt: (at: number) => lineupAt(owner, at) }
    }),
    owners: new Map(rows.map(row => [String(row.id), relId(row.owner as never) as number])),
  }
  cache.set(crewId, side)
  return side
}

const looks = (crew: Crew): ClashCrew => ({ id: String(crew.id), name: crew.name, crest: crew.crest, kitPrimary: crew.kitPrimary, kitSecondary: crew.kitSecondary })

export interface ClashWeek {
  /** The caller's crew's record, and the pair's home and away records (the same record for a solo week). */
  own: Clash
  home: Clash
  away: Clash | null
  side: ClashSide
  record: ClashRecord
  sides: { home: ClashEntrant[], away: ClashEntrant[] }
  looks: { home: ClashCrew, away: ClashCrew }
  /** The real opponent's members, by membership id, for pushes. */
  opponentOwners: Map<string, number>
  homeOwners: Map<string, number>
}

/**
 * Brings one record's week up to `now`, with the pair's home record locked: draws and plays the days that are due,
 * writes them once for both crews, and at full time settles both records.
 */
export async function advanceRow(db: CrewDb, row: Clash, game: LoadedGame, now: number, cache = new Map<number, CrewSide>()): Promise<ClashWeek> {
  const homeId = row.home ? row.id : (await pairRow(db, row, true))!.id
  await lockRows(db.req, 'clashes', 'id', homeId)
  const home = await rowById(db, homeId)
  const away = real(home.step) ? await pairRow(db, home, false) : null
  const homeCrewId = relId(home.crew as never) as number
  const opponentId = relId(home.opponent as never) as number | null
  const ours = await crewSide(db, homeCrewId, game, cache)
  const salt = crewSalt(db.payload, home.week)

  let theirs: ClashEntrant[]
  let awayGoes: ClashGoes
  let awayLooks: ClashCrew
  let opponentOwners = new Map<string, number>()
  if (home.step === 'house' || home.step === 'super' || opponentId === null) {
    const house = houseCrew({ id: String(homeCrewId), members: home.pairMembers, strength: home.pairStrength }, home.week, game.config, salt)
    theirs = home.step === 'house' ? houseEntrants(house) : []
    awayGoes = home.step === 'house' ? houseGoes(house, home.pairKey, game.config, salt) : {}
    awayLooks = { id: house.id, name: house.name, crest: house.crest, kitPrimary: house.kitPrimary, kitSecondary: house.kitSecondary }
  }
  else {
    const other = await crewSide(db, opponentId, game, cache)
    theirs = other.entrants
    awayLooks = looks(other.crew)
    if (away) {
      awayGoes = (away.goes ?? {}) as ClashGoes
      opponentOwners = other.owners
    }
    else {
      // A ghost: the other crew's own goes that day, from its own week.
      awayGoes = ((await rowFor(db, opponentId, home.week))?.goes ?? {}) as ClashGoes
    }
  }

  const before: ClashRecord = { key: home.pairKey, week: home.week, step: home.step as PairingStep, kind: kindOf(home.step), pairedAt: time(home.pairedAt) ?? 0, days: (home.days ?? {}) as ClashRecord['days'], goes: { home: (home.goes ?? {}) as ClashGoes, away: awayGoes } }
  const record = advanceClash(before, ours.entrants, theirs, now, game.config, salt)
  let homeRow = home
  let awayRow = away
  if (clashChanged(before, record))
    homeRow = await db.payload.update({ collection: 'clashes', id: home.id, data: { days: record.days as never }, depth: 0, overrideAccess: true, req: db.req })
  if (homeRow.status === 'open' && now >= clashFullTime(home.week, game.config)) {
    const tally = clashTally(record, now, game.config)
    const settledAt = new Date(now).toISOString()
    homeRow = await db.payload.update({ collection: 'clashes', id: home.id, data: { status: 'settled', score: tally.home, opponentScore: tally.away, result: standingOf(tally, 'home'), settledAt }, depth: 0, overrideAccess: true, req: db.req })
    if (away)
      awayRow = await db.payload.update({ collection: 'clashes', id: away.id, data: { status: 'settled', score: tally.away, opponentScore: tally.home, result: standingOf(tally, 'away'), settledAt }, depth: 0, overrideAccess: true, req: db.req })
  }
  const own = row.home ? homeRow : (awayRow ?? await rowById(db, row.id))
  return {
    own,
    home: homeRow,
    away: awayRow,
    side: row.home ? 'home' : 'away',
    record,
    sides: { home: ours.entrants, away: theirs },
    looks: { home: looks(ours.crew), away: awayLooks },
    opponentOwners,
    homeOwners: ours.owners,
  }
}

/**
 * The crew's week now: earlier weeks still open are settled first, the crew is paired if it has no record yet (it is
 * big enough, and a duel day is still to come), and the week is brought up to date. Null when the crew sits this week
 * out. A crew too small to pair, or already paired, never takes the pairing lock: only a look that will pair does.
 */
export async function clashWeek(db: CrewDb, crewId: number, game: LoadedGame, now: number, cache = new Map<number, CrewSide>()): Promise<ClashWeek | null> {
  const week = crewWeek(now, game.config)
  const open = await db.payload.find({ collection: 'clashes', where: { and: [{ crew: { equals: crewId } }, { status: { equals: 'open' } }, { week: { less_than: week } }] }, sort: 'week', pagination: false, limit: 100, depth: 0, overrideAccess: true, req: db.req })
  for (const old of open.docs)
    await advanceRow(db, old, game, now, cache)
  let row = await rowFor(db, crewId, week)
  if (!row && canPairClash(week, now, game.config) && ((await findCrew(db, crewId))?.members ?? 0) >= game.config.crews.minMembers) {
    await pairWeek(db, game, week, now, crewId)
    row = await rowFor(db, crewId, week)
  }
  return row ? advanceRow(db, row, game, now, cache) : null
}

/** Which membership ids are the caller's in this crew, and which one they hold now. */
async function selfIn(db: CrewDb, owner: number | string, crewId: number) {
  const rows = (await membershipsOf(db, owner)).filter(row => relId(row.crew as never) === crewId && row.status === 'member')
  return { ids: rows.map(row => String(row.id)), active: rows.find(row => !row.leftAt) ?? null }
}

/** The Clash as `owner` sees it from `week`'s record. */
export async function viewOf(db: CrewDb, week: ClashWeek, owner: number | string, crewId: number, game: LoadedGame, now: number): Promise<ClashView> {
  const self = await selfIn(db, owner, crewId)
  const usLooks = week.side === 'home' ? week.looks.home : week.looks.away
  const themLooks = week.side === 'home' ? week.looks.away : week.looks.home
  return clashView({
    record: week.record,
    side: week.side,
    us: usLooks,
    them: themLooks,
    home: week.sides.home,
    away: week.sides.away,
    selfIds: self.ids,
    activeId: self.active ? String(self.active.id) : null,
    claimed: ((week.own.claimed ?? []) as string[]).includes(String(owner)),
    now,
    config: game.config,
  })
}

/** The crew page's Clash: this week, or why there is none, and last week. */
export async function clashStatus(db: CrewDb, owner: number | string, crewId: number, game: LoadedGame, now: number): Promise<ClashStatus> {
  const cache = new Map<number, CrewSide>()
  const current = await clashWeek(db, crewId, game, now, cache)
  const crew = (await findCrew(db, crewId))!
  const last = await rowFor(db, crewId, crewWeek(now, game.config) - 1)
  const previous = last ? await advanceRow(db, last, game, now, cache) : null
  return {
    asOf: now,
    current: current ? await viewOf(db, current, owner, crewId, game, now) : null,
    previous: previous ? await viewOf(db, previous, owner, crewId, game, now) : null,
    waiting: !current && crew.members < game.config.crews.minMembers ? { members: crew.members, needed: game.config.crews.minMembers } : null,
  }
}

/** A record of the caller's crew for a past or current week, brought up to date. */
export async function clashWeekOf(db: CrewDb, crewId: number, week: number, game: LoadedGame, now: number): Promise<ClashWeek | null> {
  const row = await rowFor(db, crewId, week)
  return row ? advanceRow(db, row, game, now) : null
}

export { selfIn }

// ---- The daily job ----

/** How long the daily job spends settling before it leaves the rest: well inside a 60-second function. */
const JOB_BUDGET_MS = 35_000

/**
 * The daily cleanup's part: pairs the week's unpaired crews (on Monday, every crew; later in the week, any new ones)
 * and settles each Clash whose full time has passed, oldest first, each in its own transaction, until its time budget
 * runs out. Anything left settles the next time a member looks, or on the next day's run.
 */
export async function clashJob(payload: Payload, now = Date.now(), budgetMs = JOB_BUDGET_MS): Promise<{ clashesPaired: number, clashesSettled: number, clashesLeft: number }> {
  const started = Date.now()
  const game = await loadGame(payload)
  const week = crewWeek(now, game.config)
  const fresh = async () => createLocalReq({}, payload)
  let clashesPaired = 0
  if (canPairClash(week, now, game.config)) {
    const req = await fresh()
    clashesPaired = await withTransaction(req, () => pairWeek({ payload, req }, game, week, now))
  }
  const open = await findAll(payload, { collection: 'clashes', where: { and: [{ status: { equals: 'open' } }, { home: { equals: true } }, { week: { less_than_equal: week } }] }, select: { week: true }, sort: 'week', depth: 0, overrideAccess: true })
  const due = open.filter(entry => now >= clashFullTime(entry.week, game.config))
  let clashesSettled = 0
  for (const entry of due) {
    if (Date.now() - started > budgetMs)
      break
    const req = await fresh()
    await withTransaction(req, async () => {
      const row = await rowById({ payload, req }, entry.id)
      if (row.status === 'open')
        await advanceRow({ payload, req }, row, game, now)
    })
    clashesSettled++
  }
  return { clashesPaired, clashesSettled, clashesLeft: due.length - clashesSettled }
}

// ---- Telling an opponent ----

/** A few changes in a row are one push: an opponent hears again only after this long. */
const NUDGE_GAP_MS = 15 * 60_000

/**
 * After a player changes their line-up between the day's reveal and kick-off: tells each real opponent they play
 * tonight, so they can pick their reply. Never for a house or ghost crew, and at most once in `NUDGE_GAP_MS`.
 */
export async function nudgeOpponents(ctx: ActionContext, game: LoadedGame, now: number, clubName: string): Promise<void> {
  const active = (await membershipsOf(ctx, ctx.user.id)).find(row => row.status === 'member' && !row.leftAt)
  if (!active)
    return
  const week = crewWeek(now, game.config)
  const weekday = crewWeekday(now, game.config)
  const day = duelSchedule(week, game.config).find(entry => entry.weekday === weekday)
  if (!day || now < day.revealAt || now >= day.kickoffAt)
    return
  const own = await rowFor(ctx, relId(active.crew as never) as number, week)
  if (!own || !real(own.step))
    return
  const home = own.home ? own : await pairRow(ctx, own, true)
  const draw = ((home?.days ?? {}) as ClashRecord['days'])[weekday]
  if (!draw)
    return
  const mine = String(active.id)
  const opponents = draw.duels.filter(duel => (own.home ? duel.home : duel.away) === mine).map(duel => (own.home ? duel.away : duel.home))
  await lockRows(ctx.req, 'clashes', 'id', own.id)
  const nudged = { ...((await rowById(ctx, own.id)).nudged ?? {}) as Record<string, number> }
  const due = opponents.filter(opponent => now - (nudged[`${week}:${weekday}:${mine}:${opponent}`] ?? 0) >= NUDGE_GAP_MS)
  if (due.length === 0)
    return
  const rows = await ctx.payload.find({ collection: 'crew-members', where: { id: { in: due.map(Number) } }, pagination: false, limit: due.length, depth: 0, overrideAccess: true, req: ctx.req })
  for (const opponent of due)
    nudged[`${week}:${weekday}:${mine}:${opponent}`] = now
  await ctx.payload.update({ collection: 'clashes', id: own.id, data: { nudged }, depth: 0, overrideAccess: true, req: ctx.req })
  const kickoff = `${String(game.config.crews.clash.kickoffHour).padStart(2, '0')}:00`
  notifyPlayers(ctx, rows.docs.map(row => relId(row.owner as never) as number), { title: `${clubName} changed their line-up`, body: `Your Crew Clash duel kicks off at ${kickoff}. See their new side and pick your reply.` })
}
