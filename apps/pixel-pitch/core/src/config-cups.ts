import { z } from 'zod'
import { rewardSchema } from './config-rewards'

const count = z.number().int().nonnegative()

/**
 * A level cup: a knockout of `rounds` ties, one a day, against sides that get stronger each round. `level` is the
 * league level it belongs to (`league.levels` ids). A `weekly` cup starts again every Monday; the others are played
 * once, `startAfterDays` after the day the club was first seen (the Park Shield, a first taste of cups, from day one).
 */
export const levelCupSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  level: z.string().min(1),
  rounds: z.number().int().min(1).max(7),
  weekly: z.boolean(),
  /** For a once-only cup: days after the club's first day that it can be entered. 0 is the first day. */
  startAfterDays: count.default(1),
  /** Coins for winning a tie, times the round: round 3 pays three times this. */
  roundCoins: count,
  /** What winning the final pays, on top of the last round's coins. */
  winner: z.array(rewardSchema),
})
export type LevelCup = z.infer<typeof levelCupSchema>

const RARITY_IDS = ['grassroots', 'semipro', 'pro', 'star', 'legend'] as const

/**
 * An All-Comers Cup rule: what every one of the five in the cup line-up must meet. `maxRating`: each rated that or
 * less. `maxRarity`: nobody rarer. `oneNation` / `oneTeam`: all five from one nation, or one album team.
 */
export const cupRuleSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  text: z.string().min(1),
  maxRating: z.number().positive().optional(),
  maxRarity: z.enum(RARITY_IDS).optional(),
  oneNation: z.boolean().optional(),
  oneTeam: z.boolean().optional(),
})
export type CupRule = z.infer<typeof cupRuleSchema>

/**
 * The All-Comers Cup: one a week for everyone from `openTier`, against other players' cup line-ups, with the week's
 * rule (the rules take turns). A coin fee to enter; play until `losses` defeats or `wins` wins, at most `tiesPerDay`
 * ties a day; `rewards[n]` is what `n` wins pay. A thin week fills with made-up sides near the club's strength,
 * `fieldSpread` either side.
 */
export const allComersSchema = z.object({
  openTier: z.number().int().positive(),
  fee: z.number().int().nonnegative(),
  wins: z.number().int().positive(),
  losses: z.number().int().positive(),
  tiesPerDay: z.number().int().positive(),
  fieldSpread: z.number().nonnegative(),
  rewards: z.array(z.array(rewardSchema)),
  rules: z.array(cupRuleSchema).min(1),
})
export type AllComersConfig = z.infer<typeof allComersSchema>

/** PLACEHOLDER numbers, for the simulation to settle. */
export const DEFAULT_ALL_COMERS: AllComersConfig = {
  openTier: 3,
  fee: 5000,
  wins: 7,
  losses: 3,
  tiesPerDay: 2,
  fieldSpread: 6,
  rewards: [
    [],
    [{ kind: 'coins', amount: 1500 }],
    [{ kind: 'coins', amount: 3500 }],
    [{ kind: 'coins', amount: 6000 }],
    [{ kind: 'coins', amount: 9000 }, { kind: 'packs', amount: 1 }],
    [{ kind: 'coins', amount: 13_000 }, { kind: 'packs', amount: 1 }],
    [{ kind: 'coins', amount: 18_000 }, { kind: 'packs', amount: 2 }],
    [{ kind: 'coins', amount: 25_000 }, { kind: 'starPacks', amount: 1 }],
  ],
  rules: [
    { id: 'under-85', name: 'Under 85', text: 'Every player rated 85 or less.', maxRating: 85 },
    { id: 'one-nation', name: 'One nation', text: 'All five from the same nation.', oneNation: true },
    { id: 'no-legends', name: 'No Legends', text: 'Anyone but a Legend.', maxRarity: 'star' },
    { id: 'under-70', name: 'Under 70', text: 'Every player rated 70 or less.', maxRating: 70 },
    { id: 'album-team', name: 'Album team', text: 'All five from one album team.', oneTeam: true },
    { id: 'semipro', name: 'Semi-Pro and below', text: 'Grassroots and Semi-Pro players only.', maxRarity: 'semipro' },
  ],
}

export const cupsSchema = z.object({
  allComers: allComersSchema.default(DEFAULT_ALL_COMERS),
  levels: z.array(levelCupSchema),
  /** The rating the first round's side has, against the entry league's rival rating. */
  firstOffset: z.number(),
  /** How much stronger each round's side is than the round before. */
  roundStep: z.number().nonnegative(),
  /** Pass XP for each tie played, and on top for each won. */
  xp: z.object({ tie: count, win: count }),
  /**
   * Real clubs in level cups: each round's side is one of the `choices` clubs whose line-up score is nearest that
   * round's rating, if it is within `within` points of it; otherwise the computer side.
   */
  real: z.object({ within: z.number().nonnegative(), choices: z.number().int().min(1) }).default({ within: 5, choices: 3 }),
  shootout: z.object({
    /** Penalties the player takes, then shots they face in goal. */
    penalties: z.number().int().min(1).max(10),
    saves: z.number().int().min(1).max(10),
    /**
     * A shoot-out left (or skipped) is settled on ratings: the stronger side's chance of winning it is 0.5 plus this
     * for every point of rating between them, between `minChance` and 1 − `minChance`.
     */
    perPoint: z.number().nonnegative(),
    minChance: z.number().min(0).max(0.5),
  }),
})
export type CupsConfig = z.infer<typeof cupsSchema>

/** PLACEHOLDER numbers, for the simulation to settle. */
export const DEFAULT_CUPS: CupsConfig = cupsSchema.parse({
  levels: [
    { id: 'park-shield', name: 'Park Shield', level: 'park', rounds: 3, weekly: false, startAfterDays: 0, roundCoins: 300, winner: [{ kind: 'starPacks', amount: 1 }, { kind: 'coins', amount: 1500 }] },
    { id: 'floodlit-trophy', name: 'Floodlit Trophy', level: 'floodlit', rounds: 4, weekly: true, roundCoins: 800, winner: [{ kind: 'starPacks', amount: 1 }, { kind: 'coins', amount: 5000 }] },
    { id: 'stadium-cup', name: 'Stadium Cup', level: 'stadium', rounds: 5, weekly: true, roundCoins: 1500, winner: [{ kind: 'starPacks', amount: 1 }, { kind: 'coins', amount: 12_000 }] },
    { id: 'grand-cup', name: 'Grand Cup', level: 'grand', rounds: 6, weekly: true, roundCoins: 2500, winner: [{ kind: 'starPacks', amount: 2 }, { kind: 'coins', amount: 25_000 }] },
  ],
  allComers: DEFAULT_ALL_COMERS,
  firstOffset: -12,
  roundStep: 1.5,
  xp: { tie: 10, win: 10 },
  real: { within: 5, choices: 3 },
  shootout: { penalties: 5, saves: 5, perPoint: 0.03, minChance: 0.2 },
})
