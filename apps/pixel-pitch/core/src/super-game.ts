import type { AnyTaps } from './arcade-taps'
import type { Cabinet, ClubState, Ticket } from './club-state'
import type { GameConfig, Reward } from './config'
import type { SuperComputer } from './crew-games'
import type { CrewGo } from './crew-goes'
import type { FlowContext, FlowResult, LedgerEntry } from './flow'
import type { MatchResult } from './match'
import type { LineupSnapshot } from './snapshot'
import { cabinetMax, scorePlay } from './arcade-taps'
import { superChest, superEntryPoints, superQualifies, superSchedule, superSeed } from './crew-games'
import { finishedGo, goCounts } from './crew-goes'
import { withTreasury } from './crew-treasury'
import { GameRuleError } from './errors'
import { checkTiming } from './flow-arcade'
import { playConfig } from './play-config'
import { grantReward } from './progress'
import { playSnapshots, snapshotScore } from './snapshot'

// The Super Computer Clash, week by week. Before Saturday's kick-off: who is in, who is close, and each member's one
// arcade go. At kick-off the week settles in one go: every qualifier's game against the Super Computer is played from
// the line-up in force at that moment (their snapshot), their arcade go is added, and the crew's total is set against
// the target. The api stores the result; every number in it comes from here.

/** A member as the week sees them: who they are, when they joined and left, their line-up at kick-off, their go. */
export interface SuperMember {
  /** Their membership's id. */
  id: string
  owner: string
  clubName: string
  joinedAt: number
  leftAt: number | null
  /** The line-up in force at kick-off; null for a player with no line-up. */
  lineup: LineupSnapshot | null
  /** Their go this week; one left open or held counts 0. */
  arcade: CrewGo | null
}

export type SuperMiss = 'rating' | 'late'

/** One member's part in a settled week. */
export interface SuperLine {
  id: string
  owner: string
  clubName: string
  lineupScore: number
  qualified: boolean
  /** Why they did not play: a line-up under the entry rating, or joined after the Friday deadline. */
  miss: SuperMiss | null
  goalsFor: number
  goalsAgainst: number
  result: MatchResult | null
  /** Their arcade go's share of the game's top score; 0 when they had none. */
  arcadeShare: number
  points: number
}

export interface SuperSettlement {
  lines: SuperLine[]
  points: number
  beaten: boolean
  /** Fewer than `crews.minMembers` were in the crew at kick-off: the week does not count. */
  tooFew: boolean
}

/** Whether a member was in the crew at kick-off: joined before it, and not gone by then. */
export const presentAt = (member: Pick<SuperMember, 'joinedAt' | 'leftAt'>, at: number) => member.joinedAt < at && (member.leftAt === null || member.leftAt > at)

/**
 * Settles a crew's week: every member in the crew at kick-off is listed; those who joined in time with a line-up at or
 * above the entry rating play, each with their own seed. Their goals, win and arcade go make the crew's total. A crew
 * with fewer than `crews.minMembers` at kick-off plays, but cannot beat it: the week does not count. `salt` is the
 * server's secret for the week, so nobody can play the games out on their phone beforehand to pick a line-up.
 */
export function settleSuper(crewId: string, members: readonly SuperMember[], sc: SuperComputer, config: GameConfig, salt = ''): SuperSettlement {
  const { kickoffAt } = superSchedule(sc.week, config)
  const lines = members.filter(member => presentAt(member, kickoffAt)).map((member): SuperLine => {
    const lineupScore = member.lineup ? Math.round(snapshotScore(member.lineup, config) * 10) / 10 : 0
    const qualified = member.lineup !== null && superQualifies(lineupScore, member.joinedAt, sc, config)
    const miss: SuperMiss | null = qualified ? null : member.joinedAt >= superSchedule(sc.week, config).joinedBy ? 'late' : 'rating'
    const arcadeShare = qualified && goCounts(member.arcade) && member.arcade.max > 0 ? Math.min(1, member.arcade.score / member.arcade.max) : 0
    if (!qualified || !member.lineup)
      return { id: member.id, owner: member.owner, clubName: member.clubName, lineupScore, qualified, miss, goalsFor: 0, goalsAgainst: 0, result: null, arcadeShare: 0, points: 0 }
    // The secret goes last: the seed hash keeps a small state, so a secret first would be found from one result.
    const game = playSnapshots(member.lineup, sc.lineup, `${superSeed(crewId, sc.week, member.owner)}${salt ? `:${salt}` : ''}`, config, { big: true })
    const points = superEntryPoints({ goalsFor: game.goalsFor, result: game.result, arcadeShare }, sc, config)
    return { id: member.id, owner: member.owner, clubName: member.clubName, lineupScore, qualified, miss, goalsFor: game.goalsFor, goalsAgainst: game.goalsAgainst, result: game.result, arcadeShare, points }
  }).sort((a, b) => b.points - a.points || b.lineupScore - a.lineupScore || a.id.localeCompare(b.id))
  const points = lines.reduce((sum, line) => sum + line.points, 0)
  const tooFew = lines.length < config.crews.minMembers
  return { lines, points, beaten: !tooFew && points >= sc.target, tooFew }
}

