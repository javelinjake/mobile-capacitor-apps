import { z } from 'zod'

// Opt-in rewarded ads: a button the player chooses to press, for a better reward or one more go, never an ad that
// plays on its own. Each has a daily cap. League Pass holders get the same rewards, with the same caps, and no ad.
// PLACEHOLDERS, to tune after a playtest with ads on.

const count = z.number().int().nonnegative()
const positive = z.number().positive()

export const adsSchema = z.object({
  /** League matches a club must have played before any ad is offered: none in the first minutes of the game. */
  afterMatches: count,
  /** How long after collecting the stadium its coins can be doubled. */
  stadiumWindowMinutes: positive,
  /** How long after missing a Big Chance it can be taken again. */
  chanceWindowMinutes: positive,
  /** Each reward, at most this many times a day. */
  perDay: z.object({ stadium: count, arcade: count, chance: count, pack: count, streak: count }),
}).default({ afterMatches: 1, stadiumWindowMinutes: 10, chanceWindowMinutes: 30, perDay: { stadium: 3, arcade: 3, chance: 2, pack: 2, streak: 1 } })
