import { z } from 'zod'
import { adsSchema } from './config-ads'
import { crewsSchema, DEFAULT_CREWS } from './config-crews'
import { cupsSchema, DEFAULT_CUPS } from './config-cups'
import { challengeSchema, chemistrySchema, comebackSchema, DEFAULT_CHALLENGE, DEFAULT_MASTERY, masterySchema, momentsSchema, prestigeSchema } from './config-features'
import { DEFAULT_GAUNTLET, gauntletSchema } from './config-gauntlet'
import { GOAL_KINDS } from './config-goals'
import { DEFAULT_GROUNDS, groundsSchema } from './config-grounds'
import { leagueLevelsSchema } from './config-league'
import { DEFAULT_MARKET, marketSchema } from './config-market'
import { DEFAULT_MATCHDAY, matchdaySchema } from './config-matchday'
import { DEFAULT_MINIGAMES, minigamesSchema } from './config-minigames'
import { DEFAULT_QUESTS, questsSchema } from './config-quests'
import { rewardSchema } from './config-rewards'
import { cosmeticsSchema, DEFAULT_COSMETICS, DEFAULT_SHOP, shopSchema } from './config-shop'
import { DEFAULT_SKILLS, skillsSchema } from './config-skills'

import { cardsSchema, DEFAULT_CARDS, DEFAULT_PACKS, packsSchema } from './config-squad'
import { DEFAULT_STADIUM, stadiumSchema } from './config-stadium'

/**
 * Every number the game runs on. The api serves the live copy from an admin-editable global, validated by this schema,
 * so pacing can be tuned without an app release. Defaults below are the MVP spec's numbers; the ones marked
 * PLACEHOLDER are not in the spec and need tuning in the first playtest.
 */
const positive = z.number().positive()
const count = z.number().int().nonnegative()
const formationId = z.enum(['2-2', '1-2-1', '2-1-1', '3-1', '1-1-2'])

export { GOAL_KINDS, type GoalKind } from './config-goals'

export { type Reward, REWARD_KINDS, rewardSchema } from './config-rewards'

const goalSchema = z.object({
  id: z.string().min(1),
  kind: z.enum(GOAL_KINDS),
  /** How many times it has to happen in one day. */
  target: z.number().int().positive(),
  reward: rewardSchema,
  /** The text shown: {n} becomes the target. */
  label: z.string(),
})
export type GoalDef = z.infer<typeof goalSchema>