/** Before kick-off: whether a member is in on their line-up now, or how many short they are, or joined too late. */
export function superStanding(lineupScore: number, joinedAt: number, sc: SuperComputer, config: Pick<GameConfig, 'crews'>) {
  const late = joinedAt >= superSchedule(sc.week, config).joinedBy
  const short = Math.max(0, Math.round((sc.entry - lineupScore) * 10) / 10)
  return { in: !late && short === 0, short, late }
}

// ---- The arcade go ----

/** The week's arcade go has one pattern for everyone, as the daily challenge does. */
export const superGoSeed = (week: number, cabinet: Cabinet) => `super-go:${week}:${cabinet}`

/**
 * Starts a member's one arcade go of the week, in the style's game, at their league's pace. Free: no energy. The api
 * checks it is their first this week (`goStart`), records it as begun, and replays the score from the ticket's seed.
 */
export function startSuperGo(ctx: FlowContext, sc: SuperComputer): FlowResult {
  const { state, now, config } = ctx
  if (now >= superSchedule(sc.week, config).kickoffAt)
    throw new GameRuleError('super-kicked-off', 'This week\'s game has kicked off. The next go is on Monday.')
  const number = state.ticketsIssued + 1
  const ticket: Ticket = { id: String(number), kind: 'super', cabinet: sc.cabinet, seed: superGoSeed(sc.week, sc.cabinet), issuedAt: now, paid: false, tier: state.league.tier }
  return { state: { ...state, ticketsIssued: number, ticket } }
}

export interface SuperGoResult {
  week: number
  cabinet: Cabinet
  score: number
  max: number
  /** When the go began: one finished after kick-off still counts if it began before. */
  startedAt: number
  /** The go to record: held if it ended too late after it began, or the bot check stopped it. */
  go: CrewGo
}

/** Finishes the arcade go from the game's taps, replayed by the server. Nothing is paid: it counts on Saturday. */
export function finishSuperGo(ctx: FlowContext, taps: AnyTaps): FlowResult<SuperGoResult> {
  const { state, config } = ctx
  const ticket = state.ticket
  if (!ticket || ticket.kind !== 'super' || !ticket.cabinet)
    throw new GameRuleError('no-ticket', 'Start your go first.')
  const tuned = playConfig(config, ticket)
  const { score, playMs } = scorePlay(ticket.cabinet, ticket.seed, taps, tuned)
  checkTiming(ticket, playMs, ctx)
  const week = Number(ticket.seed.split(':')[1])
  const max = cabinetMax(ticket.cabinet, tuned)
  const next: ClubState = { ...state, ticket: null }
  return { state: next, extra: { week, cabinet: ticket.cabinet, score, max, startedAt: ticket.issuedAt, go: finishedGo(ticket, { score, max, playMs }, taps, ctx.now, config) } }
}

/** Pays the chest for beating a Super Computer at `mark`. The api checks the player played and has not claimed it. */
export function claimSuperChest(ctx: FlowContext, mark: number, week: number, chestBonus = 0): FlowResult<{ rewards: Reward[] }> {
  // The crew treasury's level makes the coins in it bigger.
  const rewards = withTreasury(superChest(mark, ctx.config), chestBonus)
  let state = ctx.state
  const ledger: LedgerEntry[] = []
  for (const reward of rewards) {
    const paid = grantReward(state, reward, 'super-computer', `week ${week}`)
    state = paid.state
    ledger.push(...paid.ledger)
  }
  return { state, ledger, extra: { rewards } }
}

// ---- What the crew page shows ----

export interface SuperMemberView {
  /** Their membership's id. */
  id: string
  clubName: string
  /** Their line-up score now (before kick-off). */
  lineupScore: number
  self: boolean
  in: boolean
  /** How far under the entry rating they are; 0 when in. */
  short: number
  /** Joined after the Friday deadline: they play next week. */
  late: boolean
  /** Their arcade go's share of the top score, or null before they have had it. */
  arcadeShare: number | null
}

/** One week of the Super Computer Clash, as a member sees it. */
export interface SuperWeekView {
  week: number
  mark: number
  markName: string
  styleId: string
  styleLabel: string
  formation: SuperComputer['formation']
  rating: number
  entry: number
  target: number
  cabinet: Cabinet
  kickoffAt: number
  /** When the result is in: a little after kick-off, so a go begun before kick-off can finish. */
  settlesAt: number
  joinedBy: number
  settled: boolean
  /** Before kick-off: the crew, with who is in and who is close. */
  members: SuperMemberView[]
  /** After: every member's part, best first. */
  lines: SuperLine[] | null
  points: number | null
  beaten: boolean | null
  /** What beating it pays each member who played. */
  chest: Reward[]
  /** The caller's arcade go this week, or null before it: open while it is being played, held if it does not count. */
  myGo: CrewGo | null
  /** Whether the caller can have their arcade go now. */
  canGo: boolean
  /** The caller's chest: waiting, taken, or none (they did not play, or the crew did not win). */
  claim: 'ready' | 'claimed' | 'none'
}

export interface SuperView {
  current: SuperWeekView
  /** Last week, settled, while its chest may still be waiting. */
  previous: SuperWeekView | null
}
