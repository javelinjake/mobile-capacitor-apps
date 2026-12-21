import type { AnyTaps } from './arcade-taps'
import type { Cabinet, ClubState, Ticket } from './club-state'
import type { GameConfig, Reward } from './config'
import type { HouseCrew, PairingStep } from './crew-games'
import type { CrewGo } from './crew-goes'
import type { FlowContext, FlowResult, LedgerEntry } from './flow'
import type { MatchResult } from './match'
import type { LineupSnapshot } from './snapshot'
import { createRng, hashSeed } from '@ld/utils/random/rng'
import { cabinetMax, scorePlay } from './arcade-taps'
import { CABINETS } from './club-state'
import { crewMoment, crewWeekday } from './crew'
import { arcadeDayTotal, clashChest, clashFullTime, clashScoreExact, compareClashScores, drawDuels, duelSchedule, duelSeed, playDuel } from './crew-games'
import { finishedGo, goCounts } from './crew-goes'
import { withTreasury } from './crew-treasury'
import { GameRuleError } from './errors'
import { checkTiming } from './flow-arcade'
import { playConfig } from './play-config'
import { grantReward } from './progress'
import { snapshotScore } from './snapshot'
import { presentAt } from './super-game'

// The Crew Clash, week by week. Every duel day (Monday to Saturday) is drawn the first time anyone looks that day,
// from the members there and their line-ups, and played at kick-off (20:00) from the line-ups in force at that
// moment, whoever looks first. On arcade days (Wednesday and Saturday) each member has one go on a pattern both crews
// share, and the crew whose best ten add up to more takes the day's bonus. Full time is Sunday at 20:00. The api and
// the offline mock both drive the week with these functions; they only store what comes back.

type Crews = Pick<GameConfig, 'crews'>

/** Who the crew plays: a real crew, another crew's saved line-ups, or a computer crew. */
export type ClashKind = 'crew' | 'ghost' | 'house'

/** A side's colours and name, as the Clash shows them. */
export interface ClashCrew {
  id: string
  name: string
  crest: number
  kitPrimary: string
  kitSecondary: string
}

/** One member of a side, as a day's draw and kick-off see them. */
export interface ClashEntrant {
  /** Their membership's id (a house member's own id). Never an account id: the other crew sees these. */
  id: string
  clubName: string
  joinedAt: number
  leftAt: number | null
  /** The line-up in force at a moment; null for a player with none. */
  lineupAt: (at: number) => LineupSnapshot | null
}

/** One duel of a day's draw. Scores are line-up scores: at the draw, then at kick-off once played. */
export interface ClashDuel {
  home: string
  away: string
  homeName: string
  awayName: string
  homeScore: number
  awayScore: number
}

export interface PlayedDuel extends ClashDuel {
  goalsHome: number
  goalsAway: number
  /** A walkover: this side's player had left the crew by kick-off, so the duel went to the other side. */
  walkover?: ClashSide
}

export interface ClashDay {
  weekday: number
  drawnAt: number
  duels: ClashDuel[]
  /**
   * After kick-off. A duel whose player left the crew before kick-off is a walkover to the other side (so removing a
   * likely loser after the draw gains nothing); one whose players both left is not played.
   */
  played: PlayedDuel[] | null
}

/** Arcade-day goes, by weekday, then by entrant: the score and the game's top score (see `CrewGo`). */
export type ClashGoes = Record<string, Record<string, CrewGo>>

/** One week's Clash between two sides, kept from the home side's point of view. */
export interface ClashRecord {
  /** Seeds the duels and the shared arcade pattern: the same for both crews. */
  key: string
  week: number
  step: PairingStep
  kind: ClashKind
  /** Duel days that kicked off before this are not part of the week (a crew paired mid-week). */
  pairedAt: number
  days: Record<string, ClashDay>
  goes: { home: ClashGoes, away: ClashGoes }
}

export type ClashSide = 'home' | 'away'

const round1 = (value: number) => Math.round(value * 10) / 10
const round2 = (value: number) => Math.round(value * 100) / 100
const scoreOf = (lineup: LineupSnapshot | null, config: GameConfig) => (lineup ? round1(snapshotScore(lineup, config)) : 0)
/** A result from goals, for and against. */
export const resultOf = (goalsFor: number, goalsAgainst: number): MatchResult => (goalsFor > goalsAgainst ? 'win' : goalsFor < goalsAgainst ? 'loss' : 'draw')
export const flip = (side: ClashSide): ClashSide => (side === 'home' ? 'away' : 'home')

