/** The ranges today's grid is drawn from. Everything about how a day plays is in grid/numbers.ts; this is only variety. */
export const DAILY = {
  seconds: 120,
  opensAt: 19 * 60,
  minutesASecond: 1,
  nuclear: 4,
  /** What the country wants when the day opens, in GW. */
  demand: { least: 16, most: 18.5 },
  /** How far the slow curve moves over the day. */
  drift: { least: 0.3, most: 1.2 },
  wind: { least: 5.4, most: 7.6 },
  gusts: { least: 0.25, most: 0.4 },
  /** A country with one surge gets a bigger one. */
  oneSurge: { at: [44, 68], size: [2.6, 3.1] },
  twoSurges: { at: [[28, 46], [78, 98]], size: [2, 2.8] },
  rise: { least: 4, most: 6 },
  fade: { least: 7, most: 11 },
  /** How often there are two. */
  chanceOfTwo: 0.7,
  /** The wind falls by this much in a gale that blows itself out. */
  galeDrops: 3.2,
  /** What a station takes with it when it trips. */
  stationTrips: 1.6,
  /** The steady light sits this far under what the planner managed, and the budget this far over what they spent. */
  easierSteady: 5,
  easierCost: 0.02,
  /** Days tried before giving up. In a year none has needed more than a handful. */
  mostTries: 200,
} as const
