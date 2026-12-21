import type { Career } from './careers'
import type { GameConfig, GoalKind } from './config'
import type { CountKind } from './config-quests'
import type { GroundsState } from './grounds'
import type { LeagueState } from './league'
import type { ClubNews } from './news'
import type { FormationId } from './positions'
import type { ProjectsState } from './projects'
import type { FieldedSkill } from './skills'
import type { LineupSnapshot } from './snapshot'
import type { IdleState } from './state'
import { standsFromLevel } from './advance'
import { newGroundsState } from './grounds'
import { newLeagueState } from './league'
import { SLOT_COUNT } from './lineup'
import { newProjectsState } from './projects'
import { newIdleState } from './state'

/** Where an opened pack came from. */
export type PackSource = 'shelf' | 'star' | 'buy' | 'arcade' | 'pro'

/** A pack that has been opened but not yet decided on: the three players wait to be signed or sold. */
export interface PendingPack {
  /** Which pack this was (1 for the first the club opened). Seeds the roll. */
  no: number
  source: PackSource
  playerIds: string[]
  /** Whether the Star guarantee, not luck, produced each player. */
  guaranteed: boolean[]
}

/** A count that belongs to one day and starts again at 0 on the next. */
export interface DayCounter {
  day: number
  count: number
}

/** Every arcade game. The hot cabinet of the day follows this order. */
export const CABINETS = ['kick', 'keepy', 'pens', 'keeper', 'dribble'] as const
export type Cabinet = typeof CABINETS[number]

export const isCabinet = (value: unknown): value is Cabinet => CABINETS.includes(value as Cabinet)

/** The first match's number: below every league match and every friendly. */
export const DEBUT_NO = -1

/** A match moment: a penalty (Penalty Shootout), a free kick (Free Kick) or a save (Keeper Reflex), one try. */
export type ChanceKind = 'penalty' | 'freekick' | 'dribble' | 'save'

/**
 * A match the player can still change with one moment. A Big Chance is banked from a league match they missed (a
 * draw or a one-goal loss); a live moment comes from one they watched. It holds the result as it stands, so scoring
 * can move it up without the match being played again.
 */
export interface Chance {
  fixtureNo: number
  kind: ChanceKind
  /** When in the match it comes: the commentary stops here for a live moment. */
  minute: number
  /** The league the match was played in. */
  tier: number
  live: boolean
  /** A live moment is offered until this server time; a Big Chance waits in the bank. */
  expiresAt: number | null
  goalsFor: number
  goalsAgainst: number
  result: 'win' | 'draw' | 'loss'
  /** The rival it was against, in the order of `generateRivals` (older chances have none: see `chanceRival`). */
  rival?: number
  /** Put back by a rewarded ad after a miss: it cannot be put back again. */
  retried?: boolean
}

/** The rewards a player can choose to watch an ad for (or take free with the League Pass). */
export const AD_REWARDS = ['stadium', 'arcade', 'chance', 'pack', 'streak'] as const
export type AdReward = (typeof AD_REWARDS)[number]

export interface AdState {
  /** How many of each reward were taken today. */
  used: Record<AdReward, DayCounter>
  /** The last stadium collection, which "double it" pays again for a few minutes. */
  lastStadium: { at: number, coins: number } | null
  /** The last Big Chance missed, which "take it again" puts back for a while. */
  missedChance: { chance: Chance, at: number } | null
}

/** One play of an arcade game, the warm-up or a match moment. The server hands it out and checks the result against it. */
export interface Ticket {
  id: string
  kind: Cabinet | 'warmup' | 'chance' | 'challenge' | 'super' | 'clash' | 'shootout'
  /** For the warm-up and a match moment: the arcade game it is a play of. */
  cabinet?: Cabinet
  /** The league the club was in when the play started: the games get harder each league. Older tickets have none (League 5). */
  tier?: number
  /** For a match moment: the match it can change. */
  chance?: Chance
  /** A Big Chance or live moment made easier by the Clinical skill: its size (0.2 is 20% easier). */
  boost?: number
  /** A Gauntlet moment: its difficulty in place of the league's (see `minigamesWithDifficulty`). */
  difficulty?: number
  /** Fixes the game's layout (target positions, ball kicks), so the server can replay the player's taps. */
  seed: string
  issuedAt: number
  /** A play bought with gems pays coins and Pass XP, never tokens. */
  paid: boolean
}

export interface DailyGoal {
  id: string
  kind: GoalKind
  target: number
  progress: number
  claimed: boolean
}

/** A level-cup tie, once settled. */
export interface CupTie {
  round: number
  /** The local day it was played on (see `localDay`). */
  day: number
  opponent: string
  rating: number
  goalsFor: number
  goalsAgainst: number
  /** After a level game: the shoot-out's score, or `ratings` when it was left and settled on the two sides' ratings. */
  shootout?: { for: number, against: number } | 'ratings'
  result: 'win' | 'loss'
  /** Played by the catch-up, not the player. */
  auto?: boolean
}

