/** Every number in a stop, in whole thousandths of a second. If people get under 2.2 too soon, make these longer. */
export const NUMBERS = {
  /** The car stops this long after “Box, box”, somewhere between the two. */
  stopsAfter: [1500, 3000],
  jackUp: 120,
  /** The nut on the old wheel. A little different each go, or people would play with their eyes shut. */
  nutOff: [300, 380],
  /** Each tyre, off or on. */
  tyre: 150,
  nutOn: [450, 550],
  jackDown: 100,
  /** What a pad pressed before the car stops costs. */
  tooSoon: 500,
  /** The slow practice: how many times as long the nuts and tyres take. */
  slow: 2.6,
} as const

/** Clicks a nut makes on its way off or on. */
export const NUT_CLICKS = 8

/** What a good player adds to the machine, job by job, for saying where the time went. */
export const GOOD_PLAYER_ADDS = { jackUp: 100, nutOff: 100, swap: 400, nutOn: 100, jackDown: 120 } as const

/** The wall most people are trying to get under. */
export const TWO_POINT_TWO = 2200
