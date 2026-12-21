import type { Cabinet, ChanceKind } from './club-state'
import type { GameConfig, Reward } from './config'
import type { CupRule } from './config-cups'
import type { GauntletLadderId, GauntletTheme } from './config-gauntlet'
import type { CupOpponent } from './cup'
import type { FlowContext, FlowResult, LedgerEntry } from './flow'
import type { MatchEvent, MatchResult, Odds } from './match'
import type { FormationId } from './positions'
import type { LineupSnapshot } from './snapshot'
import { createRng, hashSeed } from '@ld/utils/random/rng'
import { teamName } from './album'
import { NATIONS } from './catalogue'
import { lineupForMatch } from './club'
import { gauntletOpen } from './config-gauntlet'
import { crewWeek } from './crew'
import { ruleAutoPick, rulePlayers, ruleProblems } from './cup-rules'
import { GameRuleError } from './errors'
import { tacticsBoost } from './grounds'
import { CLUB_SUFFIXES } from './league'
import { leagueName } from './league-names'
import { scoreLineup, sideOf, SLOT_COUNT } from './lineup'
import { matchOdds } from './match'
import { FORMATION_IDS, isFormationId } from './positions'
import { addXp, grantReward } from './progress'
import { evenSnapshot, snapshotScore } from './snapshot'

export { gauntletOpen }

// The Gauntlet: three weekly ladders (Mixed, Nations, Clubs) of matches against made-up sides a little stronger every
// rung. Only a win clears a rung; anything else is played again. The squad is the limit: opponents get stronger for
// ever, so every club gets stuck somewhere, and comes back with a better side. A rung pays the first time it is won in
// a week. Weeks are the cups' (Monday, UK midnight). These rules run on the server for every match; the app uses them
// to show the next opponent, the odds and what a rung pays.
//
// A run is one club's week on one ladder (the api keeps it in its own row). A match is kicked off by the server, which
// decides its result from a seed the app never sees, and finished once its playing time has passed: the moment the
// player took (or not) can add one goal.

export interface GauntletOpponent extends CupOpponent {
  rung: number
}

/** A match in play: the base result is decided at kick-off; the moment can add one goal when it is finished. */
export interface GauntletMatch {
  /**
   * The match's own name, set at kick-off and never changed (`gauntletMatchId`): a finish names it, so a finish sent
   * late (a lost answer, another device) can never settle a later match.
   */
  id: string
  /** The week it was kicked off in. Its finish goes to that week's run, whatever the clock says by then. */
  week: number
  rung: number
  /** The club's matches this week on the ladder before this one: part of the seed, so every attempt is new. */
  attempt: number
  seed: string
  kickoffAt: number
  /** When the match has played out: a finish is accepted from a little before this (`minigames.clockSlack`). */
  endsAt: number
  opponent: { name: string, rating: number, formation: FormationId }
  /** Our side's strength in the Gauntlet: chemistry, album, Tactics Room and theme included. */
  strength: number
  goalsFor: number
  goalsAgainst: number
  events: MatchEvent[]
  moment: GauntletMoment
  /** Our side by card id, as it kicked off, for the match's report. Absent on a match from before it was kept. */
  side?: { formation: FormationId, lineup: Array<string | null> }
}

/** The match's one moment: an attacking chance (a goal for us if scored), at a minute, played at the rung's pace. */
export interface GauntletMoment {
  kind: ChanceKind
  cabinet: Cabinet
  minute: number
  difficulty: number
  /** The Clinical skill of the side that played: the moment is that much easier. */
  boost: number
  /** The seed the mini-game is drawn and replayed with. */
  seed: string
}