export const gameConfigSchema = z.object({
  /** Bumped on every change. Stamped on results so a result can be traced to the rules that produced it. */
  version: z.number().int().positive(),

  shelf: z.object({
    intervalMinutes: positive,
    capacity: z.number().int().positive(),
    capacityWithPass: z.number().int().positive(),
    playersPerPack: z.number().int().positive(),
    /** Packs bought with coins: price and how many a day. Packs are never sold for gems or money (see `shop`). */
    extraPackCoins: count,
    extraPacksPerDay: count,
  }),

  stadium: stadiumSchema,
  /** The club's buildings beside the stadium. Missing from an older saved config: none. */
  grounds: groundsSchema.default({ buildings: [] }),

  cabinets: z.object({
    /** Tokens per hour while idle, for the arcade's one tray. PLACEHOLDER. */
    tokensPerHour: positive,
    trayCapHours: positive,
    trayCapHoursWithPass: positive,
    /** The fewest tokens the tray's Collect is offered for: one or two tokens are not worth a tap. */
    trayPromptTokens: z.number().int().nonnegative().default(10),
    /** The arcade's stamina: one bar for every game, one point back every `regenMinutes`. PLACEHOLDERS. */
    energy: z.object({
      max: z.number().int().positive(),
      maxWithPass: z.number().int().positive(),
      regenMinutes: positive,
    }).default({ max: 5, maxWithPass: 6, regenMinutes: 90 }),
    /** Extra tokens a play pays in the cabinet of the day, as a fraction (0.5 is +50%). */
    hotBonus: z.number().min(0).max(2).default(0.5),
    arcadePackTokens: count,
    /** Position packs a day at most, or none set for no limit. A lever if they make keepers' top cards too easy. */
    positionPacksPerDay: count.optional(),
    /** Most tokens one play can pay, at a perfect score. PLACEHOLDER. */
    playMaxTokens: count,
    /** Gems for an extra play once the energy is used. It pays coins and Pass XP, never tokens (tokens buy random packs). */
    gemPlayCost: count,
    gemPlayCoins: count,
  }),

  /** Tuning of the arcade games and the warm-up. PLACEHOLDERS: balance in the first playtest. */
  minigames: minigamesSchema,

  league: z.object({
    matchIntervalHours: positive,
    teams: z.number().int().min(2),
    /**
     * Points to go up from each tier, League 5 first. Each promotion is harder than the last. Past the end of the list
     * (the Prestige tiers) each gate is `prestigeGateStep` more than the one before. Defaults keep an older config valid.
     */
    promotionPoints: z.array(z.number().int().positive()).min(1).default([50, 65, 80, 100, 125]),
    prestigeGateStep: count.default(20),
    /** Points for each result (a loss pays none), and coins for every result, so a losing club still grows. */
    winPoints: count,
    drawPoints: count,
    lossPoints: count,
    lossCoins: count,
    /** PLACEHOLDER: the spec only fixes what a loss pays. */
    winCoins: count,
    drawCoins: count,
    /** PLACEHOLDER: rival strength. League 5 rivals average this rating; each league up adds `rivalStep`. */
    rivalBaseRating: positive,
    rivalStep: positive,
    /** PLACEHOLDER: the strongest and weakest rival sit this far either side of the average. */
    rivalSpread: count,
    /** Fixtures simulated per catch-up at most. A player gone for longer misses the oldest ones. */
    maxCatchUpMatches: z.number().int().positive(),
    /**
     * A quick start: minutes before each of the first league matches (the first number is from founding the club to
     * match 1, the next from match 1 to match 2, and so on). After these, matches are `matchIntervalHours` apart.
     * PLACEHOLDER. Empty keeps every gap at the full interval. Defaults keep an older saved config valid.
     */
    openingGapsMinutes: z.array(positive).default([]),
    /**
     * Past Floodlit League 2 (tier 5) rivals grow by this much a tier instead of `rivalStep`, up to `rivalMaxRating`.
     * The cap is past what a side of five 99s plays at (chemistry, skills and album teams lift it), so in the Grand
     * League clubs settle where the rivals catch them, not all at the same pace. PLACEHOLDER: see ENDGAME-HANDOVER.md.
     */
    rivalPrestigeStep: count.default(2),
    rivalMaxRating: positive.default(125),
    /**
     * The opening run: until its first promotion a new club in Park League 3 kicks off its own matches, free, for up
     * to `maxMatches` (a player who leaves still gets them on the timer, `openingGapsMinutes`). PLACEHOLDER.
     */
    openingRun: z.object({ maxMatches: count }).default({ maxMatches: 0 }),
    /**
     * After the opening run (from the first promotion, or the end of the run), the gaps before the next few matches,
     * in minutes, easing into `matchIntervalHours`. PLACEHOLDER. Empty goes straight to the full interval.
     */
    rampGapsMinutes: z.array(positive).default([]),
    /** Matches a day that can be brought forward with gems (`shop.gems.kickoffNow`) once the opening run is over. */
    kickoffsPerDay: count.default(0),
    /** A new club's first league match kicks off this long after the debut, so it is part of the first session. */
    firstMatchMinutes: positive.default(10),
    /** Paid on every promotion. */
    promotionRewards: z.array(rewardSchema).default([{ kind: 'gems', amount: 50 }, { kind: 'starPacks', amount: 1 }]),
    /** The ladder's names: Park, Floodlit, Stadium and Grand League (see config-league.ts). */
    levels: leagueLevelsSchema,
    /** PLACEHOLDER: paid on top when the club goes up as champions, top of the table at that moment. */
    titleRewards: z.array(rewardSchema).default([{ kind: 'gems', amount: 25 }, { kind: 'packs', amount: 1 }]),
  }),

  /** Friendlies the player starts whenever they like: coins for the first few each day, no league points, no Pass XP. */
  friendly: z.object({
    winCoins: count,
    drawCoins: count,
    lossCoins: count,
    /** Friendlies a day that pay coins. */
    paidPerDay: count,
    /** Friendlies a day in all. PLACEHOLDER. */
    maxPerDay: count.default(5),
  }).default({ winCoins: 150, drawCoins: 100, lossCoins: 60, paidPerDay: 5, maxPerDay: 5 }),

  prestige: prestigeSchema,
  skills: skillsSchema,
  market: marketSchema.default(DEFAULT_MARKET),
  cups: cupsSchema.default(DEFAULT_CUPS),
  gauntlet: gauntletSchema.default(DEFAULT_GAUNTLET),
  /** Match reports, replays, history and the club legacy features (see `config-matchday.ts`). */
  matchday: matchdaySchema.default(DEFAULT_MATCHDAY),
  /** The quest chain: a long run of rewarded steps for a new club. Missing from an older saved config: none. */
  quests: questsSchema.default({ guidedSteps: 0, steps: [] }),
  chemistry: chemistrySchema,
  crews: crewsSchema,
  mastery: masterySchema,
  challenge: challengeSchema,
  moments: momentsSchema,
  comeback: comebackSchema,
  ads: adsSchema,

  match: z.object({
    /**
     * Expected goals = baseXg × 2^((ATT − their DEF) ÷ doublingGap), at most maxXg. Every `doublingGap` points of
     * attack over the other side's defence doubles the goals expected. With these defaults two Boxes of equal players
     * expect the spec's 1.35 goals each.
     */
    baseXg: positive,
    doublingGap: positive,
    maxXg: positive,
    /** Match length in minutes: two 20-minute halves, as in 5-a-side. Events and the replay clock run to this. */
    minutes: z.number().int().min(10),
    /** The written report keeps the big moments, not every event. Defaults keep an older saved config valid. */
    report: z.object({
      /** Goals, saves and misses shown (every goal always is; the rest fill what is left of this). */
      maxMoments: z.number().int().min(1).max(20),
      /** A quiet match is topped up to this many with saves and misses that change nothing on the scoreboard. */
      minChances: z.number().int().min(0).max(20),
      /** Colour moments with no effect on the score, at most this many a match. */
      incidents: z.number().int().min(0).max(5),
    }).default({ maxMoments: 6, minChances: 4, incidents: 2 }),
    /** The warm-up: how much of the team's ATT the next match gets, for a gold, a green or a missed warm-up (see `minigames.warmup`). */
    warmupGold: z.number().min(0).max(0.5),
    warmupGreen: z.number().min(0).max(0.5),
    warmupMiss: z.number().min(0).max(0.5),
  }),

  formations: z.object({
    /**
     * Tactical edges: `formation` playing against `over` adds `points` to its ATT and DEF and takes them off the other
     * side's. Counter-picks come from this table. PLACEHOLDER values, to tune in playtest.
     */
    edges: z.array(z.object({ formation: formationId, over: formationId, points: z.number().nonnegative() })),
  }),

  cards: cardsSchema,
  packs: packsSchema,

  onboarding: z.object({
    /** The starter pack: one player for each of these positions, so the first lineup can be filled. */
    starterPositions: z.array(z.enum(['GK', 'DEF', 'MID', 'FWD'])).min(1),
    /** How many of them are Pro (the spec guarantees one). The rest are Grassroots or Semi-Pro. */
    starterPros: count,
    /** Packs waiting on the shelf when the club is founded, so the first session starts with something to open. */
    starterShelfPacks: count.default(3),
    /**
     * The first match finishes level, and at this minute the player takes a penalty to win it: the game's live moment,
     * played in the first minute of the game. 0 plays the old scripted win with no moment.
     */
    debutChanceMinute: count.default(35),
    /** The welcome gift for saving the club to an account, once per club. PLACEHOLDER: untried against the economy. */
    accountBonus: z.array(rewardSchema).default([{ kind: 'gems', amount: 100 }, { kind: 'starPacks', amount: 1 }]),
  }),

  daily: z.object({
    gems: count,
    gemsWithPass: count,
    /** Minutes after UTC midnight that a new day starts. 240 is 04:00 UTC. */
    dayStartOffsetMinutes: z.number().int().min(0).max(1439),
    /** How many goals a day, drawn from `goals` (no two of one kind). */
    goalsPerDay: z.number().int().positive(),
    goals: z.array(goalSchema).min(1),
    /** Packs the Daily Free Pack puts on the shelf. */
    freePackCount: z.number().int().positive(),
  }),

  /** The 7-day login calendar. Claim a day, every day, for the next reward; missing a day starts again (see `comeback`). */
  calendar: z.object({
    rewards: z.array(rewardSchema).length(7),
  }),

  pass: z.object({
    seasonDays: z.number().int().positive(),
    /** Gems paid instead if a League Pass is bought for a season the club already has it for (the store took the money). */
    duplicateGems: count.default(500),
    xpPerTier: positive,
    /** Pass XP from each thing. A win pays `match` + `win`. */
    xp: z.object({ match: count, win: count, pack: count, cabinet: count, goal: count, challenge: count.default(10), medal: count.default(5), gauntletRung: count.default(1) }),
    /** One entry per tier: the free reward (or null) and the premium reward. 30 tiers. */
    free: z.array(rewardSchema.nullable()),
    premium: z.array(rewardSchema),
  }),

  shop: shopSchema.default(() => shopSchema.parse(DEFAULT_SHOP)),
  cosmetics: cosmeticsSchema.default(() => cosmeticsSchema.parse(DEFAULT_COSMETICS)),

  album: z.object({
    /** Players in a set. Sets are every nation and position's players, best first, in groups of this many. */
    setSize: z.number().int().min(2),
    /** Team power for each finished set, as a fraction (0.01 is +1%). */
    bonusPerSet: z.number().nonnegative(),
    reward: rewardSchema,
  }),
})

