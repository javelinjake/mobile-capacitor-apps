import type { KeeperOutcome, KeeperTap } from './arcade-games'
import type { ClubState, CupRun, CupTie, Ticket } from './club-state'
import type { GameConfig, Reward } from './config'
import type { LevelCup } from './config-cups'
import type { CupOpponent } from './cup'
import type { FlowContext, FlowResult } from './flow'
import type { MatchOutcome } from './match'
import type { PenaltyOutcome } from './minigames'
import type { LineupSnapshot } from './snapshot'
import { keeperOutcome, keeperRoundMs, keeperShots } from './arcade-games'
import { lineupForMatch } from './club'
import { cupById, cupDay, cupForTier, cupOpponent, cupToEnter, nextRound, playTie, settleTie, tieDay, tieSeed, winsOnRatings } from './cup'
import { GameRuleError } from './errors'
import { checkTiming } from './flow-arcade'
import { cupTieKey } from './match-fixture'
import { penaltyRounds, penaltyShot } from './minigames'
import { playConfig } from './play-config'
import { cupTieGame, cupTieSettlement } from './tie-news'

// What the player does in a level cup: play today's tie, and take a shoot-out after a level game. The catch-up in
// `syncClub` plays what they leave. Every result is the server's: the tie from its seed, the shoot-out replayed from
// the taps.

function snapshotOf(ctx: FlowContext): LineupSnapshot {
  const lineup = lineupForMatch(ctx.state, ctx.cards, ctx.players, ctx.config)
  return { formation: lineup.formation, players: [...lineup.players], names: [...(lineup.names ?? [])], bonus: lineup.bonus ?? 0 }
}

/** The run with a tie to play today, or a rule error a player can read. */
function todaysRun(state: ClubState, now: number, config: GameConfig): CupRun {
  const run = state.cups.run
  if (!run || run.status !== 'playing')
    throw new GameRuleError('no-cup', 'You are not in a cup just now.')
  if (tieDay(run, nextRound(run)) > cupDay(now, config))
    throw new GameRuleError('cup-tomorrow', 'Your next cup tie is tomorrow.')
  return run
}

export interface TiePlayed {
  round: number
  opponent: CupOpponent
  outcome: MatchOutcome
  /** The tie as settled; null when it ended level and waits for the shoot-out. */
  tie: CupTie | null
  rewards: Reward[]
}

/** Plays today's tie now, on the line-up as it is. A level game waits for the shoot-out. */
export function playCupTie(ctx: FlowContext): FlowResult<TiePlayed> {
  const { config, now, clubId, secret } = ctx
  const run = todaysRun(ctx.state, now, config)
  if (run.shootout)
    throw new GameRuleError('cup-shootout', 'This tie is going to penalties. Take the shoot-out.')
  const round = nextRound(run)
  const opponent = cupOpponent(run, round, config)
  const snapshot = snapshotOf(ctx)
  const outcome = playTie(snapshot, opponent, tieSeed(clubId, run, round, secret), config)
  const game = (tie: CupTie | null) => cupTieGame({ run, round, state: ctx.state, snapshot, opponent, outcome, at: now, tie })
  if (outcome.goalsFor === outcome.goalsAgainst) {
    const state: ClubState = { ...ctx.state, cups: { ...ctx.state.cups, run: { ...run, shootout: { goalsFor: outcome.goalsFor, goalsAgainst: outcome.goalsAgainst, started: false } } } }
    return { state, ties: [game(null)], extra: { round, opponent, outcome, tie: null, rewards: [] } }
  }
  const tie: CupTie = { round, day: cupDay(now, config), opponent: opponent.name, rating: opponent.rating, goalsFor: outcome.goalsFor, goalsAgainst: outcome.goalsAgainst, result: outcome.goalsFor > outcome.goalsAgainst ? 'win' : 'loss' }
  const paid = settleTie(ctx.state, tie, now, config)
  return { state: paid.state, ledger: paid.ledger, ties: [game(tie)], extra: { round, opponent, outcome, tie, rewards: paid.rewards } }
}

