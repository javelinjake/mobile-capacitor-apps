import type { ClubState, CupRun, CupSide, CupTie } from './club-state'
import type { GameConfig, Reward } from './config'
import type { LevelCup } from './config-cups'
import type { LedgerEntry } from './flow'
import type { MatchOutcome } from './match'
import type { LineupSnapshot } from './snapshot'
import type { TieNews } from './tie-news'
import { localDay, localInstant } from '@ld/utils/date/local-time'
import { createRng, hashSeed } from '@ld/utils/random/rng'
import { NATIONS } from './catalogue'
import { crewWeek, crewWeekFirstDay, crewWeekStart } from './crew'
import { CLUB_SUFFIXES, tierRating } from './league'
import { leagueLabel } from './league-names'
import { cupTieKey } from './match-fixture'
import { FORMATION_IDS } from './positions'
import { addXp, bumpCount, grantReward } from './progress'
import { evenSnapshot, playSnapshots, snapshotScore } from './snapshot'
import { cupTieGame, cupTieSettlement } from './tie-news'

// Level cups: a knockout a week (or once, for the Park Shield) beside the league, one tie a day against a computer
// side a little stronger each round. A tie is played when the player presses play, or by the catch-up once its day
// has gone, so a player away all week still gets their cup. A level game goes to a shoot-out the player takes
// themself (five penalties, then five saves); one left is settled on the sides' ratings. Days and weeks are the
// crews' (UK) days and weeks, so the cup turns over at the same moment for everyone.

type Cups = Pick<GameConfig, 'cups' | 'crews' | 'league'>

/** Today, as a cup counts days. */
export const cupDay = (now: number, config: Pick<GameConfig, 'crews'>) => localDay(now, config.crews.clock)

/** When the next cup day starts (UK midnight): when the day's ties come back, for every cup. */
export const nextCupDayStart = (now: number, config: Pick<GameConfig, 'crews'>) => localInstant(cupDay(now, config) + 1, 0, 0, config.crews.clock)

/** When the next cup week starts (Monday, UK midnight): when the weekly cups and the Gauntlet turn over. */
export const nextCupWeekStart = (now: number, config: Pick<GameConfig, 'crews'>) => crewWeekStart(crewWeek(now, config) + 1, config)

/** The cup a club at `tier` plays in, if its league level has one. */
export function cupForTier(tier: number, config: Cups): LevelCup | null {
  const level = leagueLabel(tier, config).id
  return config.cups.levels.find(cup => cup.level === level) ?? null
}

export const cupById = (id: string, config: Pick<GameConfig, 'cups'>) => config.cups.levels.find(cup => cup.id === id) ?? null

/** The day a run's round is played on. */
export const tieDay = (run: Pick<CupRun, 'startDay'>, round: number) => run.startDay + round - 1

/** The round a run plays next: one after the ties settled. */
export const nextRound = (run: Pick<CupRun, 'ties'>) => run.ties.length + 1

export interface CupOpponent {
  name: string
  rating: number
  lineup: LineupSnapshot
  /** Another player's club: its crest and kit. Absent for a computer side. */
  club?: Pick<CupSide, 'crest' | 'kitPrimary' | 'kitSecondary'>
}

/**
 * The rating a round's computer side has, and what a real club met in that round is chosen near: the club's own
 * strength when it entered (or the tier's rivals', if stronger), a little under it at first, stronger each round.
 */
export function cupRating(tier: number, round: number, config: GameConfig, strength = 0): number {
  return Math.round(Math.max(tierRating(tier, config), strength) + config.cups.firstOffset + config.cups.roundStep * (round - 1))
}

/** The side met in a round: a real club chosen for it, or the computer side: the entry league's rating, a little under it at first, stronger each round. */
export function cupOpponent(run: Pick<CupRun, 'cup' | 'week' | 'startDay' | 'tier' | 'sides' | 'strength'>, round: number, config: GameConfig): CupOpponent {
  const side = run.sides?.[round - 1]
  if (side)
    return { name: side.name, rating: side.rating, lineup: side.lineup, club: { crest: side.crest, kitPrimary: side.kitPrimary, kitSecondary: side.kitSecondary } }
  const rng = createRng(hashSeed('cup-side', run.cup, run.week, run.startDay, round))
  const name = rng.pick(NATIONS.flatMap(nation => CLUB_SUFFIXES.map(suffix => `${nation} ${suffix}`)))
  const rating = cupRating(run.tier, round, config, run.strength)
  return { name, rating, lineup: evenSnapshot(rng.pick(FORMATION_IDS), rating) }
}

/** A tie's seed. The server's secret goes last, so nobody can try line-ups against a tie on their phone beforehand. */
export function tieSeed(clubId: string | number, run: Pick<CupRun, 'cup' | 'week' | 'startDay'>, round: number, secret?: string) {
  return `cup:${clubId}:${run.cup}:${run.week}:${run.startDay}:${round}${secret ? `:${secret}` : ''}`
}