/** The key two real crews share for a week, the same whichever of them makes it. */
export function clashKey(week: number, crew: string, step: PairingStep, opponent: string | null): string {
  if (step === 'close' || step === 'wide')
    return `${week}:${[crew, opponent ?? ''].sort().join(':')}`
  return `${week}:${crew}:${step}${opponent ? `:${opponent}` : ''}`
}

/** Which of two real crews keeps the pair's record: the one whose id sorts first. */
export const isHomeCrew = (crew: string, opponent: string | null) => opponent === null || [crew, opponent].sort()[0] === crew

// ---- The week ----

/**
 * Brings a week up to `now`: each duel day that has begun is drawn (from the members there at that moment, or at
 * kick-off for a day nobody looked at in time), and each day past kick-off is played from both players' line-ups at
 * kick-off. `salt` is the server's secret for the week, in every duel's seed, so nobody can play a duel out on their
 * phone before kick-off to pick the line-up that wins it. Pure: returns a new record, the same for the same inputs.
 */
export function advanceClash(record: ClashRecord, home: readonly ClashEntrant[], away: readonly ClashEntrant[], now: number, config: GameConfig, salt = ''): ClashRecord {
  const days = { ...record.days }
  // The secret goes last: the seed hash keeps a small state, so a secret first would be found from one result.
  const seedOf = (weekday: number, duel: ClashDuel) => `${duelSeed(record.key, weekday, duel.home, duel.away)}${salt ? `:${salt}` : ''}`
  const walkover = config.crews.clash.walkoverGoals
  for (const day of duelSchedule(record.week, config)) {
    if (now < crewMoment(record.week, day.weekday, 0, config))
      break
    if (day.kickoffAt <= record.pairedAt)
      continue
    let entry = days[day.weekday]
    if (!entry) {
      const at = Math.min(now, day.kickoffAt)
      const side = (list: readonly ClashEntrant[]) => list.filter(member => presentAt(member, at)).map(member => ({ id: member.id, clubName: member.clubName, lineupScore: scoreOf(member.lineupAt(at), config) }))
      const ours = side(home)
      const theirs = side(away)
      const byId = new Map([...ours, ...theirs].map(member => [member.id, member]))
      const duels = drawDuels(ours, theirs, day.weekday).map((draw): ClashDuel => ({
        home: draw.home,
        away: draw.away,
        homeName: byId.get(draw.home)!.clubName,
        awayName: byId.get(draw.away)!.clubName,
        homeScore: byId.get(draw.home)!.lineupScore,
        awayScore: byId.get(draw.away)!.lineupScore,
      }))
      entry = { weekday: day.weekday, drawnAt: at, duels, played: null }
    }
    if (now >= day.kickoffAt && entry.played === null) {
      const at = day.kickoffAt
      const homeBy = new Map(home.map(member => [member.id, member]))
      const awayBy = new Map(away.map(member => [member.id, member]))
      const played = entry.duels.flatMap((duel): PlayedDuel[] => {
        const ours = homeBy.get(duel.home)
        const theirs = awayBy.get(duel.away)
        const ourLineup = ours && presentAt(ours, at) ? ours.lineupAt(at) : null
        const theirLineup = theirs && presentAt(theirs, at) ? theirs.lineupAt(at) : null
        if (!ourLineup && !theirLineup)
          return []
        if (!ourLineup || !theirLineup) {
          const homeThere = ourLineup !== null
          return [{ ...duel, homeScore: ourLineup ? scoreOf(ourLineup, config) : duel.homeScore, awayScore: theirLineup ? scoreOf(theirLineup, config) : duel.awayScore, goalsHome: homeThere ? walkover : 0, goalsAway: homeThere ? 0 : walkover, walkover: homeThere ? 'away' : 'home' }]
        }
        const game = playDuel(ourLineup, theirLineup, seedOf(day.weekday, duel), config)
        return [{ ...duel, homeScore: scoreOf(ourLineup, config), awayScore: scoreOf(theirLineup, config), goalsHome: game.goalsFor, goalsAway: game.goalsAgainst }]
      })
      entry = { ...entry, played }
    }
    days[day.weekday] = entry
  }
  return { ...record, days }
}

/** Whether `advanceClash` changed anything worth writing. */
export function clashChanged(before: ClashRecord, after: ClashRecord): boolean {
  return JSON.stringify(before.days) !== JSON.stringify(after.days)
}

// ---- Arcade days ----

/** The arcade game of a day: the same for every crew that week. */
export function clashCabinet(week: number, weekday: number): Cabinet {
  return createRng(hashSeed('clash-arcade', week, weekday)).pick(CABINETS)
}

/** When an arcade day's goes close: its kick-off, so the day is decided with its duels. */
export const arcadeClosesAt = (week: number, weekday: number, config: Crews) => crewMoment(week, weekday, config.crews.clash.kickoffHour, config)