export type GameConfig = z.infer<typeof gameConfigSchema>

/**
 * 30 tiers. The free track pays every tier: coins, tokens and packs on the even ones, ending in a Star pack, and a
 * few gems on the odd ones where the premium track pays its 25 (so free players still earn some). The premium track
 * pays every tier and holds no random packs: gems and coins, the season's kits at 10 and 20, and a Star Signing
 * (choose one of three named Stars, shown before buying) at 15 and 30. PLACEHOLDER values.
 */
function passTiers() {
  const tiers = 30
  const freeGems = 5
  const free = Array.from({ length: tiers }, (_, index) => {
    const tier = index + 1
    if (tier === tiers)
      return { kind: 'starPacks', amount: 1 }
    if (tier % 2 === 1)
      return tier === 15 ? null : { kind: 'gems', amount: freeGems }
    const cycle = (tier / 2) % 3
    return cycle === 1 ? { kind: 'coins', amount: 400 + tier * 20 } : cycle === 2 ? { kind: 'tokens', amount: 60 } : { kind: 'packs', amount: 1 }
  })
  const premium = Array.from({ length: tiers }, (_, index) => {
    const tier = index + 1
    if (tier === 15 || tier === tiers)
      return { kind: 'signing', amount: 1 }
    if (tier === 10)
      return { kind: 'kit', amount: 1, id: 'season-gold' }
    if (tier === 20)
      return { kind: 'kit', amount: 1, id: 'season-night' }
    return tier % 2 === 1 ? { kind: 'gems', amount: 25 } : { kind: 'coins', amount: 1000 + tier * 40 }
  })
  return { free, premium }
}