/** Plays a round's tie: a big game, as crew games are (the Big game skill counts). */
export function playTie(lineup: LineupSnapshot, opponent: CupOpponent, seed: string, config: GameConfig): MatchOutcome {
  return playSnapshots(lineup, opponent.lineup, seed, config, { big: true })
}

/** The stronger side's chance of winning a shoot-out settled on ratings, as the club's chance. */
export function ratingsChance(ours: number, theirs: number, config: Pick<GameConfig, 'cups'>): number {
  const { perPoint, minChance } = config.cups.shootout
  return Math.min(1 - minChance, Math.max(minChance, 0.5 + (ours - theirs) * perPoint))
}

/** Settles a shoot-out on ratings: whether the club wins it. */
export function winsOnRatings(lineup: LineupSnapshot, rating: number, seed: string, config: GameConfig): boolean {
  return createRng(hashSeed(seed, 'ratings')).next() < ratingsChance(snapshotScore(lineup, config), rating, config)
}

export interface TiePaid {
  state: ClubState
  ledger: LedgerEntry[]
  /** What winning the round, and the final, paid. */
  rewards: Reward[]
}

/**
 * Settles a round: the tie goes in the run, Pass XP for playing it, coins for winning it (times the round), and for
 * the final the winner's rewards and a trophy. A defeat puts the club out.
 */
export function settleTie(state: ClubState, tie: CupTie, now: number, config: GameConfig): TiePaid {
  const run = state.cups.run
  const cup = run ? cupById(run.cup, config) : null
  if (!run || !cup)
    return { state, ledger: [], rewards: [] }
  const won = tie.result === 'win'
  const final = won && tie.round >= cup.rounds
  const rewards: Reward[] = []
  if (won && cup.roundCoins > 0)
    rewards.push({ kind: 'coins', amount: cup.roundCoins * tie.round })
  if (final)
    rewards.push(...cup.winner)
  let next: ClubState = bumpCount(addXp(state, config.cups.xp.tie + (won ? config.cups.xp.win : 0), config), 'cupTies')
  const ledger: LedgerEntry[] = []
  for (const reward of rewards) {
    const paid = grantReward(next, reward, 'cup', `${cup.id}:${tie.round}`)
    next = paid.state
    ledger.push(...paid.ledger)
  }
  const status: CupRun['status'] = !won ? 'out' : final ? 'won' : 'playing'
  next = {
    ...next,
    cups: { ...next.cups, run: { ...run, ties: [...run.ties, tie], shootout: null, status } },
    trophies: final ? [...next.trophies, { tier: run.tier, at: now, cup: cup.id }] : next.trophies,
  }
  return { state: next, ledger, rewards }
}

/** A cup a club takes part in now: a new run, started today or (a weekly cup entered on Monday) on Monday. */
function enter(cup: LevelCup, tier: number, week: number, startDay: number): CupRun {
  return { cup: cup.id, week, startDay, tier, status: 'playing', ties: [], shootout: null }
}

/**
 * The run a club should be in now, if a new one starts: the weekly cup of its level, once a week, from Monday or
 * from its first visit of the week if there are days enough left to play it out; or a once-only cup, from
 * `startAfterDays` after the club was first seen (never on the sync that first sees it, which has no real sides). Never while a run is still being played: a club promoted mid-cup finishes it first.
 */
export function cupToEnter(state: Pick<ClubState, 'cups' | 'league'>, now: number, config: Cups): CupRun | null {
  const { run, once, firstDay } = state.cups
  if (run?.status === 'playing')
    return null
  const cup = cupForTier(state.league.tier, config)
  if (!cup)
    return null
  const today = cupDay(now, config)
  if (!cup.weekly)
    return firstDay < 0 || once.includes(cup.id) || today < firstDay + cup.startAfterDays ? null : enter(cup, state.league.tier, -1, today)
  const week = crewWeek(now, config)
  const sunday = crewWeekFirstDay(week) + 6
  if (run?.week === week || today + cup.rounds - 1 > sunday)
    return null
  return enter(cup, state.league.tier, week, today)
}

/** Real clubs to meet in a cup about to start, round by round, as the api found them (`cupSidesWanted`). */
export interface CupSides {
  cup: string
  tier: number
  sides: Array<CupSide | null>
}

/**
 * Whether the api should look for real clubs before this sync: the cup the club enters now, if one starts. Null when
 * none does (most syncs), so the search runs about once a week per club.
 */
export function cupSidesWanted(state: Pick<ClubState, 'cups' | 'league'>, now: number, config: Cups): { cup: LevelCup, tier: number } | null {
  // A club not seen before gets no cup on its first sync.
  if (state.cups.firstDay < 0)
    return null
  const run = cupToEnter(state, now, config)
  const cup = run ? cupById(run.cup, config) : null
  return run && cup ? { cup, tier: run.tier } : null
}