/** One club's week on one ladder. */
export interface GauntletRun {
  week: number
  ladder: GauntletLadderId
  /** The rung to play next. Rungs below it are cleared. */
  rung: number
  /** The rung the week started on: 1, or further up with a head start from last week. */
  start: number
  /** Matches since the last win (or the week's start): a draw counts, or a run of draws would never stop. */
  winless: number
  /** Matches played this week. */
  played: number
  /** When the highest rung was cleared: ties on the weekly table go to whoever got there first. */
  clearedAt: number | null
  match: GauntletMatch | null
  /**
   * The last match settled, kept so an app whose finish answer was lost can show the saved result. Absent before the
   * week's first result (and on a run saved before it was kept).
   */
  last?: GauntletSettled | null
}

/** A settled match's result with the moment, and what it paid. */
export interface GauntletSettled {
  /** The match it settled (`GauntletMatch.id`). */
  matchId: string
  rung: number
  goalsFor: number
  goalsAgainst: number
  result: MatchResult
  /** Whether the moment was played and scored. */
  scored: boolean
  /** The rung cleared, or null when it was not won. */
  cleared: number | null
  rewards: Reward[]
}

/** A finished match: its result, what it paid, and the run after it. */
export interface GauntletFinish extends GauntletSettled {
  run: GauntletRun
}

export const gauntletWeek = (now: number, config: Pick<GameConfig, 'crews'>) => crewWeek(now, config)

/** This week's theme: the themes take turns, week by week. */
export function gauntletTheme(week: number, config: Pick<GameConfig, 'gauntlet'>): GauntletTheme {
  const { themes } = config.gauntlet
  return themes[((week % themes.length) + themes.length) % themes.length]
}

/** The strength of a rung's opponent: no cap, every rung a step stronger. */
export function gauntletRating(ladder: GauntletLadderId, rung: number, config: Pick<GameConfig, 'gauntlet'>): number {
  const { startStrength, stepPerRung } = config.gauntlet.ladders[ladder]
  return startStrength + (Math.max(1, rung) - 1) * stepPerRung
}

/** A rung's opponent: the same for everyone that week (so the table is fair), a made-up side of even players. */
export function gauntletOpponent(week: number, ladder: GauntletLadderId, rung: number, config: Pick<GameConfig, 'gauntlet'>): GauntletOpponent {
  const rng = createRng(hashSeed('gauntlet-side', week, ladder, rung))
  const rating = gauntletRating(ladder, rung, config)
  const name = rng.pick(NATIONS.flatMap(nation => CLUB_SUFFIXES.map(suffix => `${nation} ${suffix}`)))
  return { rung, name, rating, lineup: evenSnapshot(rng.pick(FORMATION_IDS), rating) }
}

/** What winning a rung pays the first time in a week: coins up to `rungRewardsUntil`, and a chest every `chestEvery`. */
export function gauntletReward(rung: number, config: Pick<GameConfig, 'gauntlet'>): Reward[] {
  const { rungRewardsUntil, chestEvery, rewards } = config.gauntlet
  const paid: Reward[] = []
  if (rung <= rungRewardsUntil)
    paid.push({ kind: 'coins', amount: rewards.rung.coinsBase + rewards.rung.coinsPerRung * rung })
  if (rung % chestEvery === 0)
    paid.push({ kind: 'coins', amount: rewards.chest.coinsBase + rewards.chest.coinsPerRung * rung }, ...rewards.chest.rewards)
  return paid
}

/** A ladder's rule, as the All-Comers Cup's rule check reads it. */
export function gauntletRule(ladder: GauntletLadderId): CupRule {
  if (ladder === 'nations')
    return { id: 'gauntlet-nations', name: 'Nations', text: 'All five from the same nation.', oneNation: true }
  if (ladder === 'clubs')
    return { id: 'gauntlet-clubs', name: 'Clubs', text: 'All five from one album team.', oneTeam: true }
  return { id: 'gauntlet-mixed', name: 'Mixed', text: 'Any five.' }
}

type Squad = Pick<FlowContext, 'cards' | 'players' | 'config'>