/** The shoot-out's tuning: the league's pace, with `cups.shootout` penalties and shots. */
export function shootoutConfig(config: GameConfig, ticket: Pick<Ticket, 'tier'>): GameConfig {
  const tuned = playConfig(config, { kind: 'shootout', tier: ticket.tier })
  const { penalties, saves } = config.cups.shootout
  return { ...tuned, minigames: { ...tuned.minigames, endless: false, pens: { ...tuned.minigames.pens, rounds: penalties }, keeper: { ...tuned.minigames.keeper, shots: saves } } }
}

const shootoutSeed = (clubId: string | number, run: CupRun, secret?: string) => `${tieSeed(clubId, run, nextRound(run), secret)}:shootout`

/**
 * Starts the shoot-out of today's level tie. One go: started again only straight after a crash (the club still holds
 * its ticket); otherwise a shoot-out begun and left is settled on ratings (`skipShootout`, or the catch-up).
 */
export function startShootout(ctx: FlowContext): FlowResult<{ ticket: Ticket }> {
  const { state, now, config, clubId, secret } = ctx
  const run = todaysRun(state, now, config)
  if (!run.shootout)
    throw new GameRuleError('no-shootout', 'There is no shoot-out to take.')
  if (run.shootout.started) {
    if (state.ticket?.kind === 'shootout')
      return { state, extra: { ticket: state.ticket } }
    throw new GameRuleError('shootout-started', 'You started this shoot-out and left it. It is settled on ratings.')
  }
  const number = state.ticketsIssued + 1
  const ticket: Ticket = { id: String(number), kind: 'shootout', seed: shootoutSeed(clubId, run, secret), issuedAt: now, paid: false, tier: run.tier }
  const next: ClubState = { ...state, ticketsIssued: number, ticket, cups: { ...state.cups, run: { ...run, shootout: { ...run.shootout, started: true } } } }
  return { state: next, extra: { ticket } }
}

/** What the player did in the shoot-out: when each penalty was struck (ms into its round), and each tap in goal. */
export interface ShootoutTaps {
  penalties: number[]
  saves: Array<KeeperTap | null>
}

export interface ShootoutResult {
  penalties: PenaltyOutcome[]
  saves: KeeperOutcome[]
  for: number
  against: number
  /** Still level after both: settled on ratings. */
  onRatings: boolean
  tie: CupTie
  rewards: Reward[]
}

/** Scores a shoot-out from its taps: our goals are penalties scored, theirs the shots not saved. */
export function scoreShootout(seed: string, taps: ShootoutTaps, config: GameConfig) {
  const rounds = penaltyRounds(seed, config)
  const shots = keeperShots(seed, config)
  if (taps.penalties.length !== rounds.length || taps.saves.length !== shots.length)
    throw new GameRuleError('bad-taps', `A shoot-out is ${rounds.length} penalties and ${shots.length} saves.`)
  const penalties = rounds.map((round, index) => penaltyShot(round, taps.penalties[index], config).outcome)
  const saves = shots.map((shot, index) => keeperOutcome(shot, taps.saves[index], config))
  const playMs = taps.penalties.reduce((sum, ms) => sum + ms, 0) + shots.reduce((sum, shot, index) => sum + keeperRoundMs(shot, taps.saves[index]), 0)
  const scored = penalties.filter(outcome => outcome === 'goal' || outcome === 'corner').length
  const conceded = saves.filter(outcome => outcome !== 'saved').length
  return { penalties, saves, for: scored, against: conceded, playMs }
}