/**
 * A go's share of the top score, out of 100: what an arcade day adds up, so every league compares alike. A go left
 * open or held (see `CrewGo`) is 0.
 */
export const goShare = (go: CrewGo) => (goCounts(go) && go.max > 0 ? Math.round((Math.min(go.score, go.max) / go.max) * 100) : 0)

/**
 * A house crew's arcade goes for the week, seeded: each member somewhere in the config's range. `salt` is the
 * server's secret for the week (last in the seed), so one day's goes do not give away the next.
 */
export function houseGoes(house: HouseCrew, key: string, config: Crews, salt = ''): ClashGoes {
  const { houseArcadeLow, houseArcadeHigh } = config.crews.pairing
  const goes: ClashGoes = {}
  for (const weekday of config.crews.clash.arcadeWeekdays) {
    const rng = createRng(hashSeed('house-goes', key, weekday, ...(salt ? [salt] : [])))
    goes[weekday] = Object.fromEntries(house.members.map(member => [member.id, { score: Math.round(houseArcadeLow + rng.next() * (houseArcadeHigh - houseArcadeLow)), max: 100 }]))
  }
  return goes
}

/** A house crew's members as entrants: always there, at their fixed line-ups. */
export function houseEntrants(house: HouseCrew): ClashEntrant[] {
  return house.members.map(member => ({ id: member.id, clubName: member.clubName, joinedAt: 0, leftAt: null, lineupAt: () => member.lineup }))
}

/** The arcade go's pattern, shared by both crews. The week, weekday and game lead, so the go can be read back. */
export const clashGoSeed = (key: string, week: number, weekday: number, cabinet: Cabinet) => `clash-go:${week}:${weekday}:${cabinet}:${key}`

/**
 * Starts a member's go on an arcade day. Free. The api checks it is their first that day (`goStart`) and that they
 * are in the crew, and records it as begun.
 */
export function startClashGo(ctx: FlowContext, key: string, week: number): FlowResult {
  const { state, now, config } = ctx
  const weekday = crewWeekday(now, config)
  if (!config.crews.clash.arcadeWeekdays.includes(weekday))
    throw new GameRuleError('clash-no-arcade', 'There is no Clash arcade game today. They are on Wednesday and Saturday.')
  if (now >= arcadeClosesAt(week, weekday, config))
    throw new GameRuleError('clash-arcade-closed', 'Today\'s arcade game closed at kick-off. The next one is on the next arcade day.')
  const cabinet = clashCabinet(week, weekday)
  const number = state.ticketsIssued + 1
  const ticket: Ticket = { id: String(number), kind: 'clash', cabinet, seed: clashGoSeed(key, week, weekday, cabinet), issuedAt: now, paid: false, tier: state.league.tier }
  return { state: { ...state, ticketsIssued: number, ticket } }
}

export interface ClashGoResult {
  week: number
  weekday: number
  cabinet: Cabinet
  score: number
  max: number
  /** When the go began: one finished after kick-off still counts if it began before. */
  startedAt: number
  /** The go to record: held if it ended too late after it began, or the bot check stopped it. */
  go: CrewGo
}

/** Finishes an arcade-day go from the game's taps, replayed by the server. It pays nothing: it counts for the crew. */
export function finishClashGo(ctx: FlowContext, taps: AnyTaps): FlowResult<ClashGoResult> {
  const { state, config } = ctx
  const ticket = state.ticket
  if (!ticket || ticket.kind !== 'clash' || !ticket.cabinet)
    throw new GameRuleError('no-ticket', 'Start your go first.')
  const tuned = playConfig(config, ticket)
  const { score, playMs } = scorePlay(ticket.cabinet, ticket.seed, taps, tuned)
  checkTiming(ticket, playMs, ctx)
  const [, week, weekday] = ticket.seed.split(':')
  const max = cabinetMax(ticket.cabinet, tuned)
  const next: ClubState = { ...state, ticket: null }
  return { state: next, extra: { week: Number(week), weekday: Number(weekday), cabinet: ticket.cabinet, score, max, startedAt: ticket.issuedAt, go: finishedGo(ticket, { score, max, playMs }, taps, ctx.now, config) } }
}

// ---- The score ----

export interface ClashDayTally {
  weekday: number
  revealAt: number
  kickoffAt: number
  played: boolean
  /** Duel points that day (3 a win, 1 a draw), each side. */
  home: number
  away: number
  /** An arcade day: each side's best ten, once it has closed; who took the bonus. */
  arcade: { home: number, away: number, winner: ClashSide | null, closed: boolean } | null
}