/** The groups a ladder is played by: each nation (Nations) or album team (Clubs), with how many of its players the squad has. */
export function gauntletGroups(ladder: GauntletLadderId, squad: Squad): Array<{ key: string, name: string, have: number }> {
  if (ladder === 'mixed')
    return [{ key: 'all', name: 'Any five', have: squad.cards.length }]
  const counts = new Map<string, number>()
  for (const player of rulePlayers(squad.cards.map(card => card.id), squad.cards, squad.players, squad.config)) {
    const key = ladder === 'nations' ? String(player?.nation) : player?.team
    if (player && key !== undefined)
      counts.set(key, (counts.get(key) ?? 0) + 1)
  }
  const name = (key: string) => (ladder === 'nations' ? NATIONS[Number(key)] ?? key : teamName(key))
  return [...counts.entries()].map(([key, have]) => ({ key, name: name(key), have })).sort((a, b) => b.have - a.have || a.key.localeCompare(b.key))
}

/** Whether a ladder can be played (the squad has a legal five), and if not, the group closest to it. */
export function gauntletLadderStatus(ladder: GauntletLadderId, squad: Squad): { open: boolean, closest: { name: string, have: number, need: number } | null } {
  const best = gauntletGroups(ladder, squad)[0]
  if (!best)
    return { open: false, closest: null }
  return { open: best.have >= SLOT_COUNT, closest: { name: best.name, have: Math.min(best.have, SLOT_COUNT), need: SLOT_COUNT } }
}

/** The strength the Gauntlet adds to a line-up: the Tactics Room, and the theme's for its nation or album team. */
export function gauntletBoost(input: { state: Pick<FlowContext['state'], 'grounds'>, ladder: GauntletLadderId, week: number, snapshot: LineupSnapshot, config: GameConfig }): number {
  const { state, ladder, week, snapshot, config } = input
  const theme = gauntletTheme(week, config)
  const players = snapshot.players.filter(player => player !== null)
  const featured = players.length === SLOT_COUNT && (
    (ladder === 'nations' && players.every(player => NATIONS[player.nation] === theme.nation))
    || (ladder === 'clubs' && players.every(player => player.team === theme.team)))
  return tacticsBoost(state, config) + (featured ? config.gauntlet.themeBoost : 0)
}

/** The first thing wrong with a Gauntlet line-up on a ladder, as a rule error; nothing when it may play. */
function checkLineup(ctx: Squad, ladder: GauntletLadderId, formation: string, lineup: ReadonlyArray<string | null>) {
  if (!isFormationId(formation))
    throw new GameRuleError('formation', 'That formation does not exist.')
  if (lineup.length !== SLOT_COUNT)
    throw new GameRuleError('lineup-size', `A lineup has ${SLOT_COUNT} slots.`)
  const chosen = lineup.filter((id): id is string => id !== null)
  if (new Set(chosen).size !== chosen.length)
    throw new GameRuleError('duplicate', 'A player can only fill one slot.')
  if (chosen.some(id => !ctx.cards.some(card => card.id === id)))
    throw new GameRuleError('not-owned', 'One of those players is not in your squad.')
  const problems = ruleProblems(rulePlayers(lineup, ctx.cards, ctx.players, ctx.config), gauntletRule(ladder))
  if (problems.length > 0)
    throw new GameRuleError('gauntlet-rule', problems[0])
}

/**
 * A line-up as it plays in the Gauntlet: checked against the ladder's rule, with the album bonus and the Gauntlet's
 * own boost (Tactics Room, theme) in the snapshot's bonus. No warm-up and no Big game: those are the league's and the
 * cups'.
 */
export function gauntletSide(ctx: Pick<FlowContext, 'state' | 'cards' | 'players' | 'config'>, ladder: GauntletLadderId, week: number, formation: string, lineup: ReadonlyArray<string | null>): { snapshot: LineupSnapshot, boost: number, strength: number } {
  checkLineup(ctx, ladder, formation, lineup)
  const fielded = lineupForMatch({ formation: formation as FormationId, lineup: [...lineup], album: ctx.state.album }, ctx.cards, ctx.players, ctx.config)
  const base: LineupSnapshot = { formation: fielded.formation, players: [...fielded.players], names: [...(fielded.names ?? [])], bonus: fielded.bonus ?? 0 }
  const boost = gauntletBoost({ state: ctx.state, ladder, week, snapshot: base, config: ctx.config })
  const snapshot = { ...base, bonus: base.bonus + boost }
  return { snapshot, boost, strength: Math.round(snapshotScore(snapshot, ctx.config) * 10) / 10 }
}

