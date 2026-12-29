/**
 * Every number in the game that isn’t about one person or one job. They are the ones from the playable on the design
 * canvas, where 1,000 whole games were played with them. Change one, then run `pnpm --filter @ld/flea-market-core robots`.
 */

/** What a thing at each step usually goes for, in pounds. */
export const USUAL = [1, 3, 8, 20, 50, 125] as const

export const STALL = {
  /** Spaces across. */
  across: 5,
  /** Every space there could be, boxes and all. */
  spaces: 25,
  /** Customers standing at it at once. */
  places: 3,
} as const

export const VAN = {
  /** How often the next thing out is a line that somebody waiting wants. */
  wantedLine: 0.55,
  /** How often it starts two steps up. How often it starts one up is the hall’s (`better`). */
  twoStepsUp: 0.04,
  twoSteps: 2,
} as const

export const CUSTOMERS = {
  /** How often somebody wants a thing they have seen on the stall, if there is one good enough. */
  wantSeen: 0.4,
  seenFromStep: 2,
  /** A roll under each of these wants that step or the next one up: £3, £8, £20, and £50 over the last. */
  steps: [0.34, 0.8, 1.08],
  /** What each day in the market adds to that roll, and the most it can. */
  bolderEachDay: 0.012,
  boldest: 0.3,
  /** What the coloured window adds to it. */
  poshWindow: 0.18,
  /** Somebody’s top price moves this much either way each time, so knowing them never makes it certain. */
  topMoves: 0.1,
} as const

export const HAGGLE = {
  /** More than this many times their top is a silly price. */
  silly: 1.3,
  /** What a price that is too much, and one that is silly, cost them in patience. */
  tooMuch: 1,
  sillyCosts: 2,
  /** The first price is forgiven, unless it is more than this many times their top. */
  unforgivable: 2,
  /** How far they come up towards their top each time. */
  comesUp: 0.45,
  leastOffer: 0.5,
  /** The slider, against the usual price. It is never worked out from their top. */
  sliderEnd: 2.4,
  sliderStart: 1.2,
} as const

/** Prices people say: to 50p under £10, to £1 under £40, then to £5. */
export const TIDY = { pence: { under: 10, step: 0.5 }, pounds: { under: 40, step: 1 }, fivers: { step: 5 } } as const

export const SCRAP = { share: 0.4, least: 0.5 } as const

export const FAIR = {
  /** How much likelier each of the week’s two lines is than any other. */
  favoured: 3,
  /** People at the fair ask for things as they would on this day of the market. */
  likeDay: 14,
  /** The first week of the first round of fifteen pairs. A Sunday. */
  firstSunday: '2026-12-27',
  /** The longest list of moves a Sunday can be. A real one is under 200. */
  mostMoves: 2000,
  /** After this many, things stop being moved about. Everything else there is to do fits in what is left. */
  mostBeforeTidy: 1500,
} as const

/** What makes a first morning a good one to learn on. */
export const FIRST_MORNING = {
  /** Two the same, that somebody at the stall wants made up, are out of the van by now. */
  outOfTheVan: 4,
  /** How many games to look through for one. About one in four will do. */
  tries: 100,
} as const