/**
 * Another player's club met in a level cup: its name, crest and kit, and the line-up it had when the cup began (its
 * newest snapshot). Never who owns it.
 */
export interface CupSide {
  name: string
  crest: number
  kitPrimary: string
  kitSecondary: string
  /** Its line-up score, rounded. */
  rating: number
  lineup: LineupSnapshot
}

/** A club's run in a level cup: one tie a day from `startDay`, until it is out or has won the final. */
export interface CupRun {
  /** The cup's id in `cups.levels`. */
  cup: string
  /** The crew week of a weekly cup; −1 for a cup played once. */
  week: number
  startDay: number
  /** The tier the club entered at: the sides it meets are set by it, even if it goes up mid-cup. */
  tier: number
  /**
   * The club's line-up score when it entered: each round's side is rated from it (or from the tier's rivals, if they
   * are stronger). Absent on a run from before it was kept, which goes by the tier.
   */
  strength?: number
  status: 'playing' | 'out' | 'won'
  ties: CupTie[]
  /** Real clubs met, by round (index 0 is round 1); null, or none at all, for a computer side. */
  sides?: Array<CupSide | null>
  /** Today's tie ended level: its score, waiting for the shoot-out, and whether the shoot-out has begun. */
  shootout: { goalsFor: number, goalsAgainst: number, started: boolean } | null
}

/** Everything about a club that changes with time or with the player's choices, apart from the cards themselves. */
export interface ClubState {
  idle: IdleState
  league: LeagueState
  formation: FormationId
  /** Card id in each of the five slots, `null` for an empty slot. */
  lineup: Array<string | null>
  highlights?: import('./club-highlights').ClubHighlights
  savedSides?: Partial<Record<string, { formation: FormationId, players: string[] }>>
  /** Players opened since the last Star or better, for the pack guarantee. */
  pity: number
  coins: number
  tokens: number

  /** Packs opened so far. Seeds each roll, so a pack is never rolled twice. */
  packsOpened: number
  pendingPack: PendingPack | null
  /** Packs guaranteed a Star or better (from the calendar and the pass), waiting to be opened. */
  starPacks: number
  /** Packs bought with coins today. */
  extraPacks: DayCounter

  /** The arcade's stamina: the time at which it is full again (see `energyAt`). */
  energy: { fullAt: number, extra?: number }
  /**
   * Arcade records: `best` is the best ever in each game; `bests` and `medals` are per game and league (keyed
   * `cabinet:tier`, see `masteryKey`): the personal best there, and the medal held (1 bronze, 2 silver, 3 gold).
   */
  arcade: { best: Record<Cabinet, number>, bests: Record<string, number>, medals: Record<string, number> }
  /** Tickets handed out so far. Seeds each play. */
  ticketsIssued: number
  ticket: Ticket | null
  /** The league match the warm-up was last tried for: one try a match. */
  warmupTriedFor: number

  daily: { day: number, goals: DailyGoal[], freePackClaimed: boolean }
  /**
   * The login calendar: `streak` days claimed in a row, the last on day `lastClaimDay`. A missed day breaks the
   * streak, counting only from day `strictFrom` (the first sync since the rule began), so no streak was lost to it.
   */
  calendar: { streak: number, lastClaimDay: number, strictFrom?: number }
  /** When the club last synced, on the server's clock: how long the player was away. Unset on a club from before. */
  lastSyncAt?: number
  /** Rewarded ads: what was taken today and what can still be made better. */
  ads: AdState
  pass: { season: number, xp: number, claimedFree: number[], claimedPremium: number[] }
  /** The album: every player ever pulled, how many sets are finished, which finished sets paid out. */
  album: { collected: string[], completed: number, claimed: string[] }
  /** Friendlies played: `played` in all (seeds each one), and how many paid coins today. */
  friendlies: { played: number, paid: DayCounter }
  /** Big Chances waiting to be played, oldest first. */
  /** Original reports only for outstanding live and banked chances, outside visible history. */
  pendingReports?: Record<string, import('./match-report').MatchReport>
  chances: Chance[]
  /** The live moment of the match the player is watching, if there is one. */
  live: Chance | null
  /**
   * The daily challenge: the last day played and its score, the last week whose reward was taken, and the recent
   * weeks played in (the last few), so the app knows when there is a week's reward to look at.
   */
  challenge: { day: number, score: number, claimedWeek: number, weeks: number[] }
  /** Cosmetic badges the club has won, kept for good. */
  badges: string[]
  /**
   * The trophy cabinet: each league the club went up into, and when (0 for one won before the cabinet existed).
   * `champion` when it went up top of the table.
   */
  trophies: Array<{ tier: number, at: number, champion?: boolean, cup?: string }>