export interface ClashTally {
  /** The scores to two places, as the page shows them. */
  home: number
  away: number
  /** Who is ahead on the exact scores, or null when level: results are decided on this, never on the rounded ones. */
  lead: ClashSide | null
  days: ClashDayTally[]
  daysPlayed: number
}

/** A duel's points: a win's, a draw's or none. */
export const duelPoints = (result: MatchResult, config: Crews) => (result === 'win' ? config.crews.clash.winPoints : result === 'draw' ? config.crews.clash.drawPoints : 0)

/** The score so far: points per duel times the duel days played, plus the bonus for each arcade day won. */
export function clashTally(record: ClashRecord, now: number, config: GameConfig): ClashTally {
  const results: Record<ClashSide, MatchResult[]> = { home: [], away: [] }
  const arcadeWins: Record<ClashSide, number> = { home: 0, away: 0 }
  let daysPlayed = 0
  const days = duelSchedule(record.week, config).map((day): ClashDayTally => {
    const played = record.days[day.weekday]?.played ?? null
    let home = 0
    let away = 0
    for (const duel of played ?? []) {
      const result = resultOf(duel.goalsHome, duel.goalsAway)
      results.home.push(result)
      results.away.push(resultOf(duel.goalsAway, duel.goalsHome))
      home += duelPoints(result, config)
      away += duelPoints(resultOf(duel.goalsAway, duel.goalsHome), config)
    }
    if (played && played.length > 0)
      daysPlayed++
    let arcade: ClashDayTally['arcade'] = null
    if (config.crews.clash.arcadeWeekdays.includes(day.weekday)) {
      const total = (goes: ClashGoes) => arcadeDayTotal(Object.values(goes[day.weekday] ?? {}).map(goShare), config)
      const closed = now >= arcadeClosesAt(record.week, day.weekday, config) && day.kickoffAt > record.pairedAt
      const sides = { home: total(record.goes.home), away: total(record.goes.away) }
      const winner: ClashSide | null = closed && sides.home !== sides.away ? (sides.home > sides.away ? 'home' : 'away') : null
      if (winner)
        arcadeWins[winner]++
      arcade = { ...sides, winner, closed }
    }
    return { weekday: day.weekday, revealAt: day.revealAt, kickoffAt: day.kickoffAt, played: played !== null, home, away, arcade }
  })
  const exact = {
    home: clashScoreExact(results.home.map(result => ({ result })), daysPlayed, arcadeWins.home, config),
    away: clashScoreExact(results.away.map(result => ({ result })), daysPlayed, arcadeWins.away, config),
  }
  const order = compareClashScores(exact.home, exact.away)
  return { home: round2(exact.home), away: round2(exact.away), lead: order > 0 ? 'home' : order < 0 ? 'away' : null, days, daysPlayed }
}

/** Where a side stands on a tally: ahead, level or behind, on the exact scores. */
export const standingOf = (tally: Pick<ClashTally, 'lead'>, side: ClashSide): MatchResult => (tally.lead === null ? 'draw' : tally.lead === side ? 'win' : 'loss')

/** The week's result for a side, once full time has passed; null before. */
export function clashResult(record: ClashRecord, side: ClashSide, now: number, config: GameConfig): MatchResult | null {
  if (now < clashFullTime(record.week, config))
    return null
  return standingOf(clashTally(record, now, config), side)
}

/** A member's duels this week, from their own side: what they played and won. */
export function memberDuels(record: ClashRecord, side: ClashSide, ids: readonly string[]) {
  const mine = new Set(ids)
  const duels = Object.values(record.days).flatMap(day => (day.played ?? []).filter(duel => mine.has(side === 'home' ? duel.home : duel.away)).map(duel => ({ weekday: day.weekday, duel })))
  const results = duels.map(({ duel }) => (side === 'home' ? resultOf(duel.goalsHome, duel.goalsAway) : resultOf(duel.goalsAway, duel.goalsHome)))
  return { played: duels.length, wins: results.filter(result => result === 'win').length, results }
}

/** Pays a member's Clash chest: the crew's result (less against a house or ghost crew) and their own duel wins. */
export function claimClashChest(ctx: FlowContext, result: MatchResult, step: PairingStep, duelWins: number, week: number, chestBonus = 0): FlowResult<{ rewards: Reward[] }> {
  // The crew treasury's level makes the coins in it bigger.
  const rewards = withTreasury(clashChest(result, step, duelWins, ctx.config), chestBonus)
  let state = ctx.state
  const ledger: LedgerEntry[] = []
  for (const reward of rewards) {
    const paid = grantReward(state, reward, 'crew-clash', `week ${week}`)
    state = paid.state
    ledger.push(...paid.ledger)
  }
  return { state, ledger, extra: { rewards } }
}