export const DEFAULT_CONFIG: GameConfig = gameConfigSchema.parse({
  version: 13,
  shelf: {
    intervalMinutes: 240,
    capacity: 3,
    capacityWithPass: 5,
    playersPerPack: 3,
    extraPackCoins: 2000,
    extraPacksPerDay: 1,
  },
  stadium: DEFAULT_STADIUM,
  grounds: DEFAULT_GROUNDS,
  gauntlet: DEFAULT_GAUNTLET,
  matchday: DEFAULT_MATCHDAY,
  cabinets: {
    tokensPerHour: 24,
    trayCapHours: 8,
    trayCapHoursWithPass: 12,
    // PLACEHOLDER: one more than before, so the first session has more plays.
    energy: { max: 6, maxWithPass: 7, regenMinutes: 90 },
    hotBonus: 0.5,
    arcadePackTokens: 450,
    playMaxTokens: 60,
    gemPlayCost: 20,
    gemPlayCoins: 300,
  },
  league: {
    matchIntervalHours: 3,
    teams: 6,
    // From the pacing simulation (`pnpm pacing`): an idle-only player reaches League 1 in about 16 days, a casual one
    // in about 14.5 and an engaged and skilled one in about 13.5. Everyone is close to the match clock's own limit.
    // PLACEHOLDER: the first gate is low enough to reach inside the opening run (`pnpm pacing`, the opening report).
    promotionPoints: [30, 65, 80, 100, 125],
    prestigeGateStep: 20,
    winPoints: 3,
    drawPoints: 1,
    lossPoints: 0,
    lossCoins: 250,
    winCoins: 600,
    drawCoins: 400,
    rivalBaseRating: 52,
    rivalStep: 9,
    rivalSpread: 4,
    maxCatchUpMatches: 56,
    // The first match comes 5 minutes after founding, then the quick opening's gaps.
    firstMatchMinutes: 5,
    openingGapsMinutes: [5, 8, 10, 12, 15],
    openingRun: { maxMatches: 20 },
    rampGapsMinutes: [15, 30, 60, 120],
    kickoffsPerDay: 2,
  },
  friendly: { winCoins: 150, drawCoins: 100, lossCoins: 60, paidPerDay: 5, maxPerDay: 5 },
  moments: { bank: 5, liveWindowMinutes: 5, decideSeconds: 10, freeKickPoints: 2, dribbleDefenders: 4, liveOpenMinutes: 30 },
  prestige: { coinBonusPerTier: 0.02 },
  skills: DEFAULT_SKILLS,
  market: DEFAULT_MARKET,
  chemistry: { nationPips: [0, 1, 2], teamPips: 1, maxPips: 3, bonusPerPip: 0.006 },
  crews: DEFAULT_CREWS,
  quests: DEFAULT_QUESTS,
  mastery: DEFAULT_MASTERY,
  challenge: DEFAULT_CHALLENGE,
  match: { baseXg: 2.4, doublingGap: 20, maxXg: 8, minutes: 40, report: { maxMoments: 6, minChances: 4, incidents: 2 }, warmupGold: 0.1, warmupGreen: 0.05, warmupMiss: 0.02 },
  formations: {
    // A three-way cycle with the big edges, a second cycle with small ones, and the smallest to settle the rest.
    edges: [
      { formation: '3-1', over: '1-1-2', points: 5 },
      { formation: '1-2-1', over: '3-1', points: 5 },
      { formation: '1-1-2', over: '1-2-1', points: 5 },
      { formation: '1-2-1', over: '2-2', points: 2 },
      { formation: '2-1-1', over: '1-1-2', points: 2 },
      { formation: '2-2', over: '2-1-1', points: 2 },
      { formation: '2-2', over: '3-1', points: 1 },
      { formation: '2-1-1', over: '1-2-1', points: 1 },
      { formation: '1-1-2', over: '2-2', points: 1 },
      { formation: '3-1', over: '2-1-1', points: 1 },
    ],
  },
  cards: DEFAULT_CARDS,
  packs: DEFAULT_PACKS,
  onboarding: { starterPositions: ['FWD', 'FWD', 'DEF', 'DEF', 'GK'], starterPros: 1, starterShelfPacks: 3, debutChanceMinute: 35, accountBonus: [{ kind: 'gems', amount: 100 }, { kind: 'starPacks', amount: 1 }] },
  minigames: DEFAULT_MINIGAMES,
  daily: {
    gems: 15,
    gemsWithPass: 35,
    dayStartOffsetMinutes: 0,
    goalsPerDay: 3,
    freePackCount: 1,
    goals: [
      { id: 'rip', kind: 'openPacks', target: 3, reward: { kind: 'coins', amount: 600 }, label: 'Open {n} packs' },
      { id: 'win', kind: 'winMatches', target: 1, reward: { kind: 'gems', amount: 10 }, label: 'Win {n} match' },
      { id: 'arcade', kind: 'playCabinets', target: 2, reward: { kind: 'tokens', amount: 60 }, label: 'Play {n} arcade games' },
      { id: 'train', kind: 'trainPlayers', target: 1, reward: { kind: 'coins', amount: 400 }, label: 'Train {n} player' },
      { id: 'sign', kind: 'signPlayers', target: 3, reward: { kind: 'coins', amount: 500 }, label: 'Sign {n} players' },
      { id: 'stadium', kind: 'collectStadium', target: 1, reward: { kind: 'coins', amount: 300 }, label: 'Collect the stadium coins' },
      { id: 'chance', kind: 'playChances', target: 1, reward: { kind: 'coins', amount: 400 }, label: 'Take {n} Big Chance or live moment' },
      { id: 'challenge', kind: 'playChallenge', target: 1, reward: { kind: 'tokens', amount: 60 }, label: 'Play the daily challenge' },
      { id: 'medal', kind: 'earnMedals', target: 1, reward: { kind: 'gems', amount: 10 }, label: 'Earn {n} arcade medal' },
      // Not drawn: added on the day's first Gauntlet kick-off (`addBonusGoal`).
      { id: 'gauntlet', kind: 'gauntletRungs', target: 3, reward: { kind: 'coins', amount: 500 }, label: 'Clear {n} Gauntlet rungs' },
    ],
  },
  calendar: {
    rewards: [
      { kind: 'coins', amount: 500 },
      { kind: 'gems', amount: 10 },
      { kind: 'packs', amount: 1 },
      { kind: 'coins', amount: 1500 },
      { kind: 'tokens', amount: 100 },
      { kind: 'gems', amount: 25 },
      // Day 7 is worth more than a normal day's packs.
      { kind: 'starPacks', amount: 3 },
    ],
  },
  pass: {
    seasonDays: 28,
    xpPerTier: 100,
    xp: { match: 2, win: 1, pack: 2, cabinet: 3, goal: 20, challenge: 10, medal: 5, gauntletRung: 1 },
    ...passTiers(),
  },
  album: { setSize: 6, bonusPerSet: 0.01, reward: { kind: 'packs', amount: 1 } },
})