/** The best five for a formation inside a ladder's rule, optionally from one nation or album team (`group`). */
export function gauntletAutoPick(formation: FormationId, squad: Squad, ladder: GauntletLadderId, group?: string): Array<string | null> {
  const cards = group === undefined || ladder === 'mixed'
    ? squad.cards
    : squad.cards.filter((card) => {
        const player = rulePlayers([card.id], squad.cards, squad.players, squad.config)[0]
        return player !== null && (ladder === 'nations' ? String(player.nation) : player.team) === group
      })
  return ruleAutoPick(formation, cards, squad.players, gauntletRule(ladder), squad.config)
}

export interface GauntletPick {
  formation: FormationId
  lineup: Array<string | null>
  odds: Odds
  strength: number
}

/**
 * A legal line-up's chances against a rung's opponent, with its Gauntlet strength. Throws as `gauntletSide` does when
 * the line-up may not play the ladder.
 */
export function gauntletOdds(ctx: Pick<FlowContext, 'state' | 'cards' | 'players' | 'config'>, ladder: GauntletLadderId, week: number, opponent: GauntletOpponent, formation: FormationId, lineup: ReadonlyArray<string | null>): { odds: Odds, strength: number } {
  const { config } = ctx
  const theirs = sideOf(opponent.lineup.formation, scoreLineup(opponent.lineup.formation, opponent.lineup.players, config, opponent.lineup.bonus))
  const side = gauntletSide(ctx, ladder, week, formation, lineup)
  return { odds: matchOdds(sideOf(formation, scoreLineup(formation, side.snapshot.players, config, side.snapshot.bonus)), theirs, config), strength: side.strength }
}

/** "Best team": every formation's best legal five against the rung's opponent, the likeliest to win first. */
export function gauntletBest(ctx: Pick<FlowContext, 'state' | 'cards' | 'players' | 'config'>, ladder: GauntletLadderId, week: number, opponent: GauntletOpponent, group?: string): GauntletPick | null {
  const picks = FORMATION_IDS
    .map((formation) => {
      const lineup = gauntletAutoPick(formation, ctx, ladder, group)
      if (lineup.includes(null))
        return null
      return { formation, lineup, ...gauntletOdds(ctx, ladder, week, opponent, formation, lineup) }
    })
    .filter(pick => pick !== null)
    .sort((a, b) => b.odds.win - a.odds.win)
  return picks[0] ?? null
}

/** Whether auto-play stops: this many matches in a row without a win since it was started. */
export const gauntletStuck = (winlessSinceStart: number, config: Pick<GameConfig, 'gauntlet'>) => winlessSinceStart >= config.gauntlet.stopAfterWinlessMatches

/** Where a week starts on a ladder: a share of last week's best rung (cleared), and at least rung 1. */
export function gauntletStartRung(lastWeekBest: number, config: Pick<GameConfig, 'gauntlet'>): number {
  return Math.max(1, Math.floor(Math.max(0, lastWeekBest) * config.gauntlet.headStart) + 1)
}

/** Pays what clearing `rung` pays: its rewards and a Pass XP. */
export function payRung(state: FlowContext['state'], rung: number, ref: string, config: GameConfig) {
  let next = addXp(state, config.pass.xp.gauntletRung, config)
  const ledger: LedgerEntry[] = []
  const rewards = gauntletReward(rung, config)
  for (const reward of rewards) {
    const paid = grantReward(next, reward, 'gauntlet', ref)
    next = paid.state
    ledger.push(...paid.ledger)
  }
  return { state: next, ledger, rewards }
}

