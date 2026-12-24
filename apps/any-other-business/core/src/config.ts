/** Every number the rules use. None of them is written anywhere else. */
export const CONFIG = {
  motionsAMonth: 4,
  monthsAYear: 12,
  meters: { start: 50, empty: 0, full: 100 },
  /** Changes are multiplied by this: 0.8 in May, 0.05 more each month, 1.35 in April. */
  strength: { first: 0.8, eachMonth: 0.05 },
  /** How far the card has to be dragged, as a share of its width. */
  drag: { dots: 0.12, decide: 0.3 },
  /** A change this big or bigger gets the big dot. */
  bigDot: 12,
  /** Within this many points of either end, a meter is drawn as nearly over. */
  nearEnd: 12,
  /** The clerk only worries about a meter this close to an end. */
  worry: 25,
  /** The last facts of a term that the next chair inherits. */
  byLaws: 3,
  /** A motion is not brought again until this many terms have passed. */
  restTerms: 2,
  /** The regulars behind this many motions just seen are left out of the next pick. */
  restRegulars: 2,
  /** The most follow-ups booked into one month. Two always fit, whoever brings them. */
  followUpsAMonth: 2,
  /** Months in which The Echo comes out after the minutes: August, November and February. 0 is May. */
  echoMonths: [3, 6, 9] as readonly number[],
  endings: {
    noToDot: 3,
    /** Honorary duck: Ducks above this from the first motion of November to the end. */
    duckLove: 80,
    duckLoveFromMonth: 6,
  },
} as const

export const MOTIONS_A_TERM = CONFIG.motionsAMonth * CONFIG.monthsAYear