/**
 * Chooses the real clubs a cup's rounds meet, from `candidates` (other clubs at the level, with their newest line-up):
 * for each round one of the few nearest its rating, never the same club twice, or null for the computer side. `salt`
 * is the server's secret for the week, so nobody can work out who they will meet.
 */
export function pickCupSides(candidates: readonly CupSide[], cup: Pick<LevelCup, 'rounds'>, tier: number, salt: string, config: GameConfig, strength = 0): Array<CupSide | null> {
  const { within, choices } = config.cups.real
  const used = new Set<CupSide>()
  return Array.from({ length: cup.rounds }, (_, index) => {
    const target = cupRating(tier, index + 1, config, strength)
    const near = candidates
      .filter(side => !used.has(side) && Math.abs(side.rating - target) <= within)
      .sort((a, b) => Math.abs(a.rating - target) - Math.abs(b.rating - target) || a.name.localeCompare(b.name))
      .slice(0, choices)
    if (near.length === 0)
      return null
    const side = near[Math.floor(createRng(hashSeed(salt, 'cup-side', index)).next() * near.length)]
    used.add(side)
    return side
  })
}

export interface CupCatchUp {
  state: ClubState
  ledger: LedgerEntry[]
  /** Ties the catch-up played, for the welcome-back summary. */
  played: CupTie[]
  /** The same ties for their reports: a game played now, or a level game played earlier now decided. */
  ties: TieNews[]
}

/**
 * Brings a club's cups up to `now`: every tie whose day has gone is played (on today's line-up), a shoot-out left is
 * settled on ratings, and a new run is entered when one is due. Part of `syncClub`, so the server and the offline
 * game agree. Today's tie is left for the player.
 */
export function advanceCups(input: { state: ClubState, lineup: LineupSnapshot, clubId: string | number, config: GameConfig, now: number, secret?: string, sides?: CupSides }): CupCatchUp {
  const { lineup, clubId, config, now, secret, sides } = input
  const today = cupDay(now, config)
  let state = input.state
  // The sync that first sees the club enters no cup: the api looks for real sides only once it has been seen.
  const firstSeen = state.cups.firstDay < 0
  const ledger: LedgerEntry[] = []
  const played: CupTie[] = []
  const ties: TieNews[] = []

  const catchUp = () => {
    for (let guard = 0; guard < 8; guard++) {
      const run = state.cups.run
      if (!run || run.status !== 'playing')
        return
      const round = nextRound(run)
      const day = tieDay(run, round)
      if (day >= today)
        return
      const opponent = cupOpponent(run, round, config)
      const seed = tieSeed(clubId, run, round, secret)
      const outcome = run.shootout ? null : playTie(lineup, opponent, seed, config)
      const game = run.shootout ?? outcome!
      const level = game.goalsFor === game.goalsAgainst
      const won = level ? winsOnRatings(lineup, opponent.rating, seed, config) : game.goalsFor > game.goalsAgainst
      const tie: CupTie = { round, day, opponent: opponent.name, rating: opponent.rating, goalsFor: game.goalsFor, goalsAgainst: game.goalsAgainst, result: won ? 'win' : 'loss', auto: true, ...(level ? { shootout: 'ratings' as const } : {}) }
      // A tie played here is reported as played that evening; one played earlier (level, waiting for its shoot-out)
      // was reported then, and is now decided.
      ties.push(outcome
        ? cupTieGame({ run, round, state, snapshot: lineup, opponent, outcome, at: Math.min(now, localInstant(day, 20, 0, config.crews.clock)), tie })
        : { kind: 'settled', id: cupTieKey(run, round), settled: cupTieSettlement(tie) })
      const paid = settleTie(state, tie, now, config)
      state = paid.state
      ledger.push(...paid.ledger)
      played.push(tie)
    }
  }

  catchUp()
  const entered = firstSeen ? null : cupToEnter(state, now, config)
  if (entered) {
    const cup = cupById(entered.cup, config)!
    // Real clubs the api found for this cup's level, if they were found for the tier it is entered at.
    const strength = Math.round(snapshotScore(lineup, config) * 10) / 10
    const run = { ...entered, strength, ...(sides && sides.tier === entered.tier && sides.cup === entered.cup ? { sides: sides.sides } : {}) }
    state = { ...state, cups: { ...state.cups, run, once: cup.weekly ? state.cups.once : [...state.cups.once, cup.id] } }
    catchUp()
  }
  if (firstSeen)
    state = { ...state, cups: { ...state.cups, firstDay: today } }
  // A shoot-out settled while away cannot be finished: its play goes.
  if (state.ticket?.kind === 'shootout' && !state.cups.run?.shootout)
    state = { ...state, ticket: null }
  return { state, ledger, played, ties }
}
