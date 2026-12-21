import { z } from 'zod'

const count = z.number().int().nonnegative()

/**
 * What coins buy besides the 2,000-coin pack: the transfer list, where each club is offered named players a day at
 * fixed prices, and the Pro pack. Limits keep them from undoing the slower Star and Legend odds (`packs`).
 * PLACEHOLDERS, to tune with the pacing report.
 */
export const marketSchema = z.object({
  transfer: z.object({
    /** Players on the list each day: this many Pros and this many Stars. */
    pros: count,
    stars: count,
    /** The chance, each day, that one of the Stars is a Legend instead. */
    legendChance: z.number().min(0).max(1),
    /** A player costs this many times what they sell for, so buying to sell never pays. */
    priceMultiple: z.number().min(1),
    /** Players bought from the list a day, and of those, Stars and Legends a week (weeks of the game's days). */
    buysPerDay: count,
    topBuysPerWeek: count,
  }),
  /**
   * Player Requests: asking for one footballer by what they are (a copy of one you have, a skill, a position, a
   * nation, an album team, one missing from a set), at a premium on the list price. One a day, counted with the list's
   * buys and the weekly Stars and Legends.
   */
  requests: z.object({
    /** The first league tier they open at (5 is Floodlit League 2). */
    fromTier: z.number().int().positive().default(5),
    /** The price is this many times the transfer list's. */
    priceMultiple: z.number().min(1).default(2),
    /** Requests a day. */
    perDay: count.default(1),
  }).prefault({}),
  proPack: z.object({
    /** Coins for a Pro pack: three players at the league's odds, one of them Pro or better. */
    coins: count,
    perDay: count,
  }),
})
export type MarketConfig = z.infer<typeof marketSchema>

export const DEFAULT_MARKET: MarketConfig = {
  transfer: { pros: 2, stars: 2, legendChance: 0.1, priceMultiple: 10, buysPerDay: 2, topBuysPerWeek: 2 },
  requests: { fromTier: 5, priceMultiple: 2, perDay: 1 },
  proPack: { coins: 8000, perDay: 1 },
}
