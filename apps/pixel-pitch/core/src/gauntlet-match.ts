import type { GameConfig } from './config'
import type { GauntletLadderId } from './config-gauntlet'
import type { FlowContext, FlowResult, LedgerEntry } from './flow'
import type { GauntletFinish, GauntletMatch, GauntletMoment, GauntletRun, GauntletSettled } from './gauntlet'
import type { MatchEvent, MatchResult } from './match'
import type { TieNews } from './tie-news'
import { createRng, hashSeed } from '@ld/utils/random/rng'
import { scorePlay } from './arcade-taps'
import { lineupForMatch } from './club'
import { gauntletOpen } from './config-gauntlet'
import { GameRuleError } from './errors'
import { rollKey } from './flow'
import { gauntletOpponent, gauntletRule, gauntletSide, gauntletWeek, payRung } from './gauntlet'
import { leagueName } from './league-names'
import { scoreLineup } from './lineup'
import { ATTACKING_CHANCES, CHANCE_CABINET, chanceScored } from './moments'
import { playConfig } from './play-config'
import { addBonusGoal, recordProgress } from './progress'
import { playSnapshots } from './snapshot'
import { tieOpponent } from './tie-news'

// A Gauntlet match from kick-off to its result. Each match has its own id from kick-off: a finish names it, and is
// refused once that match is no longer the one in play, so a late or repeated finish never settles a later match. A
// club plays one Gauntlet match at a time, across all its ladders.

const SECOND = 1000

/** A match's seed. The server's secret is in it, so nobody can try line-ups against a match on their phone first. */
export const gauntletSeed = (clubId: string | number, run: Pick<GauntletRun, 'week' | 'ladder' | 'rung' | 'played'>, secret?: string) => `gauntlet:${rollKey(clubId, secret)}:${run.week}:${run.ladder}:${run.rung}:${run.played}`

/** A match's id: its week, ladder and how many matches the club had played there that week. Never reused by a club. */
export const gauntletMatchId = (week: number, ladder: GauntletLadderId, attempt: number) => `${week}:${ladder}:${attempt}`

/** A run as saved before matches had ids: the match in play is given the id and week it would have had. */
export function normaliseGauntletRun(run: GauntletRun): GauntletRun {
  const { match } = run
  if (!match || (match.id && Number.isInteger(match.week)))
    return run
  return { ...run, match: { ...match, id: match.id || gauntletMatchId(run.week, run.ladder, match.attempt), week: Number.isInteger(match.week) ? match.week : run.week } }
}

/** The moment's tuning: a single round of its game at the rung's pace, made easier by Clinical. */
export function gauntletMomentConfig(moment: Pick<GauntletMoment, 'difficulty' | 'boost'>, config: GameConfig): GameConfig {
  return playConfig(config, { kind: 'chance', difficulty: moment.difficulty, boost: moment.boost })
}

/**
 * When the moment comes on the server's clock: its minute, as a share of the match's playing time. The app offers it
 * then whatever the written report is showing, so a player reading at their own pace (reduced motion) still gets it.
 */
export function gauntletMomentAt(match: Pick<GauntletMatch, 'kickoffAt' | 'endsAt' | 'moment'>, config: Pick<GameConfig, 'match'>): number {
  return match.kickoffAt + Math.round((match.endsAt - match.kickoffAt) * match.moment.minute / config.match.minutes)
}

/** The match being played now (its time not up) on any of these runs, with its run, or null. */
export function gauntletPlaying(runs: readonly GauntletRun[], now: number): GauntletRun | null {
  return runs.find(run => run.match !== null && now < run.match.endsAt) ?? null
}

/**
 * One match at a time across every ladder: refuses a kick-off while a match is being played on another ladder (or on
 * this one in last week's run, a match that runs over Monday midnight). The same run's own match is the kick-off's to
 * refuse (`gauntlet-playing`).
 */
export function checkGauntletOneAtATime(runs: readonly GauntletRun[], ladder: GauntletLadderId, week: number, now: number) {
  const playing = gauntletPlaying(runs.filter(run => run.ladder !== ladder || run.week !== week), now)
  if (playing)
    throw new GameRuleError('gauntlet-playing-elsewhere', `A Gauntlet match is being played on ${gauntletRule(playing.ladder).name}. One ladder at a time: let it finish first.`)
}