  /** What has been bought: the Chairman's Licence and extra bench room (bought with gems). */
  perks: { licence: boolean, benchBuys: number }
  /** Star Signings waiting to be chosen (`pending`), and how many have been chosen so far (seeds the next offer). */
  signings: { pending: number, taken: number }
  /** Premium kits the club owns (ids in `config.cosmetics.kits`). */
  kits: string[]
  /** The one-off starter offer: on sale until `until`, once. */
  starterOffer: { until: number, bought: boolean }
  /** Whether the welcome gift for saving the club to an account (`onboarding.accountBonus`) has been taken. */
  accountBonusClaimed: boolean
  /** Cards the player has locked: never sold, alone or in bulk, until unlocked. */
  locked: string[]
  /** The skills of the line-up that played the last league match: Arcade ace, Crowd favourite and Clinical read them. */
  played: { fixtureNo: number, skills: FieldedSkill[] } | null
  /** Position packs bought today, for `cabinets.positionPacksPerDay`. */
  positionPacks: DayCounter
  /** The transfer list: players bought from it today, and Stars and Legends bought this week. */
  transfers: { day: number, bought: string[], week: number, topBuys: number, requests?: number }
  /** Pro packs bought today. */
  proPacks: DayCounter
  /** Coin looks owned (`cosmetics.coinLooks` ids), and the one worn of each kind (null for none). */
  look: { owned: string[], pitch: string | null, banner: string | null, frame: string | null }
  /**
   * The All-Comers Cup this week: the week entered and the cup's own line-up (card ids), which must meet the week's
   * rule. Its results are the api's (`cup-entries`). Null when not entered this week; cleared when the week ends.
   */
  allComers: { week: number, formation: FormationId, lineup: Array<string | null> } | null
  /** Level cups: the current or last run, the once-only cups entered, and the day the club was first seen (−1 before). */
  cups: { run: CupRun | null, once: string[], firstDay: number }
  /** League matches brought forward with gems today (`kickOffNow`), for `league.kickoffsPerDay`. */
  kickoffs: DayCounter
  /** What happened while the player was away, kept until they have seen it (`addNews`, `markNewsSeen`). */
  news: ClubNews | null
  /** What the club has done over its life, for the quest chain (`bumpCount`). Never reset. */
  counts: Partial<Record<CountKind, number>>
  /** The quest chain: the steps claimed, in order, and whether this club skipped it (an older club, well past it). */
  quests: { claimed: string[], skipped: boolean }
  /** The buildings beside the stadium, and the one build slot they share with the stands. */
  grounds: GroundsState
  /** Each footballer's record for this club, by catalogue player, from the matches it saved (`creditCareers`). */
  careers: Record<string, Career>
  /** Club projects: the one under way, those built, and which of each is on show (`startProject`). */
  projects: ProjectsState
}

export function newClubState(now: number, config: GameConfig): ClubState {
  return {
    idle: newIdleState(now),
    league: newLeagueState(now, config),
    formation: '2-2',
    lineup: Array.from({ length: SLOT_COUNT }, () => null),
    pity: 0,
    coins: 0,
    tokens: 0,
    packsOpened: 0,
    pendingPack: null,
    starPacks: 0,
    extraPacks: { day: -1, count: 0 },
    energy: { fullAt: 0, extra: 0 },
    arcade: { best: Object.fromEntries(CABINETS.map(cabinet => [cabinet, 0])) as Record<Cabinet, number>, bests: {}, medals: {} },
    ticketsIssued: 0,
    ticket: null,
    warmupTriedFor: -1,
    daily: { day: -1, goals: [], freePackClaimed: false },
    calendar: { streak: 0, lastClaimDay: -1 },
    pass: { season: -1, xp: 0, claimedFree: [], claimedPremium: [] },
    album: { collected: [], completed: 0, claimed: [] },
    friendlies: { played: 0, paid: { day: -1, count: 0 } },
    chances: [],
    live: null,
    ads: { used: Object.fromEntries(AD_REWARDS.map(reward => [reward, { day: -1, count: 0 }])) as Record<AdReward, DayCounter>, lastStadium: null, missedChance: null },
    challenge: { day: -1, score: 0, claimedWeek: -1, weeks: [] },
    badges: [],
    trophies: [],
    careers: {},
    perks: { licence: false, benchBuys: 0 },
    signings: { pending: 0, taken: 0 },
    kits: [],
    starterOffer: { until: 0, bought: false },
    accountBonusClaimed: false,
    locked: [],
    played: null,
    positionPacks: { day: -1, count: 0 },
    transfers: { day: -1, bought: [], week: -1, topBuys: 0 },
    proPacks: { day: -1, count: 0 },
    look: { owned: [], pitch: null, banner: null, frame: null },
    cups: { run: null, once: [], firstDay: -1 },
    allComers: null,
    news: null,
    kickoffs: { day: -1, count: 0 },
    counts: {},
    quests: { claimed: [], skipped: false },
    grounds: newGroundsState(),
    projects: newProjectsState(),
  }
}

