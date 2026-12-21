import type { GameConfig } from './config'
import type { Fielded } from './lineup'
import type { MatchEvent, MatchResult } from './match'
import type { FormationId, Position } from './positions'
import type { Promotion } from './promotion'
import type { LeagueTable, TableRow } from './table'
import { createRng, hashSeed } from '@ld/utils/random/rng'
import { inventName, NATIONS } from './catalogue'
import { rollKey } from './flow'
import { dueCount, gapBefore, rampStart, skipMatches } from './league-schedule'
import { scoreLineup } from './lineup'
import { playMatch } from './match'
import { FORMATION_IDS, FORMATIONS } from './positions'
import { amendResult as amendTableResult, emptyTable, isTop, playRound, pointsOf as pointsOfRecord, tableRows } from './table'

/** Where a club stands in the ladder. Tier 1 is League 5 and tier 5 is League 1; Prestige tiers continue from 6. */
export interface LeagueState {
  tier: number
  points: number
  /** Matches played or skipped so far. Seeds each match and picks the next rival. */
  fixtureNo: number
  nextKickoffAt: number
  /** ATT bonus waiting for the next match from the warm-up kick. */
  warmupBonus: number
  /** `fixtureNo` when the club arrived in this tier, so the table knows how many rounds have been played in it. */
  tierStartNo?: number
  /**
   * The league table for this tier, played round by round with the club's matches. Missing for a club saved before
   * the table was stored, until `backfillTable` rebuilds it from the club's matches.
   */
  table?: LeagueTable
  /**
   * The match after the club's first promotion, from which the gaps ease into the full interval (`gapBefore`). Unset
   * until then: in Park League 3 the opening run ends at `openingRun.maxMatches` instead.
   */
  rampFrom?: number
}

export function newLeagueState(now: number, config: GameConfig): LeagueState {
  return { tier: 1, points: 0, fixtureNo: 0, nextKickoffAt: now + gapBefore(0, { tier: 1 }, config), warmupBonus: 0, tierStartNo: 0, table: emptyTable(config.league.teams - 1) }
}

/** Points needed to go up from `tier`. Each league asks more than the last; the Prestige tiers keep climbing. */
export function promotionGate(tier: number, config: GameConfig): number {
  const gates = config.league.promotionPoints
  const index = Math.max(1, tier) - 1
  return index < gates.length ? gates[index] : gates[gates.length - 1] + (index - gates.length + 1) * config.league.prestigeGateStep
}

/**
 * The tier rivals stop growing by `rivalStep` and the +2% coin bonus starts after (today's Floodlit League 2, once
 * League 1). Only the rules: the names come from `league.levels`.
 */
const LAST_LEAGUE_TIER = 5

/**
 * Average rating of the rivals in a tier. Each league up adds `rivalStep`; each Prestige tier adds the smaller
 * `rivalPrestigeStep`, up to `rivalMaxRating`, so the ladder keeps getting harder without outgrowing the best cards.
 */
export function tierRating(tier: number, config: GameConfig): number {
  const { rivalBaseRating, rivalStep, rivalPrestigeStep, rivalMaxRating } = config.league
  const at = Math.max(1, tier)
  const leagues = Math.min(at, LAST_LEAGUE_TIER) - 1
  const prestige = Math.max(0, at - LAST_LEAGUE_TIER)
  return Math.min(rivalMaxRating, rivalBaseRating + leagues * rivalStep + prestige * rivalPrestigeStep)
}

/** Tiers reached past `LAST_LEAGUE_TIER`, each worth the coin bonus: 0 until the club goes up from Floodlit League 2. */
export const prestigeLevel = (tier: number) => Math.max(0, tier - LAST_LEAGUE_TIER)

/** Coins with the club's bonus: +2% for each tier reached past `LAST_LEAGUE_TIER`, by default. */
export function withPrestige(coins: number, tier: number, config: GameConfig): number {
  return Math.round(coins * (1 + prestigeLevel(tier) * config.prestige.coinBonusPerTier))
}

export interface Rival {
  index: number
  name: string
  formation: FormationId
  rating: number
  att: number
  def: number
  roles: readonly Position[]
  /** Invented names for the five players, in the order of `roles`. The same every time for a tier and rival. */
  names: string[]
}

export const CLUB_SUFFIXES = ['Rovers', 'Athletic', 'Town', 'Wanderers', 'Albion', 'Rangers', 'City', 'Dynamos', 'United', 'Harriers']

/**
 * ATT and DEF of a side of five equally rated players, all in position, in a formation. A rival's rating is all of
 * its strength: its five are from five places, so chemistry adds nothing on top.
 */
