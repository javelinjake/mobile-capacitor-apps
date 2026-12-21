import { z } from 'zod'

const positive = z.number().positive()
const count = z.number().int().nonnegative()

/** A stand: each level built adds `coinsPerHour[level − 1]` to the stadium's rate and costs `cost[level − 1]`. */
export const standSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  cost: z.array(count).min(1),
  coinsPerHour: z.array(positive).min(1),
  /** Minutes each level takes to build (0 is at once). Early levels are instant; missing ones take no time. */
  buildMinutes: z.array(count).default([0, 0, 0, 30, 120, 360, 720]),
})
export type Stand = z.infer<typeof standSchema>

/**
 * The first nine upgrades taken North, South, East, West, North… pay exactly what the old ten-level stadium did, so a
 * club's old level converts to the same income (`standsFromLevel`). Each stand's first level is cheap (500 to 3,500),
 * so a new club builds all four in its first session. The levels after that are
 * something to spend coins on and to see the ground grow: +10 coins an hour each, so income stays near what it was
 * (the plan adds things to buy and leaves income alone). A full build is about 6.4 million coins for 890 coins an
 * hour, against the old stadium's 700. PLACEHOLDER.
 */
export const DEFAULT_STANDS: Array<z.input<typeof standSchema>> = [
  { id: 'north', name: 'North Stand', cost: [500, 20_000, 120_000, 194_000, 314_000, 509_000, 825_000], coinsPerHour: [30, 70, 120, 10, 10, 10, 10] },
  { id: 'south', name: 'South Stand', cost: [1000, 32_000, 52_000, 84_000, 136_000, 220_000, 356_000], coinsPerHour: [40, 80, 10, 10, 10, 10, 10] },
  { id: 'east', name: 'East Stand', cost: [2000, 50_000, 81_000, 131_000, 212_000, 343_000, 556_000], coinsPerHour: [50, 90, 10, 10, 10, 10, 10] },
  { id: 'west', name: 'West Stand', cost: [3500, 78_000, 126_000, 204_000, 330_000, 535_000, 867_000], coinsPerHour: [60, 100, 10, 10, 10, 10, 10] },
]

/** The stadium: the coins it makes while the player is away, and what it costs to build up. */
export const stadiumSchema = z.object({
  /** The old stadium's coins per hour at each of its levels: only to convert a club's old level to stands now. */
  coinsPerHour: z.array(positive).min(1),
  /** The old stadium's level costs (first entry the cost of level 2). Kept so an older saved config still loads. */
  upgradeCost: z.array(count),
  /** Coins an hour with no stand built: the pitch on its own. */
  baseCoinsPerHour: positive.default(60),
  /** The four stands, built up one level at a time in any order. */
  stands: z.array(standSchema).min(1).default(() => z.array(standSchema).parse(DEFAULT_STANDS)),
  capHours: positive,
  capHoursWithPass: positive,
  /**
   * The fewest coins the Collect button (and the ad that doubles a collection) is offered for. A handful of coins is
   * not worth a tap, nor an ad; the coins keep piling up until then.
   */
  collectPromptCoins: count.default(100),
})

export const DEFAULT_STADIUM: z.input<typeof stadiumSchema> = {
  baseCoinsPerHour: 60,
  stands: DEFAULT_STANDS,
  coinsPerHour: [60, 90, 130, 180, 240, 310, 390, 480, 580, 700],
  upgradeCost: [1500, 3500, 7000, 12_000, 20_000, 32_000, 50_000, 78_000, 120_000],
  capHours: 8,
  capHoursWithPass: 12,
  collectPromptCoins: 100,
}
