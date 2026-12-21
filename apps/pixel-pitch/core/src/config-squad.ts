import { z } from 'zod'

const positive = z.number().positive()
const count = z.number().int().nonnegative()
const byRarity = <T extends z.ZodType>(value: T) => z.object({ grassroots: value, semipro: value, pro: value, star: value, legend: value })

/** The cards: the catalogue's shape, what cards are worth, training, merging and the bench. */
export const cardsSchema = z.object({
  /** How many players of each rarity `generateCatalogue` makes. Only for building a new set: the live set is fixed data. */
  catalogueCounts: byRarity(count),
  /**
   * Catalogue ids taken out of packs and the album. Cards already owned keep working. The defaults bring the launch
   * set of 200 to 180: 60 Grassroots, 50 Semi-Pro, 40 Pro, 22 Star, 8 Legend.
   */
  retired: z.array(z.string()).default([]),
  /** Rating range per rarity, both ends included. */
  ratingBands: byRarity(z.tuple([z.number().int(), z.number().int()])),
  /** Coins for selling a one-star card of this rarity. Higher stars are worth the cards merged into them. */
  sellValue: byRarity(count),
  /** PLACEHOLDER: how many +1 rating trainings a card of this rarity can have. */
  trainingCap: byRarity(count),
  /** PLACEHOLDER: coins for the first training; each later one costs this × (trainings already done + 1). */
  trainingCost: byRarity(count),
  /** PLACEHOLDER: the same training paid in arcade tokens instead, if the player prefers: tokens' second use. */
  trainingTokens: byRarity(count).default({ grassroots: 10, semipro: 25, pro: 60, star: 150, legend: 400 }),
  mergeCopies: z.number().int().min(2),
  mergeBonus: count,
  maxStars: z.number().int().min(1),
  /** Cards kept besides the five in the lineup. */
  benchSize: z.number().int().positive(),
})

/** What is in a pack. */
export const packsSchema = z.object({
  /**
   * Percent chance of each rarity (grassroots to legend) per player, one row per tier from the first league up. Tiers
   * past the last row use the last row. Rows sum to 100.
   */
  oddsByLeague: z.array(z.array(z.number().nonnegative()).length(5)).min(1),
  /** A Star or better is guaranteed within this many players. */
  pityPlayers: z.number().int().positive(),
  /** No longer used: a Position pack holds only players of the chosen position. Kept so an older saved config stays valid. */
  positionBoost: positive.optional(),
})

export const DEFAULT_CARDS: z.input<typeof cardsSchema> = {
  catalogueCounts: { grassroots: 60, semipro: 60, pro: 45, star: 25, legend: 10 },
  ratingBands: { grassroots: [44, 52], semipro: [55, 63], pro: [65, 73], star: [76, 84], legend: [86, 94] },
  sellValue: { grassroots: 50, semipro: 150, pro: 600, star: 3000, legend: 20_000 },
  trainingCap: { grassroots: 3, semipro: 4, pro: 5, star: 6, legend: 8 },
  trainingCost: { grassroots: 100, semipro: 250, pro: 600, star: 1500, legend: 4000 },
  mergeCopies: 3,
  mergeBonus: 6,
  maxStars: 5,
  // PLACEHOLDER: room for the different players cups with rules want (copies never need a place).
  benchSize: 60,
  retired: ['p062', 'p064', 'p070', 'p078', 'p091', 'p094', 'p100', 'p105', 'p108', 'p115', 'p121', 'p145', 'p153', 'p154', 'p159', 'p168', 'p185', 'p190', 'p192', 'p198'],
}

export const DEFAULT_PACKS: z.input<typeof packsSchema> = {
  // One row a tier. Tiers 1 and 2 (Park League 3 and 2) as the launch spec had them. From Park League 1 the Star and
  // Legend odds are lower than they were (3.6% and 0.6%, against 5.45% and 1.05%) and climb a step a tier until tier
  // 15 (the Grand League's third title), where they are back to the old top row: 10% and 2%. They never fall on a
  // promotion. Pro odds are unchanged; Grassroots and Semi-Pro take the difference. From the pacing report: see
  // ENDGAME-HANDOVER.md. PLACEHOLDER.
  oddsByLeague: [
    [70, 24, 5, 0.9, 0.1],
    [58.75, 26.75, 10.75, 3.175, 0.575],
    [48.919, 30.381, 16.5, 3.6, 0.6],
    [38.684, 34.416, 22.25, 4, 0.65],
    [27.833, 38.967, 28, 4.5, 0.7],
    [27.55, 38.57, 28, 5.05, 0.83],
    [27.267, 38.173, 28, 5.6, 0.96],
    [26.983, 37.777, 28, 6.15, 1.09],
    [26.7, 37.38, 28, 6.7, 1.22],
    [26.417, 36.983, 28, 7.25, 1.35],
    [26.133, 36.587, 28, 7.8, 1.48],
    [25.85, 36.19, 28, 8.35, 1.61],
    [25.567, 35.793, 28, 8.9, 1.74],
    [25.283, 35.397, 28, 9.45, 1.87],
    [25, 35, 28, 10, 2],
  ],
  pityPlayers: 40,
}
