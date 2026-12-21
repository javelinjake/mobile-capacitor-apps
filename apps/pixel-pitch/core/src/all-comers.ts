import type { OwnedCard } from './cards'
import type { PlayerLookup } from './club'
import type { ClubState } from './club-state'
import type { GameConfig, Reward } from './config'
import type { CupRule } from './config-cups'
import type { CupOpponent } from './cup'
import type { FlowContext, FlowResult, LedgerEntry } from './flow'
import type { MatchOutcome, Odds } from './match'
import type { FormationId } from './positions'
import type { LineupSnapshot } from './snapshot'
import type { TieGame } from './tie-news'
import { createRng, hashSeed } from '@ld/utils/random/rng'
import { NATIONS } from './catalogue'
import { lineupForMatch } from './club'
import { crewWeek } from './crew'
import { cupDay, playTie, winsOnRatings } from './cup'
import { ruleAutoPick, rulePlayers, ruleProblems } from './cup-rules'
import { GameRuleError } from './errors'
import { CLUB_SUFFIXES } from './league'
import { leagueName } from './league-names'
import { scoreLineup, sideOf, SLOT_COUNT } from './lineup'
import { matchOdds } from './match'
import { allComersTieKey } from './match-fixture'
import { FORMATION_IDS, isFormationId } from './positions'
import { grantReward } from './progress'
import { evenSnapshot, snapshotScore } from './snapshot'
import { ratingsSettlement, tieOpponent } from './tie-news'

// The All-Comers Cup: one a week for every club from Park League 1, with the week's rule, against other players' cup
// line-ups (or, in a thin week and in the offline game, made-up sides near the club's strength). Not a knockout: play
// until three defeats or seven wins. The club keeps the cup's own line-up; the run (wins, defeats, ties) is the api's
// `cup-entries` row, and these are the rules both sides of it run.

type Cups = Pick<GameConfig, 'cups' | 'crews' | 'league'>

/** One tie in the All-Comers Cup. */
export interface AllComersTie {
  round: number
  /** The cup day it was played on. */
  day: number
  opponent: string
  rating: number
  goalsFor: number
  goalsAgainst: number
  result: 'win' | 'loss'
  /** Level after the game: settled on the sides' ratings. */
  onRatings?: boolean
}

/** A club's week in the All-Comers Cup. */
export interface AllComersRun {
  week: number
  wins: number
  losses: number
  ties: AllComersTie[]
  claimed: boolean
}

export const allComersWeek = (now: number, config: Pick<GameConfig, 'crews'>) => crewWeek(now, config)

/** This week's rule: the rules take turns, week by week. */
export function allComersRule(week: number, config: Pick<GameConfig, 'cups'>): CupRule {
  const { rules } = config.cups.allComers
  return rules[((week % rules.length) + rules.length) % rules.length]
}

export const allComersOpen = (tier: number, config: Pick<GameConfig, 'cups'>) => tier >= config.cups.allComers.openTier

/** Whether a run is over: enough wins, or enough defeats. */
export function runDone(run: Pick<AllComersRun, 'wins' | 'losses'>, config: Pick<GameConfig, 'cups'>) {
  return run.wins >= config.cups.allComers.wins || run.losses >= config.cups.allComers.losses
}

/** Ties played today, against `tiesPerDay`. */
export function tiesToday(run: Pick<AllComersRun, 'ties'>, now: number, config: Pick<GameConfig, 'crews'>) {
  return run.ties.filter(tie => tie.day === cupDay(now, config)).length
}

/** What `wins` wins pay. */
export function allComersReward(wins: number, config: Pick<GameConfig, 'cups'>): Reward[] {
  const { rewards } = config.cups.allComers
  return rewards[Math.min(wins, rewards.length - 1)] ?? []
}

export const newRun = (week: number): AllComersRun => ({ week, wins: 0, losses: 0, ties: [], claimed: false })

/** The cup line-up as a match sees it. */
export function allComersSnapshot(ctx: Pick<FlowContext, 'state' | 'cards' | 'players' | 'config'>): LineupSnapshot | null {
  const cup = ctx.state.allComers
  if (!cup)
    return null
  const lineup = lineupForMatch({ formation: cup.formation, lineup: cup.lineup, album: ctx.state.album }, ctx.cards, ctx.players, ctx.config)
  return { formation: lineup.formation, players: [...lineup.players], names: [...(lineup.names ?? [])], bonus: lineup.bonus ?? 0 }
}