export function formationStrength(formation: FormationId, rating: number, config: Pick<GameConfig, 'chemistry' | 'skills'>) {
  const players: Fielded[] = FORMATIONS[formation].roles.map((role, index) => ({ position: role, nation: index, rating }))
  const score = scoreLineup(formation, players, config)
  return { att: score.att, def: score.def }
}

/**
 * The five rivals in a tier: always the same five for a tier, strongest to weakest spread around the tier's rating.
 * `rivals = teams - 1`, because the player's club is the sixth.
 */
export function generateRivals(tier: number, config: GameConfig): Rival[] {
  const rng = createRng(hashSeed('rivals', tier))
  const count = config.league.teams - 1
  const names = rng.shuffle(NATIONS.flatMap(nation => CLUB_SUFFIXES.map(suffix => `${nation} ${suffix}`))).slice(0, count)
  const base = tierRating(tier, config)

  return names.map((name, index) => {
    const offset = count === 1 ? 0 : Math.round((index / (count - 1) - 0.5) * 2 * config.league.rivalSpread)
    const rating = base + offset
    const formation = rng.pick(FORMATION_IDS)
    const squad = rng.fork(`squad-${index}`)
    const used = new Set<string>()
    const names = FORMATIONS[formation].roles.map(() => {
      let player = ''
      while (!player || used.has(player))
        player = inventName(squad, squad.int(0, NATIONS.length - 1))
      used.add(player)
      return player
    })
    return { index, name, formation, rating, ...formationStrength(formation, rating, config), roles: FORMATIONS[formation].roles, names }
  })
}

export interface LineupForMatch {
  formation: FormationId
  players: ReadonlyArray<Fielded | null>
  /** Who is in each slot, for the match report. A missing name is shown as "A trialist". */
  names?: ReadonlyArray<string | null>
  /** Extra team power from finished album sets, as a fraction. */
  bonus?: number
}

/** The two squads' names in slot order, kept with the fixture so a match report reads the same later. */
export interface MatchSquads {
  ours: string[]
  theirs: string[]
}

export interface FixtureResult {
  no: number
  /** Our formation in this match. */
  formation: FormationId
  squads: MatchSquads
  tier: number
  kickoffAt: number
  rival: Pick<Rival, 'index' | 'name' | 'formation' | 'rating' | 'att' | 'def'>
  goalsFor: number
  goalsAgainst: number
  result: MatchResult
  points: number
  coins: number
  events: MatchEvent[]
  warmupBonus: number
  /** Set when this match took the club up a league. */
  promotedTo: number | null
}

export interface CatchUpResult {
  league: LeagueState
  results: FixtureResult[]
  coins: number
  /** Matches the player was away for so long that they were not played. */
  skipped: number
  /** Every promotion in this catch-up, in order, and whether the club went up as champions. */
  promotions: Promotion[]
}

/** The rival in league match `fixtureNo`: the league plays its five rivals in turn. */
export function rivalAt(tier: number, fixtureNo: number, config: GameConfig): Rival {
  const rivals = generateRivals(tier, config)
  return rivals[fixtureNo % rivals.length]
}

/** The next `count` league matches: their number, the rival, and when each kicks off. */
export function upcomingFixtures(league: LeagueState, config: GameConfig, count: number): Array<{ no: number, rival: Rival, kickoffAt: number }> {
  const rivals = generateRivals(league.tier, config)
  const next: Array<{ no: number, rival: Rival, kickoffAt: number }> = []
  let at = league.nextKickoffAt
  for (let step = 0; step < count; step++) {
    const no = league.fixtureNo + step
    if (step > 0)
      at += gapBefore(no, league, config)
    next.push({ no, rival: rivals[no % rivals.length], kickoffAt: at })
  }
  return next
}

/** The seed parts for a tier's table: the club and the tier, so a rival's results are the same on every device. */
const tableSeed = (clubId: string | number, tier: number) => [clubId, 'table', tier]

/**
 * Promotes when the points reach the gate, after the round is in the table: champions if the club is top of it with
 * those points. The table starts again in the new tier.
 */
function promoteIfDue(league: LeagueState, at: number, config: GameConfig): { league: LeagueState, promotion: Promotion | null } {
  if (league.points < promotionGate(league.tier, config))
    return { league, promotion: null }
  const champion = league.table ? isTop(league.table, league.points, config) : false
  const tier = league.tier + 1
  return {
    // The first promotion ends the opening run: from the next match the gaps ease into the full interval.
    league: { ...league, tier, points: 0, tierStartNo: league.fixtureNo, table: emptyTable(config.league.teams - 1), rampFrom: league.rampFrom ?? Math.min(league.fixtureNo, rampStart(league, config)) },
    promotion: { tier, at, champion },
  }
}