/**
 * A saved club from an older version of the game gets every field added since filled with its starting value, so
 * adding to `ClubState` never breaks a club already in the database. Fields it already has are kept as they are.
 */
export function upgradeState(saved: Partial<ClubState> & Pick<ClubState, 'idle' | 'league'>, config: GameConfig): ClubState {
  const fresh = newClubState(saved.idle.shelfClockAt, config)
  // Older clubs had a token tray for each game and a count of free plays a day. The trays become one, emptied at the
  // earlier of the two times (nothing already earned is lost), and the plays become energy, starting full.
  const { cabinetPlays: _old, ...rest } = saved as typeof saved & { cabinetPlays?: unknown }
  const tray = saved.idle.trayCollectedAt as number | { kick: number, keepy: number }
  // A play of a game since taken out of the arcade, or a warm-up from when it was a timing bar, cannot be finished: it
  // goes. An unfinished warm-up gives its try back, since it never paid anything.
  const ticket = saved.ticket ?? null
  const stale = ticket !== null && ticket.kind !== 'shootout' && (ticket.kind === 'warmup' ? !isCabinet(ticket.cabinet) : ticket.kind === 'chance' ? !isCabinet(ticket.cabinet) || !ticket.chance : ticket.kind === 'challenge' || ticket.kind === 'super' || ticket.kind === 'clash' ? !isCabinet(ticket.cabinet) : !isCabinet(ticket.kind))
  const warmupBack = stale && ticket.kind === 'warmup' && saved.warmupTriedFor === saved.league.fixtureNo
  return {
    ...fresh,
    ...rest,
    idle: {
      ...fresh.idle,
      ...saved.idle,
      trayCollectedAt: typeof tray === 'number' ? tray : Math.min(tray.kick, tray.keepy),
      // A Pass from before it was tied to a season stays active for the season the club was in.
      passSeason: saved.idle.passSeason ?? (saved.idle.hasPass ? saved.pass?.season ?? -1 : -1),
      // A stadium from before stands: its level as stands, for the same income.
      stands: saved.idle.stands ?? standsFromLevel(saved.idle.stadiumLevel ?? 1, config),
    },
    energy: { ...fresh.energy, ...saved.energy },
    // Only the games there are now: the best of one taken out is dropped.
    arcade: {
      best: Object.fromEntries(CABINETS.map(cabinet => [cabinet, saved.arcade?.best?.[cabinet] ?? 0])) as Record<Cabinet, number>,
      bests: saved.arcade?.bests ?? {},
      medals: saved.arcade?.medals ?? {},
    },
    ticket: stale ? null : ticket,
    warmupTriedFor: warmupBack ? fresh.warmupTriedFor : (saved.warmupTriedFor ?? fresh.warmupTriedFor),
    daily: { ...fresh.daily, ...saved.daily },
    calendar: { ...fresh.calendar, ...saved.calendar },
    pass: { ...fresh.pass, ...saved.pass },
    album: { ...fresh.album, ...saved.album },
    extraPacks: { ...fresh.extraPacks, ...saved.extraPacks },
    friendlies: { ...fresh.friendlies, ...saved.friendlies },
    challenge: { ...fresh.challenge, ...saved.challenge },
    // A club from before the cabinet gets its promotions so far, undated.
    trophies: saved.trophies ?? Array.from({ length: Math.max(0, saved.league.tier - 1) }, (_, index) => ({ tier: index + 2, at: 0 })),
    perks: { ...fresh.perks, ...saved.perks },
    signings: { ...fresh.signings, ...saved.signings },
    starterOffer: { ...fresh.starterOffer, ...saved.starterOffer },
    ads: { ...fresh.ads, ...saved.ads, used: { ...fresh.ads.used, ...saved.ads?.used } },
    counts: { ...fresh.counts, ...saved.counts },
    // A club from before the quest chain that is already past the first league skips it: it is a new player's path.
    quests: saved.quests ? { ...fresh.quests, ...saved.quests } : { ...fresh.quests, skipped: saved.league.tier > 1 },
    grounds: { ...fresh.grounds, ...saved.grounds, levels: { ...fresh.grounds.levels, ...saved.grounds?.levels }, training: saved.grounds?.training ?? [], academy: saved.grounds?.academy ?? fresh.grounds.academy },
    projects: saved.projects ?? fresh.projects,
  }
}