/** Finishes the shoot-out from its taps, replayed by the server, and settles the tie. */
export function finishShootout(ctx: FlowContext, taps: ShootoutTaps): FlowResult<ShootoutResult> {
  const { state, now, config } = ctx
  const ticket = state.ticket
  const run = state.cups.run
  // The ticket's seed has the secret of the save that started it, which has changed since: the run says it is this one.
  if (!ticket || ticket.kind !== 'shootout' || !run?.shootout?.started)
    throw new GameRuleError('no-ticket', 'Start the shoot-out first.')
  const score = scoreShootout(ticket.seed, taps, shootoutConfig(config, ticket))
  checkTiming(ticket, score.playMs, ctx)
  const round = nextRound(run)
  const opponent = cupOpponent(run, round, config)
  const onRatings = score.for === score.against
  const won = onRatings ? winsOnRatings(snapshotOf(ctx), opponent.rating, ticket.seed, config) : score.for > score.against
  const tie: CupTie = { round, day: cupDay(now, config), opponent: opponent.name, rating: opponent.rating, goalsFor: run.shootout.goalsFor, goalsAgainst: run.shootout.goalsAgainst, shootout: { for: score.for, against: score.against }, result: won ? 'win' : 'loss' }
  const paid = settleTie({ ...state, ticket: null }, tie, now, config)
  const ties = [{ kind: 'settled' as const, id: cupTieKey(run, round), settled: cupTieSettlement(tie) }]
  return { state: paid.state, ledger: paid.ledger, ties, extra: { penalties: score.penalties, saves: score.saves, for: score.for, against: score.against, onRatings, tie, rewards: paid.rewards } }
}

/** Leaves the shoot-out to the sides' ratings, as the catch-up would at the end of the day. */
export function skipShootout(ctx: FlowContext): FlowResult<{ tie: CupTie, rewards: Reward[] }> {
  const { state, now, config, clubId, secret } = ctx
  const run = todaysRun(state, now, config)
  if (!run.shootout)
    throw new GameRuleError('no-shootout', 'There is no shoot-out to take.')
  const round = nextRound(run)
  const opponent = cupOpponent(run, round, config)
  const won = winsOnRatings(snapshotOf(ctx), opponent.rating, tieSeed(clubId, run, round, secret), config)
  const tie: CupTie = { round, day: cupDay(now, config), opponent: opponent.name, rating: opponent.rating, goalsFor: run.shootout.goalsFor, goalsAgainst: run.shootout.goalsAgainst, shootout: 'ratings', result: won ? 'win' : 'loss' }
  const paid = settleTie({ ...state, ticket: state.ticket?.kind === 'shootout' ? null : state.ticket }, tie, now, config)
  const ties = [{ kind: 'settled' as const, id: cupTieKey(run, round), settled: cupTieSettlement(tie) }]
  return { state: paid.state, ledger: paid.ledger, ties, extra: { tie, rewards: paid.rewards } }
}

/** The Cups tab: the run, what is next, and the cup to come. */
export interface CupView {
  cup: LevelCup | null
  run: CupRun | null
  /** Today's tie: its round and opponent, whether it is waiting for a shoot-out. Null when there is none today. */
  today: { round: number, opponent: CupOpponent, shootout: CupRun['shootout'] } | null
  /** How many rounds the run's cup has. */
  rounds: number
  /** The cup the club's level plays and when it next starts (a local day), for a club not in one now. */
  next: { cup: LevelCup, day: number } | null
}

export function cupView(state: Pick<ClubState, 'cups' | 'league'>, now: number, config: GameConfig): CupView {
  const run = state.cups.run
  const cup = run ? cupById(run.cup, config) : null
  const today = cupDay(now, config)
  const round = run ? nextRound(run) : 0
  const due = run?.status === 'playing' && tieDay(run, round) <= today
  const levelCup = cupForTier(state.league.tier, config)
  let next: CupView['next'] = null
  if (levelCup && run?.status !== 'playing' && !cupToEnter(state, now, config)) {
    if (levelCup.weekly)
      next = { cup: levelCup, day: today + 7 - ((today + 3) % 7) }
    else if (!state.cups.once.includes(levelCup.id))
      next = { cup: levelCup, day: Math.max(today, state.cups.firstDay + levelCup.startAfterDays) }
  }
  return {
    cup,
    run,
    today: run && due ? { round, opponent: cupOpponent(run, round, config), shootout: run.shootout } : null,
    rounds: cup?.rounds ?? 0,
    next,
  }
}