/**
 * Kicks off the next match on a ladder with this line-up. A match left in play whose time is up is settled first, at
 * its base result (its moment missed); one still playing refuses a new one. The base result is decided here; the
 * moment's minute, kind and pace come with it.
 */
export function kickOffGauntlet(ctx: FlowContext, run: GauntletRun, formation: string, lineup: ReadonlyArray<string | null>): FlowResult<{ run: GauntletRun, match: GauntletMatch, settled: GauntletFinish | null }> {
  const { config, now } = ctx
  if (!gauntletOpen(ctx.state.league.tier, config))
    throw new GameRuleError('gauntlet-locked', `The Gauntlet opens in ${leagueName(config.gauntlet.openTier, config)}.`)
  if (run.week !== gauntletWeek(now, config))
    throw new GameRuleError('gauntlet-week', 'That Gauntlet week is over. A new one has started.')
  let state = ctx.state
  let ledger: LedgerEntry[] = []
  let settled: GauntletFinish | null = null
  let ties: TieNews[] = []
  let current = normaliseGauntletRun(run)
  if (current.match) {
    if (now < current.match.endsAt)
      throw new GameRuleError('gauntlet-playing', 'A Gauntlet match is still being played.')
    const done = finishGauntletMatch(ctx, current, null)
    state = done.state
    ledger = done.ledger ?? []
    settled = done.extra!
    ties = done.ties ?? []
    current = settled.run
  }
  const at = { ...ctx, state }
  const side = gauntletSide(at, current.ladder, current.week, formation, lineup)
  const opponent = gauntletOpponent(current.week, current.ladder, current.rung, config)
  const seed = gauntletSeed(ctx.clubId, current, ctx.secret)
  const outcome = playSnapshots(side.snapshot, opponent.lineup, seed, config)
  const rng = createRng(hashSeed(seed, 'moment'))
  const kind = rng.pick(ATTACKING_CHANCES)
  const clinical = scoreLineup(side.snapshot.formation, side.snapshot.players, config, side.snapshot.bonus).skills.find(skill => skill.id === 'clinical')?.value ?? 0
  const moment: GauntletMoment = {
    kind,
    cabinet: CHANCE_CABINET[kind],
    minute: rng.int(5, config.match.minutes - 3),
    difficulty: Math.min(config.minigames.difficulty.max, current.rung * config.gauntlet.momentDifficultyPerRung),
    boost: clinical,
    seed: `${seed}:moment`,
  }
  const match: GauntletMatch = {
    id: gauntletMatchId(current.week, current.ladder, current.played),
    week: current.week,
    rung: current.rung,
    attempt: current.played,
    seed,
    kickoffAt: now,
    endsAt: now + config.gauntlet.matchSeconds * SECOND,
    opponent: { name: opponent.name, rating: opponent.rating, formation: opponent.lineup.formation },
    strength: side.strength,
    goalsFor: outcome.goalsFor,
    goalsAgainst: outcome.goalsAgainst,
    events: outcome.events,
    moment,
    side: { formation: side.snapshot.formation, lineup: [...lineup] },
  }
  const next = { ...current, match }
  // The day's first kick-off here adds the Gauntlet's bonus goal.
  return { state: addBonusGoal(state, 'gauntletRungs', config), ledger, ties, extra: { run: next, match, settled } }
}

/** A match's events with its moment's goal, when scored: at its minute, by the first player, as the app shows it. */
export function gauntletEvents(match: Pick<GauntletMatch, 'events' | 'moment'>, scored: boolean): MatchEvent[] {
  if (!scored)
    return match.events
  return [...match.events, { minute: match.moment.minute, side: 'for' as const, kind: 'goal' as const, slot: 0, chance: match.moment.kind }].sort((a, b) => a.minute - b.minute)
}

