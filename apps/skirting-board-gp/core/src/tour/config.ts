import type { Surface } from '../track'

/**
 * Every number the tour runs on. After the House cup the team goes from house to house, twelve a year for three years.
 * Each has six rooms with five races in each, its own way of paying (its rules) and its own road. The game's first house
 * is `balance.ts` and `career/config.ts`; this turns those into one for each house: see `place.ts`.
 */
export const RULE_IDS = ['taps', 'laps', 'batteries', 'turbo', 'cars', 'motors', 'sponsors', 'crew', 'lucky', 'prizes'] as const
export type RuleId = typeof RULE_IDS[number]

/** What a house rule changes, as percentages of ordinary, 100 when left out. */
export interface HouseRule {
  tapPay?: number
  lapPay?: number
  crewTaps?: number
  /** Time between loose batteries, and what each pays. */
  batteryGap?: number
  batteryPay?: number
  turboTaps?: number
  turboMs?: number
  luckyOneIn?: number
  luckyTimes?: number
  prizes?: number
  price?: { motor?: number, tap?: number, car?: number, sponsor?: number }
}

/** What a job counts. `taps` and `laps` are counted by the economy itself, the rest in `tour.counts`. */
export const COUNT_IDS = ['caught', 'bought', 'turbos', 'medals', 'golds', 'speed', 'control', 'range'] as const
export type CountId = typeof COUNT_IDS[number]
export const JOB_KINDS = ['taps', 'laps', ...COUNT_IDS] as const
export type JobKind = typeof JOB_KINDS[number]

/** The five races in each room on tour: a sprint first, a relay last, the other three in any order between. */
export const TOUR_RACE_KINDS = ['sprint', 'slalom', 'road', 'traffic', 'relay'] as const
export type TourRaceKind = typeof TOUR_RACE_KINDS[number]
/** What is on the road all over a house. */
export type RoadSurface = Exclude<Surface, 'cones'>

export interface TourConfig {
  housesInYear: number
  rules: Record<RuleId, HouseRule>
  /**
   * The team level each of a house's races is pitched at: where a team that looks in three times a day has got to, one
   * day after another. A new room makes everything quicker for a while, so each one starts with a jump.
   */
  levels: readonly number[]
  /** The three cars to beat in the first house, and how much quicker the first gets with every house, percent. */
  rivals: { first: readonly [number, number, number], perHouse: number, houses: number }
  /** Seconds each kind of race should take, and how long its extra stretch of road is, as shares of a lap. */
  races: Record<TourRaceKind, { seconds: number }>
  stretch: { least: number, most: number }
  trafficLaps: { least: number, most: number }
  /** How fast a car gets round a lap with bends in it, percent of its speed on a straight. Sets how many laps fill a race. */
  lapSpeed: number
  /**
   * Prices and pay in a house whose team has no blueprints. `pitch.laps` is what a team runs in one house: each house
   * is priced for the blueprints a team that has come this far will have, so no house goes by faster than the last.
   */
  economy: {
    pitch: { firstLaps: number, laps: number }
    pay: { lap: number, lapPerSponsor: number, tap: number, tapPerLevel: number }
    upgrades: Record<'motor' | 'tap' | 'car' | 'sponsor', { base: number, growthPercent: number }>
    /** The six rooms' circuits, in the order they are built. */
    tracks: readonly { price: number, cars: number, pay: number, crewTaps: number }[]
    prizes: { bronze: number, silver: number, gold: number, races: readonly number[], firstRoom: number }
  }
  parts: {
    /** Houses reached before the second and third parts can be fitted at once. */
    slots: readonly number[]
    /** Cogs for each level after the first. */
    prices: readonly number[]
  }
  /** Cogs for a silver and a gold, the first time, and for a house won after every part has been. */
  cogs: { silver: number, gold: number, house: number }
  jobs: {
    /** How many wait at once, and how long until another comes. A day's worth waits for someone who is away. */
    most: number
    everyMs: number
    /** How many of each thing a small, middling and big job asks for. */
    targets: Record<JobKind, readonly [number, number, number]>
    cogs: readonly [number, number, number]
  }
}

const HOUR = 3_600_000

export const DEFAULT_TOUR: TourConfig = {
  housesInYear: 12,
  rules: {
    taps: { tapPay: 300, lapPay: 60 },
    laps: { tapPay: 40, lapPay: 125 },
    batteries: { batteryGap: 50, batteryPay: 200, lapPay: 90 },
    turbo: { turboTaps: 60, turboMs: 150, lapPay: 95 },
    cars: { price: { car: 20, motor: 150 } },
    motors: { price: { motor: 25, tap: 120, sponsor: 120 } },
    sponsors: { price: { sponsor: 50, motor: 200, tap: 150 } },
    crew: { crewTaps: 200, lapPay: 80 },
    lucky: { luckyOneIn: 60, luckyTimes: 200, lapPay: 95 },
    prizes: { prizes: 300, lapPay: 85 },
  },
  levels: [
    58,
    98,
    116,
    126,
    133,
    137,
    143,
    148,
    152,
    155,
    158,
    163,
    167,
    170,
    173,
    177,
    182,
    186,
    189,
    191,
    194,
    198,
    201,
    204,
    206,
    209,
    213,
    216,
    219,
    221,
  ],
  rivals: { first: [100.2, 102.4, 104.6], perHouse: 0.09, houses: 36 },
  races: { sprint: { seconds: 15 }, slalom: { seconds: 20 }, road: { seconds: 22 }, traffic: { seconds: 24 }, relay: { seconds: 53 } },
  stretch: { least: 14, most: 32 },
  trafficLaps: { least: 2, most: 4 },
  lapSpeed: 78,
  economy: {
    pitch: { firstLaps: 10_000_000, laps: 10_500_000 },
    pay: { lap: 10, lapPerSponsor: 4, tap: 1, tapPerLevel: 1 },
    upgrades: {
      motor: { base: 900, growthPercent: 190 },
      tap: { base: 600, growthPercent: 134 },
      car: { base: 3000, growthPercent: 320 },
      sponsor: { base: 600, growthPercent: 134 },
    },
    tracks: [
      { price: 0, cars: 10, pay: 1, crewTaps: 3 },
      { price: 800_000_000, cars: 12, pay: 4, crewTaps: 4 },
      { price: 5_500_000_000, cars: 14, pay: 16, crewTaps: 5 },
      { price: 46_000_000_000, cars: 16, pay: 64, crewTaps: 6 },
      { price: 340_000_000_000, cars: 18, pay: 256, crewTaps: 7 },
      { price: 2_200_000_000_000, cars: 20, pay: 1024, crewTaps: 8 },
    ],
    prizes: { bronze: 2, silver: 4, gold: 8, races: [100, 100, 100, 100, 100], firstRoom: 20_000_000 },
  },
  parts: { slots: [1, 5, 13], prices: [10, 25, 60, 120] },
  cogs: { silver: 1, gold: 2, house: 40 },
  jobs: {
    most: 3,
    everyMs: 8 * HOUR,
    targets: {
      taps: [250, 500, 900],
      laps: [30_000, 80_000, 160_000],
      caught: [4, 8, 14],
      bought: [8, 16, 28],
      turbos: [4, 9, 16],
      medals: [2, 4, 7],
      golds: [1, 3, 5],
      speed: [1, 2, 4],
      control: [1, 2, 4],
      range: [1, 2, 4],
    },
    cogs: [1, 2, 4],
  },
}