/**
 * Starts a club's week on a ladder: at rung 1, or part-way up from last week's best (`headStart`), with the rungs it
 * skips paid at once. The api keys the row by club, week and ladder, so a week is only ever started once.
 */
export function startGauntletWeek(ctx: FlowContext, ladder: GauntletLadderId, lastWeekBest: number): FlowResult<{ run: GauntletRun, rewards: Reward[] }> {
  const { config, now } = ctx
  if (!gauntletOpen(ctx.state.league.tier, config))
    throw new GameRuleError('gauntlet-locked', `The Gauntlet opens in ${leagueName(config.gauntlet.openTier, config)}.`)
  const week = gauntletWeek(now, config)
  const start = gauntletStartRung(lastWeekBest, config)
  let state = ctx.state
  const ledger: LedgerEntry[] = []
  const rewards: Reward[] = []
  for (let rung = 1; rung < start; rung++) {
    const paid = payRung(state, rung, `week ${week} ${ladder} rung ${rung}`, config)
    state = paid.state
    ledger.push(...paid.ledger)
    rewards.push(...paid.rewards)
  }
  const run: GauntletRun = { week, ladder, rung: start, start, winless: 0, played: 0, clearedAt: start > 1 ? now : null, match: null }
  return { state, ledger, extra: { run, rewards } }
}

/** The highest rung cleared: the weekly table's score. */
export const gauntletBestRung = (run: Pick<GauntletRun, 'rung'>) => run.rung - 1

/** One club on a ladder's weekly table: only its public parts. */
export interface GauntletBoardRow {
  rank: number
  clubName: string
  crest: number
  kitPrimary: string
  kitSecondary: string
  /** The highest rung cleared this week. */
  best: number
  you: boolean
}

/** One ladder as the Gauntlet screen shows it: the club's run this week (null before its first match), and the tables. */
export interface GauntletLadderView {
  ladder: GauntletLadderId
  run: GauntletRun | null
  /** Last week's highest rung on this ladder: this week starts at half of it (`headStart`). */
  lastWeekBest: number
  /**
   * Last week's run, or null: where a match kicked off before Monday's reset is still in play, or has its saved
   * result (`last`) for an app whose answer was lost over the turn of the week.
   */
  lastWeekRun: GauntletRun | null
  /** Everyone this week, best first. */
  board: GauntletBoardRow[]
  /** The club's crew this week, or null outside a crew. */
  crew: GauntletBoardRow[] | null
  /** The club's place on the Everyone table, or null before it has cleared a rung. */
  rank: number | null
}

export interface GauntletView {
  week: number
  /** Switched on, and the club's league is high enough. */
  open: boolean
  theme: GauntletTheme
  /** When the week ends (Monday, UK midnight). */
  resetsAt: number
  ladders: GauntletLadderView[]
  now: number
}

/** A run's place on a weekly table: the higher rung first, then whoever cleared it first. */
export function compareGauntletRuns(a: Pick<GauntletRun, 'rung' | 'clearedAt'>, b: Pick<GauntletRun, 'rung' | 'clearedAt'>): number {
  return b.rung - a.rung || (a.clearedAt ?? Number.MAX_SAFE_INTEGER) - (b.clearedAt ?? Number.MAX_SAFE_INTEGER)
}

/**
 * The weekly podium: a club that finished in the top places of a ladder's table (and cleared a rung) keeps the
 * badge for good. Given once the week is over, when the club starts its next week on that ladder.
 */
export function gauntletPodium<S extends Pick<FlowContext['state'], 'badges'>>(state: S, rank: number | null, best: number, config: Pick<GameConfig, 'gauntlet'>): S {
  const { top, badge } = config.gauntlet.podium
  if (rank === null || best < 1 || rank > top || state.badges.includes(badge))
    return state
  return { ...state, badges: [...state.badges, badge] }
}