/** The first thing wrong with a cup line-up under this week's rule, as a rule error; nothing when it meets it. */
function checkLineup(ctx: Pick<FlowContext, 'cards' | 'players' | 'config'>, lineup: ReadonlyArray<string | null>, rule: CupRule, lead = '') {
  const problems = ruleProblems(rulePlayers(lineup, ctx.cards, ctx.players, ctx.config), rule)
  if (problems.length > 0)
    throw new GameRuleError('cup-rule', `${lead}${problems[0]}`)
}

/**
 * The cup line-up as it plays now, checked against its week's rule again. The rule is checked when the line-up is
 * saved, but training or a merge since then raises a card's rating on the same card, which can take it over the cap: a
 * tie is never played over the rule, here, where the api and the offline game both play it.
 */
export function allComersSide(ctx: Pick<FlowContext, 'state' | 'cards' | 'players' | 'config'>): LineupSnapshot {
  const cup = ctx.state.allComers
  if (!cup)
    throw new GameRuleError('cup-not-entered', 'Enter this week\'s All-Comers Cup first.')
  checkLineup(ctx, cup.lineup, allComersRule(cup.week, ctx.config), 'Your cup team no longer meets this week\'s rule. Change it to play. ')
  return allComersSnapshot(ctx)!
}

/**
 * Enters this week's All-Comers Cup for the fee, with the best line-up the squad has inside the week's rule (changed
 * afterwards with `setAllComersLineup`). Refused before the fee is taken when the squad has no five who meet the rule.
 */
export function enterAllComers(ctx: FlowContext): FlowResult<{ week: number, rule: CupRule }> {
  const { state, config, now } = ctx
  const { fee, openTier } = config.cups.allComers
  if (!allComersOpen(state.league.tier, config))
    throw new GameRuleError('cup-locked', `The All-Comers Cup opens in ${leagueName(openTier, config)}.`)
  const week = allComersWeek(now, config)
  if (state.allComers?.week === week)
    throw new GameRuleError('cup-entered', 'You are in this week\'s All-Comers Cup.')
  if (state.coins < fee)
    throw new GameRuleError('coins', `Entry costs ${fee.toLocaleString('en-GB')} coins.`)
  const rule = allComersRule(week, config)
  const lineup = ruleAutoPick(state.formation, ctx.cards, ctx.players, rule, config)
  if (lineup.includes(null))
    throw new GameRuleError('cup-rule', `You have no five players who meet this week's rule: ${rule.text}`)
  const next: ClubState = { ...state, coins: state.coins - fee, allComers: { week, formation: state.formation, lineup } }
  return { state: next, ledger: fee > 0 ? [{ currency: 'coins', amount: -fee, reason: 'all-comers', ref: `week ${week}` }] : [], extra: { week, rule } }
}

/** Changes the cup line-up. It must meet the week's rule; the league line-up is untouched. */
export function setAllComersLineup(ctx: FlowContext, formation: string, lineup: ReadonlyArray<string | null>): FlowResult {
  const { state, config, now } = ctx
  const cup = state.allComers
  if (!cup || cup.week !== allComersWeek(now, config))
    throw new GameRuleError('cup-not-entered', 'Enter this week\'s All-Comers Cup first.')
  if (!isFormationId(formation))
    throw new GameRuleError('formation', 'That formation does not exist.')
  if (lineup.length !== SLOT_COUNT)
    throw new GameRuleError('lineup-size', `A lineup has ${SLOT_COUNT} slots.`)
  const chosen = lineup.filter((id): id is string => id !== null)
  if (new Set(chosen).size !== chosen.length)
    throw new GameRuleError('duplicate', 'A player can only fill one slot.')
  if (chosen.some(id => !ctx.cards.some(card => card.id === id)))
    throw new GameRuleError('not-owned', 'One of those players is not in your squad.')
  checkLineup(ctx, lineup, allComersRule(cup.week, config))
  return { state: { ...state, allComers: { ...cup, formation, lineup: [...lineup] } } }
}

