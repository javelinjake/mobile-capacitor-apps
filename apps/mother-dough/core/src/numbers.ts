/** Every number in the game. Times are in milliseconds unless the name says otherwise. */
export const MINUTE = 60_000
export const HOUR = 60 * MINUTE
export const DAY = 24 * HOUR

/** Counted from the last feed, except where it says. All of them are twice as long with "Slow him down" on. */
export const TIMES = {
  /** Small and sleepy. He can't be fed again until it is over. */
  sleepy: HOUR,
  /** From doubling. After this he sinks. */
  staysDoubled: 4 * HOUR,
  /** From doubling. A loaf wants him at his best. */
  bestForBread: 2 * HOUR,
  /** From when he starts to sink, how long it takes. */
  sinking: 6 * HOUR,
  hungry: 24 * HOUR,
  neglected: 36 * HOUR,
} as const

/** How long he takes to double, in hours. The three changes at their most add up to the shortest and the longest. */
export const DOUBLING = {
  usual: 7,
  shortest: 5,
  longest: 9,
  /** What the most flour adds, and the least takes off. */
  flour: 50 / 60,
  /** What the most water takes off, and the least adds. */
  water: 45 / 60,
  /** What the coldest kitchen adds, and the warmest takes off. */
  warmth: 25 / 60,
} as const

/** The kitchen, as a share of the usual. 1 is an ordinary day. */
export const WARMTH = { coldest: 0.9, usual: 1, warmest: 1.1, feelsDifferent: 0.035 } as const

/** Both feeding sliders have eight steps, 0 to 7. */
export const FEED = { mostSteps: 7, flour: 3, water: 4, /** From this much water it counts as extra. */ extraWater: 5 } as const

export const SLOW_PACE = 2
/** Clocks that differ by less than this agree: a screen's ticks in whole seconds, and the server's isn't quite the phone's. */
export const CLOCKS_AGREE_WITHIN = MINUTE
export const FEEDS_TO_FORGIVE = 2
export const LONGEST_IN_THE_FRIDGE = 8 * 7 * DAY

/** How far up to the red line he is. 1 is on it, and over 1 is over it. */
export const LEVELS = { fed: 0.25, line: 1, doubled: 2, sunk: 0.45, half: 0.55, hungry: 0.4, forgiving: 0.15, neglected: 0 } as const

export const CRUMPET_AGE = 30 * DAY

export const NAME = { longest: 16, /** So nobody can write a phone number on a jar. */ mostDigits: 4 } as const

/** What the server holds everybody to. */
export const GIVING = {
  /** Nobody can split more often than the quickest starter doubles. The server's clock says how long it has been. */
  betweenSplits: DOUBLING.shortest * HOUR,
  /** A link nobody has opened by then goes on the orphans' shelf. It still works until somebody takes the piece. */
  untilTheShelf: 7 * DAY,
  codeLength: 8,
} as const

export const FAMILY = {
  /** The most of a family that is sent to a phone at once. The count is always of all of it. */
  mostShown: 500,
  /** Fed this lately, or in the fridge, counts as living. Nobody is ever called dead. */
  livingFor: 14 * DAY,
  /** With no orphan waiting, a newcomer joins the biggest family smaller than this. */
  niceSize: 60,
  /** Jars side by side in the tree. Any more are behind "+3". */
  acrossTheTree: 3,
} as const

/** This many different people reporting a name hides it from everybody until it has been looked at. */
export const REPORTS_TO_HIDE = 3

/** No reminders between these hours, by the phone's own clock. */
export const QUIET_HOURS: [number, number] = [21, 8]
