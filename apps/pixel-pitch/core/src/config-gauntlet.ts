import { z } from 'zod'
import { NATIONS } from './catalogue'
import { rewardSchema } from './config-rewards'

const count = z.number().int().nonnegative()
const positive = z.number().positive()

/** The three ladders. Mixed takes any line-up; Nations all five from one nation; Clubs all five from one album team. */
export const GAUNTLET_LADDERS = ['mixed', 'nations', 'clubs'] as const
export type GauntletLadderId = (typeof GAUNTLET_LADDERS)[number]

const ladderSchema = z.object({
  /** The first rung's opponent. */
  startStrength: positive,
  /** How much stronger each rung's opponent is than the one before. There is no top rung. */
  stepPerRung: positive,
})

/** A week's theme: a name, and the nation and album team whose line-ups get `themeBoost` on their ladder. */
const themeSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  nation: z.enum(NATIONS),
  /** An album team id, as `albumSets` makes them ("northvale-1"). */
  team: z.string().min(1),
})

/**
 * The Gauntlet: three weekly ladders of matches against opponents a little stronger every rung, played one after
 * another while the screen is open. A defeat ends nothing; the club stays on the rung until it wins it. What stops a
 * club is its squad, not a timer. Every ladder goes back to rung 1 on Monday (the cups' week), with a new theme.
 */
export const gauntletSchema = z.object({
  /** Off until the screens are built: no ladder opens and the Tactics Room is not on the grounds. */
  enabled: z.boolean(),
  /** The league tier it opens at. */
  openTier: z.number().int().positive(),
  /** Seconds between matches to change the team before the next one kicks off with the same one. */
  lineupWindowSeconds: positive,
  /** How long a Gauntlet match plays for: the replay is spread over it, and the server refuses a finish before it. */
  matchSeconds: positive,
  /** Auto-play stops after this many matches in a row on one rung without a win. */
  stopAfterWinlessMatches: z.number().int().positive(),
  /** The moment's difficulty on a rung: rung × this, at most `minigames.difficulty.max`. */
  momentDifficultyPerRung: z.number().nonnegative(),
  /** Every rung up to this one pays coins the first time it is won in a week. */
  rungRewardsUntil: count,
  /** Every this-many rungs, for ever, pays a chest. */
  chestEvery: z.number().int().positive(),
  /** Team strength for a line-up from the week's nation (Nations) or album team (Clubs). 0.03 is +3%. */
  themeBoost: z.number().min(0).max(0.5),
  /**
   * A week starts at this share of the club's best rung last week on that ladder, and pays the rungs it skips at once,
   * so a strong squad is not made to replay thirty easy rungs every Monday. 0 starts every week at rung 1.
   */
  headStart: z.number().min(0).max(1),
  ladders: z.object({ mixed: ladderSchema, nations: ladderSchema, clubs: ladderSchema }),
  rewards: z.object({
    rung: z.object({ coinsBase: count, coinsPerRung: count }),
    chest: z.object({ coinsBase: count, coinsPerRung: count, rewards: z.array(rewardSchema) }),
  }),
  /** The top of each ladder's weekly table keep a badge. */
  podium: z.object({ top: z.number().int().positive(), badge: z.string().min(1) }),
  themes: z.array(themeSchema).min(1),
})
export type GauntletConfig = z.infer<typeof gauntletSchema>
export type GauntletTheme = z.infer<typeof themeSchema>

// PLACEHOLDER: every number, until the pacing report and the first playtest settle them.
export const DEFAULT_GAUNTLET: GauntletConfig = {
  enabled: true,
  openTier: 2,
  lineupWindowSeconds: 10,
  matchSeconds: 75,
  stopAfterWinlessMatches: 3,
  momentDifficultyPerRung: 0.02,
  rungRewardsUntil: 20,
  chestEvery: 10,
  themeBoost: 0.03,
  headStart: 0.5,
  ladders: {
    mixed: { startStrength: 40, stepPerRung: 2 },
    nations: { startStrength: 36, stepPerRung: 3 },
    clubs: { startStrength: 36, stepPerRung: 3 },
  },
  rewards: {
    rung: { coinsBase: 300, coinsPerRung: 20 },
    chest: { coinsBase: 1000, coinsPerRung: 100, rewards: [{ kind: 'packs', amount: 1 }] },
  },
  podium: { top: 3, badge: 'gauntlet-podium' },
  themes: [
    { id: 'northern-lights', name: 'Northern Lights', nation: 'Northvale', team: 'northvale-1' },
    { id: 'ember-nights', name: 'Ember Nights', nation: 'Emberland', team: 'emberland-2' },
    { id: 'green-fields', name: 'Green Fields', nation: 'Greenmoor', team: 'greenmoor-3' },
    { id: 'high-summer', name: 'High Summer', nation: 'Solaria', team: 'solaria-1' },
    { id: 'cold-snap', name: 'Cold Snap', nation: 'Northvale', team: 'northvale-4' },
    { id: 'bonfire-week', name: 'Bonfire Week', nation: 'Emberland', team: 'emberland-5' },
    { id: 'moor-and-mist', name: 'Moor and Mist', nation: 'Greenmoor', team: 'greenmoor-1' },
    { id: 'sun-dance', name: 'Sun Dance', nation: 'Solaria', team: 'solaria-4' },
  ],
}

export const gauntletOpen = (tier: number, config: { gauntlet: GauntletConfig }) => config.gauntlet.enabled && tier >= config.gauntlet.openTier