/** Auto pick inside this week's rule, as a line-up to show or save. */
export function allComersAutoPick(ctx: FlowContext, formation = ctx.state.allComers?.formation ?? ctx.state.formation) {
  return ruleAutoPick(formation, ctx.cards, ctx.players, allComersRule(allComersWeek(ctx.now, ctx.config), ctx.config), ctx.config)
}

/**
 * A made-up side for a thin week (and the offline game): near the club's own strength, `fieldSpread` either side,
 * the same for a club, week and round.
 */
export function madeUpSide(week: number, clubId: string | number, round: number, strength: number, config: Pick<GameConfig, 'cups'>): CupOpponent {
  const rng = createRng(hashSeed('all-comers-side', week, clubId, round))
  const spread = config.cups.allComers.fieldSpread
  const rating = Math.max(1, Math.round(strength + (rng.next() * 2 - 1) * spread))
  const name = rng.pick(NATIONS.flatMap(nation => CLUB_SUFFIXES.map(suffix => `${nation} ${suffix}`)))
  return { name, rating, lineup: evenSnapshot(rng.pick(FORMATION_IDS), rating) }
}

export interface AllComersPlayed {
  run: AllComersRun
  tie: AllComersTie
  outcome: MatchOutcome
  /** The tie for its report. */
  game: TieGame
}

/**
 * Plays the next tie of a run against `opponent` with the club's cup line-up as it is now (`cup`): a big game, as the
 * level cups are; a level game goes to the stronger side on ratings. Refused when the run is over, today's ties are
 * played, or the cup line-up no longer meets the week's rule (`allComersSide`).
 */
export function playAllComersTie(input: { run: AllComersRun, cup: Pick<FlowContext, 'state' | 'cards' | 'players' | 'config'>, opponent: CupOpponent, seed: string, now: number }): AllComersPlayed {
  const { run, cup, opponent, seed, now } = input
  const { config } = cup
  if (runDone(run, config))
    throw new GameRuleError('cup-done', 'Your All-Comers Cup is over this week. Claim your reward.')
  if (run.week !== allComersWeek(now, config))
    throw new GameRuleError('cup-week', 'That week\'s All-Comers Cup is over.')
  if (tiesToday(run, now, config) >= config.cups.allComers.tiesPerDay)
    throw new GameRuleError('cup-today', `You can play ${config.cups.allComers.tiesPerDay} ties a day. More tomorrow.`)
  const ours = allComersSide(cup)
  const outcome = playTie(ours, opponent, seed, config)
  const level = outcome.goalsFor === outcome.goalsAgainst
  const won = level ? winsOnRatings(ours, opponent.rating, seed, config) : outcome.goalsFor > outcome.goalsAgainst
  const tie: AllComersTie = { round: run.ties.length + 1, day: cupDay(now, config), opponent: opponent.name, rating: opponent.rating, goalsFor: outcome.goalsFor, goalsAgainst: outcome.goalsAgainst, result: won ? 'win' : 'loss', ...(level ? { onRatings: true } : {}) }
  const id = allComersTieKey(run.week, tie.round)
  const side = cup.state.allComers!
  const game: TieGame = { kind: 'played', id, key: id, competition: 'all-comers', side: { formation: side.formation, lineup: [...side.lineup] }, snapshot: ours, ...tieOpponent(opponent), outcome, tier: cup.state.league.tier, at: now, settled: ratingsSettlement(outcome, won) }
  return { run: { ...run, ties: [...run.ties, tie], wins: run.wins + (won ? 1 : 0), losses: run.losses + (won ? 0 : 1) }, tie, outcome, game }
}

/** A cup line-up's strength, for pairing: its line-up score. */
export const cupStrength = (snapshot: LineupSnapshot, config: GameConfig) => Math.round(snapshotScore(snapshot, config) * 10) / 10