/**
 * A club's own result changed after it was played (a Big Chance scored): the table takes the new score, and the
 * points the gate. If they reach it, the club goes up there and then, as champions if it is top.
 */
export function amendLeague(league: LeagueState, change: { rival: number, before: [number, number], after: [number, number], points: number }, at: number, config: GameConfig): { league: LeagueState, promotion: Promotion | null } {
  const table = league.table ? amendTableResult(league.table, change.rival, change.before, change.after) : league.table
  return promoteIfDue({ ...league, points: league.points + change.points, ...(table ? { table } : {}) }, at, config)
}

/**
 * Rebuilds the table of a club saved before it was stored, from its matches in the current tier: each replayed
 * as a round, with the same seeds, so the rivals' results come out as if the table had always been kept. Matches
 * skipped while away have no record and count for nobody, as when they were skipped.
 */
export function backfillTable(fixtures: readonly FixtureResult[], league: LeagueState, clubId: string | number, config: GameConfig): LeagueTable {
  const sides = generateRivals(league.tier, config)
  const start = league.tierStartNo ?? 0
  return fixtures
    .filter(fixture => fixture.no >= start && fixture.tier === league.tier && fixture.no < league.fixtureNo)
    .sort((a, b) => a.no - b.no)
    .reduce((table, fixture) => playRound(table, { rival: fixture.rival.index, goalsFor: fixture.goalsFor, goalsAgainst: fixture.goalsAgainst, sides, seed: tableSeed(clubId, league.tier), round: fixture.no, config }), emptyTable(config.league.teams - 1))
}

/**
 * Makes the club's row in the table add up to its league points. The table shows the club's points (`league.points`,
 * which promotion reads) beside its record, so the two must agree. They did not for a club saved before the table was
 * kept whose older matches were no longer stored: the points stayed, the rebuilt record was short. The missing points
 * are put back as rounds (wins, then draws for what is left), each against the next rival in turn and with the other
 * rivals playing each other, so every side has still played the same number. A table that adds up is left as it is.
 */
export function alignTable(league: LeagueState, clubId: string | number, config: GameConfig): LeagueState {
  if (!league.table)
    return league
  const { winPoints, drawPoints } = config.league
  let gap = league.points - pointsOfRecord(league.table.club, config)
  if (gap <= 0)
    return league
  const sides = generateRivals(league.tier, config)
  let table = league.table
  for (let round = 0; gap > 0; round++) {
    const win = winPoints > 0 && gap >= winPoints
    if (!win && drawPoints <= 0)
      break
    // Numbered below every real match, so their seeds never repeat one.
    table = playRound(table, { rival: round % sides.length, goalsFor: win ? 2 : 1, goalsAgainst: 1, sides, seed: tableSeed(clubId, league.tier), round: -1 - round, config })
    gap -= win ? winPoints : drawPoints
  }
  return { ...league, table }
}

/** Matches of recent form the promotion estimate reads, and the fewest it needs before it trusts them. */
const FORM_MATCHES = 10
const FORM_LEAST = 3

export interface PromotionEta {
  /** Points still needed. */
  left: number
  /** Points a match it assumes. */
  perMatch: number
  /** Matches that would take. */
  matches: number
  /** Days, at one match every `matchIntervalHours`. */
  days: number
  /** From the club's own last matches in this league; false when it has played too few and an average is assumed. */
  fromForm: boolean
}

/**
 * How long promotion is likely to take: the points left, at the points a match the club took from its last ten league
 * matches in this league (a third of a win, a draw and a loss each when it has played fewer than three), and the days
 * that comes to. Null when there is nothing left, or the club's form has earned no points to go on.
 */
export function promotionEta(input: { league: LeagueState, fixtures: readonly FixtureResult[], config: GameConfig }): PromotionEta | null {
  const { league, fixtures, config } = input
  const left = Math.max(0, promotionGate(league.tier, config) - league.points)
  if (left === 0)
    return null
  const recent = fixtures
    .filter(fixture => fixture.no >= (league.tierStartNo ?? 0) && fixture.tier === league.tier)
    .sort((a, b) => b.no - a.no)
    .slice(0, FORM_MATCHES)
  const fromForm = recent.length >= FORM_LEAST
  const { winPoints, drawPoints, lossPoints, matchIntervalHours } = config.league
  const perMatch = fromForm ? recent.reduce((sum, fixture) => sum + fixture.points, 0) / recent.length : (winPoints + drawPoints + lossPoints) / 3
  if (perMatch <= 0)
    return null
  const matches = Math.ceil(left / perMatch)
  return { left, perMatch, matches, days: (matches * matchIntervalHours) / 24, fromForm }
}