/** A finished match for its report, from the side it kicked off with. None for a match from before sides were kept. */
function gauntletTie(ctx: FlowContext, run: GauntletRun, match: GauntletMatch, scored: boolean, result: MatchResult): TieNews[] {
  if (!match.side)
    return []
  const { config } = ctx
  const fielded = lineupForMatch({ formation: match.side.formation, lineup: [...match.side.lineup], album: ctx.state.album }, ctx.cards, ctx.players, config)
  const opponent = gauntletOpponent(match.week, run.ladder, match.rung, config)
  const goalsFor = match.goalsFor + (scored ? 1 : 0)
  return [{
    kind: 'played',
    id: `gauntlet:${match.id}`,
    key: `gauntlet:${match.seed}`,
    competition: 'gauntlet',
    side: { formation: match.side.formation, lineup: [...match.side.lineup] },
    snapshot: { formation: fielded.formation, players: [...fielded.players], names: [...(fielded.names ?? [])], bonus: fielded.bonus ?? 0 },
    strength: match.strength,
    ...tieOpponent({ ...opponent, name: match.opponent.name, rating: match.opponent.rating, lineup: { ...opponent.lineup, formation: match.opponent.formation } }),
    outcome: { goalsFor, goalsAgainst: match.goalsAgainst, result, expectedFor: 0, expectedAgainst: 0, events: gauntletEvents(match, scored) },
    tier: ctx.state.league.tier,
    at: match.kickoffAt,
    settled: { decidedBy: null, shootout: null, advanced: result === 'win' },
  }]
}

const resultOf = (goalsFor: number, goalsAgainst: number): MatchResult => (goalsFor > goalsAgainst ? 'win' : goalsFor === goalsAgainst ? 'draw' : 'loss')

/**
 * Finishes the match in play, once its playing time has passed on the server clock (less `clockSlack`, as plays
 * allow). `taps` are the moment's play, replayed with its seed: scored, it adds one goal. Null is a moment not taken.
 * A win clears the rung, pays it and moves up; anything else stays on the rung. `matchId` names the match the finish
 * is for: once that match is settled (or another is in play) it is refused, so it can never settle a later one. The
 * result is kept on the run (`last`) for an app whose answer was lost.
 */
export function finishGauntletMatch(ctx: FlowContext, saved: GauntletRun, taps: unknown, matchId?: string): FlowResult<GauntletFinish> {
  const { config, now } = ctx
  const run = normaliseGauntletRun(saved)
  const match = run.match
  if (matchId !== undefined && match?.id !== matchId) {
    if (run.last?.matchId === matchId)
      throw new GameRuleError('gauntlet-match-settled', 'That Gauntlet match has already finished.')
    throw new GameRuleError('gauntlet-no-match', 'That Gauntlet match is not being played.')
  }
  if (!match)
    throw new GameRuleError('gauntlet-no-match', 'There is no Gauntlet match being played.')
  const length = match.endsAt - match.kickoffAt
  if (now - match.kickoffAt < length * config.minigames.clockSlack)
    throw new GameRuleError('too-fast', 'That match has not been played yet.')
  let scored = false
  if (taps !== null && taps !== undefined) {
    const { score, playMs } = scorePlay(match.moment.cabinet, match.moment.seed, taps, gauntletMomentConfig(match.moment, config))
    if (playMs > now - match.kickoffAt)
      throw new GameRuleError('too-fast', 'That moment was longer than the match.')
    scored = chanceScored(match.moment.kind, score, config)
  }
  const goalsFor = match.goalsFor + (scored ? 1 : 0)
  const result = resultOf(goalsFor, match.goalsAgainst)
  const won = result === 'win'
  let state = ctx.state
  let ledger: LedgerEntry[] = []
  let rewards: GauntletSettled['rewards'] = []
  if (won) {
    const paid = payRung(state, match.rung, `week ${run.week} ${run.ladder} rung ${match.rung}`, config)
    // A rung cleared counts towards the day's Gauntlet goal, paid or not (a rung above `paidRungs` still counts).
    state = recordProgress(paid.state, 'gauntletRungs')
    ledger = paid.ledger
    rewards = paid.rewards
  }
  const settled: GauntletSettled = { matchId: match.id, rung: match.rung, goalsFor, goalsAgainst: match.goalsAgainst, result, scored, cleared: won ? match.rung : null, rewards }
  const next: GauntletRun = {
    ...run,
    rung: won ? match.rung + 1 : match.rung,
    winless: won ? 0 : run.winless + 1,
    played: run.played + 1,
    clearedAt: won ? now : run.clearedAt,
    match: null,
    last: settled,
  }
  return { state, ledger, ties: gauntletTie(ctx, run, match, scored, result), extra: { ...settled, run: next } }
}