/** Pays a run's reward, once: when it is over, or its week has ended. The api marks the run claimed. */
export function claimAllComers(ctx: FlowContext, run: AllComersRun): FlowResult<{ rewards: Reward[] }> {
  const { config, now } = ctx
  if (run.claimed)
    throw new GameRuleError('claimed', 'You have taken this week\'s reward.')
  if (!runDone(run, config) && run.week >= allComersWeek(now, config))
    throw new GameRuleError('cup-playing', 'Your run is still going. Claim when it is over.')
  const rewards = allComersReward(run.wins, config)
  let state = ctx.state
  const ledger: LedgerEntry[] = []
  for (const reward of rewards) {
    const paid = grantReward(state, reward, 'all-comers', `week ${run.week}`)
    state = paid.state
    ledger.push(...paid.ledger)
  }
  return { state, ledger, extra: { rewards } }
}

/** A cup line-up is only for its week: the next sync after it lets it go, so its players can be sold again. */
export function expireAllComers(state: ClubState, now: number, config: Cups): ClubState {
  return state.allComers && state.allComers.week < allComersWeek(now, config) ? { ...state, allComers: null } : state
}

/** Cards in this week's cup line-up: they cannot be sold. */
export const inCupLineup = (state: Pick<ClubState, 'allComers'>, cardId: string) => Boolean(state.allComers?.lineup.includes(cardId))

/** A row of the week's board: only a club's public parts. */
export interface AllComersBoardRow {
  rank: number
  clubName: string
  crest: number
  kitPrimary: string
  kitSecondary: string
  wins: number
  losses: number
  you: boolean
}

/**
 * An All-Comers opponent as the app may see it: name, rating, look, and the side it plays (formation and names), so
 * the player can plan for it and the tie can be told as a match. Never the other club's owner or entry.
 */
export interface AllComersOpponent extends Pick<CupOpponent, 'name' | 'rating' | 'club'> {
  formation: LineupSnapshot['formation']
  names: Array<string | null>
}

/** The opponent drawn for a run's next tie: drawn when the club enters and after each tie, and played as drawn. */
export interface AllComersNext {
  round: number
  opponent: AllComersOpponent
}

/** Only what the player may see of an opponent. */
export function publicOpponent(opponent: CupOpponent): AllComersOpponent {
  return { name: opponent.name, rating: opponent.rating, ...(opponent.club ? { club: opponent.club } : {}), formation: opponent.lineup.formation, names: [...opponent.lineup.names] }
}

/** The All-Comers Cup as the app shows it. */
export interface AllComersView {
  week: number
  rule: CupRule
  open: boolean
  fee: number
  rewards: Reward[][]
  /** The club's run this week, or null before it enters. */
  run: AllComersRun | null
  /** Who the next tie is against, while the run goes on; null before entering, when it is over, or not drawn yet. */
  next: AllComersNext | null
  /** Last week's run, while its reward is not claimed. */
  lastWeek: (AllComersRun & { reward: Reward[] }) | null
  board: AllComersBoardRow[]
  now: number
}

/** A formation to meet the next opponent with: the best line-up inside the week's rule in it, and its odds. */
export interface CupReply {
  formation: FormationId
  lineup: Array<string | null>
  odds: Odds
  /** The chance of going through: a win, or half of a draw (settled by penalties or on ratings). */
  through: number
}

/**
 * Every formation's best cup line-up (inside the week's rule) against the drawn opponent, best first: the cup's
 * counter-pick, as the squad screen has one for the league. The opponent is known by its formation and strength, so it
 * is measured as an even side of that strength. A formation the squad cannot fill under the rule is left out.
 */
export function allComersReplies(input: { cards: readonly OwnedCard[], players: PlayerLookup, album: ClubState['album'], rule: CupRule, opponent: { formation: FormationId, rating: number }, config: GameConfig }): CupReply[] {
  const { cards, players, album, rule, opponent, config } = input
  const theirs = evenSnapshot(opponent.formation, opponent.rating)
  const rival = sideOf(theirs.formation, scoreLineup(theirs.formation, theirs.players, config, theirs.bonus))
  return FORMATION_IDS
    .map((formation) => {
      const lineup = ruleAutoPick(formation, cards, players, rule, config)
      const fielded = lineupForMatch({ formation, lineup, album }, cards, players, config)
      const odds = matchOdds(sideOf(formation, scoreLineup(formation, fielded.players, config, fielded.bonus ?? 0)), rival, config)
      return { formation, lineup, odds, through: odds.win + odds.draw / 2 }
    })
    .filter(reply => reply.lineup.every(id => id !== null))
    .sort((a, b) => b.through - a.through)
}