export const pointsFor = (result: MatchResult, config: GameConfig) => (result === 'win' ? config.league.winPoints : result === 'draw' ? config.league.drawPoints : config.league.lossPoints)
export const coinsFor = (result: MatchResult, config: GameConfig) => (result === 'win' ? config.league.winCoins : result === 'draw' ? config.league.drawCoins : config.league.lossCoins)

/**
 * Plays every match that fell due while the player was away, in order, each from its own seed (club + match number), so
 * playing them later gives the same results as playing them on time. They use the lineup as it is now, because a
 * player who is away cannot change it. Every result pays coins; a loss pays no points. Reaching the tier's gate (`promotionGate`) promotes; there is no relegation.
 */
export function playDueFixtures(input: { league: LeagueState, lineup: LineupForMatch, clubId: string | number, config: GameConfig, now: number, secret?: string, assistant?: (kickoffAt: number) => number }): CatchUpResult {
  const { lineup, clubId, config, now, secret } = input
  let league = { ...input.league }
  const results: FixtureResult[] = []
  let coins = 0
  let skipped = 0

  const due = dueCount(league, now, config)
  const limit = config.league.maxCatchUpMatches
  if (due > limit) {
    // Away for longer than the limit: the oldest matches are not played, and the rival rotation moves on.
    skipped = due - limit
    league = skipMatches(league, skipped, config)
  }

  const score = scoreLineup(lineup.formation, lineup.players, config, lineup.bonus ?? 0)
  let rivals = generateRivals(league.tier, config)
  const promotions: Promotion[] = []

  // Until none is due: a promotion on the way can bring the next ones forward (the ramp after the first).
  while (league.nextKickoffAt <= now && results.length < limit) {
    const rival = rivals[league.fixtureNo % rivals.length]
    // The player's own warm-up or the office assistant's (as the office was at kick-off), the bigger.
    const warmup = Math.max(league.warmupBonus, input.assistant?.(league.nextKickoffAt) ?? 0)
    const outcome = playMatch({
      formation: lineup.formation,
      att: score.att,
      def: score.def,
      xgFor: score.xgFor,
      xgAgainst: score.xgAgainst,
      slots: score.slots.map(slot => ({ role: slot.role, score: slot.score })),
      opponent: { formation: rival.formation, att: rival.att, def: rival.def, roles: rival.roles },
      warmupBonus: warmup,
      seed: hashSeed(rollKey(clubId, secret), 'fixture', league.fixtureNo),
    }, config)

    const points = pointsFor(outcome.result, config)
    const matchCoins = withPrestige(coinsFor(outcome.result, config), league.tier, config)
    const kickoffAt = league.nextKickoffAt
    const tier = league.tier
    const no = league.fixtureNo

    // The round goes in the table (the club's match and the rivals' against each other), then the gate is checked.
    const table = playRound(league.table ?? emptyTable(rivals.length), { rival: rival.index, goalsFor: outcome.goalsFor, goalsAgainst: outcome.goalsAgainst, sides: rivals, seed: tableSeed(clubId, tier), round: no, config })
    const moved = promoteIfDue({ ...league, points: league.points + points, fixtureNo: no + 1, table }, kickoffAt, config)
    const promotedTo = moved.promotion?.tier ?? null
    if (moved.promotion)
      promotions.push(moved.promotion)

    results.push({
      no,
      formation: lineup.formation,
      squads: { ours: FORMATIONS[lineup.formation].roles.map((_, slot) => lineup.names?.[slot] ?? 'A trialist'), theirs: rival.names },
      tier,
      kickoffAt,
      rival: { index: rival.index, name: rival.name, formation: rival.formation, rating: rival.rating, att: rival.att, def: rival.def },
      goalsFor: outcome.goalsFor,
      goalsAgainst: outcome.goalsAgainst,
      result: outcome.result,
      points,
      coins: matchCoins,
      events: outcome.events,
      warmupBonus: warmup,
      promotedTo,
    })
    coins += matchCoins
    league = { ...moved.league, nextKickoffAt: kickoffAt + gapBefore(no + 1, moved.league, config), warmupBonus: 0, tierStartNo: promotedTo ? no + 1 : league.tierStartNo ?? 0 }
    if (promotedTo)
      rivals = generateRivals(league.tier, config)
  }

  return { league, results, coins, skipped, promotions }
}

/**
 * The six-team table for the club's current tier, as stored: every side's record and points, in order. A club saved
 * before the table was stored shows its points with empty records until its matches rebuild it (`backfillTable`).
 */
export function leagueTable(input: { league: LeagueState, clubName: string, config: GameConfig }): TableRow[] {
  const { league, clubName, config } = input
  const rivals = generateRivals(league.tier, config)
  return tableRows(league.table ?? emptyTable(rivals.length), { clubName, clubPoints: league.points, rivalNames: rivals.map(rival => rival.name), config })
}
