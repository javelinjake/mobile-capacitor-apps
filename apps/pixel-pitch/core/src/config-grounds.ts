import type { Rarity } from './positions'
import { z } from 'zod'
import { RARITIES } from './positions'

const rarity = z.enum(RARITIES as unknown as [Rarity, ...Rarity[]])

const count = z.number().int().nonnegative()
const positive = z.number().positive()

/** The buildings of the club's grounds, beside the stadium. Each id is read by the rules it changes. */
export const GROUND_IDS = ['physio', 'training', 'office', 'academy', 'tactics'] as const
export type GroundId = (typeof GROUND_IDS)[number]

/**
 * One level of a building: its price, how long it takes to build (0 is at once), and what it does once built. A
 * level's numbers are the whole effect at that level, not an addition to the one below.
 */
const groundLevelSchema = z.object({
  cost: count,
  buildMinutes: count,
  /** Physio: arcade energy on top of the bar's maximum. */
  energy: count.default(0),
  /** Physio: minutes for a point of energy to come back, in place of `cabinets.energy.regenMinutes`. */
  regenMinutes: positive.optional(),
  /** Training ground: players training at once, one session each. */
  slots: count.default(0),
  /** Training ground: minutes a session takes (+1 trained at the end). */
  trainMinutes: count.default(0),
  /** Training ground: share off a session's coin price against training on the spot (0.25 is a quarter off). */
  discount: z.number().min(0).max(0.9).default(0),
  /** Manager's office: the assistant's warm-up, as extra attack in every league match. Never above `match.warmupGreen`. */
  warmup: z.number().min(0).max(0.5).default(0),
  /** Youth academy: hours from one intake to the next (the first comes as soon as it is built). */
  intakeHours: count.default(0),
  /** Youth academy: the rarities an intake's three players are drawn from. */
  youth: z.array(rarity).default([]),
  /** Youth academy: the chance that one of the three is a copy of a player the club already has. */
  copyChance: z.number().min(0).max(1).default(0),
  /** Youth academy: the rarest player a copy may be of. */
  copyMaxRarity: rarity.default('pro'),
  /** Tactics room: team strength in the Gauntlet, and only there (0.02 is +2%). */
  gauntletBoost: z.number().min(0).max(1).default(0),
})
export type GroundLevel = z.infer<typeof groundLevelSchema>

const buildingSchema = z.object({
  id: z.enum(GROUND_IDS),
  name: z.string().min(1),
  /** What it is for, in a line. */
  blurb: z.string(),
  /** The league tier at which its plot opens. */
  unlockTier: z.number().int().positive(),
  levels: z.array(groundLevelSchema).min(1),
})
export type Building = z.infer<typeof buildingSchema>

export const groundsSchema = z.object({
  buildings: z.array(buildingSchema),
})
export type GroundsConfig = z.infer<typeof groundsSchema>

// PLACEHOLDER: every cost, time and effect, until the pacing report settles them. Early levels are instant, so a new
// club builds in its first session; later ones take real time, one build at a time.
export const DEFAULT_GROUNDS: z.input<typeof groundsSchema> = {
  buildings: [
    {
      id: 'physio',
      name: 'Physio Room',
      blurb: 'More arcade energy, and it comes back sooner.',
      unlockTier: 1,
      levels: [
        { cost: 1500, buildMinutes: 0, energy: 1 },
        { cost: 8000, buildMinutes: 30, energy: 1, regenMinutes: 80 },
        { cost: 30_000, buildMinutes: 120, energy: 2, regenMinutes: 80 },
        { cost: 90_000, buildMinutes: 360, energy: 2, regenMinutes: 70 },
        { cost: 250_000, buildMinutes: 720, energy: 3, regenMinutes: 60 },
      ],
    },
    {
      id: 'training',
      name: 'Training Ground',
      blurb: 'Players train here while you are away, for less than training on the spot.',
      unlockTier: 2,
      levels: [
        { cost: 4000, buildMinutes: 0, slots: 1, trainMinutes: 60, discount: 0.25 },
        { cost: 15_000, buildMinutes: 60, slots: 1, trainMinutes: 45, discount: 0.3 },
        { cost: 50_000, buildMinutes: 180, slots: 2, trainMinutes: 45, discount: 0.35 },
        { cost: 120_000, buildMinutes: 480, slots: 2, trainMinutes: 30, discount: 0.4 },
        { cost: 300_000, buildMinutes: 720, slots: 3, trainMinutes: 30, discount: 0.5 },
      ],
    },
    {
      id: 'office',
      name: 'Manager\'s Office',
      blurb: 'An assistant warms the side up before every league match, even when you are away.',
      unlockTier: 3,
      levels: [
        { cost: 8000, buildMinutes: 0, warmup: 0.02 },
        { cost: 25_000, buildMinutes: 60, warmup: 0.03 },
        { cost: 70_000, buildMinutes: 240, warmup: 0.04 },
        { cost: 180_000, buildMinutes: 600, warmup: 0.05 },
      ],
    },
    {
      id: 'academy',
      name: 'Youth Academy',
      blurb: 'A new intake of young players every day or so: pick one to join your squad, free.',
      unlockTier: 4,
      levels: [
        { cost: 6000, buildMinutes: 0, intakeHours: 24, youth: ['grassroots', 'semipro'] },
        { cost: 20_000, buildMinutes: 60, intakeHours: 20, youth: ['semipro'] },
        { cost: 60_000, buildMinutes: 240, intakeHours: 16, youth: ['semipro', 'pro'] },
        { cost: 150_000, buildMinutes: 480, intakeHours: 12, youth: ['pro'], copyChance: 0.25, copyMaxRarity: 'pro' },
        { cost: 350_000, buildMinutes: 720, intakeHours: 12, youth: ['pro'], copyChance: 0.5, copyMaxRarity: 'star' },
      ],
    },
    {
      id: 'tactics',
      name: 'Tactics Room',
      blurb: 'The side plays above itself in the Gauntlet.',
      unlockTier: 5,
      levels: [
        { cost: 10_000, buildMinutes: 0, gauntletBoost: 0.02 },
        { cost: 25_000, buildMinutes: 60, gauntletBoost: 0.04 },
        { cost: 60_000, buildMinutes: 180, gauntletBoost: 0.06 },
        { cost: 120_000, buildMinutes: 360, gauntletBoost: 0.08 },
        { cost: 200_000, buildMinutes: 720, gauntletBoost: 0.1 },
        { cost: 320_000, buildMinutes: 720, gauntletBoost: 0.12 },
        { cost: 500_000, buildMinutes: 720, gauntletBoost: 0.14 },
        { cost: 780_000, buildMinutes: 720, gauntletBoost: 0.16 },
        { cost: 1_200_000, buildMinutes: 720, gauntletBoost: 0.18 },
        { cost: 1_800_000, buildMinutes: 720, gauntletBoost: 0.2 },
      ],
    },
  ],
}
