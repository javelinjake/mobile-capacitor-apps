import { z } from 'zod'

/**
 * Every number the economy runs on. The pure functions read only this, so a rebalance is a change here and in the
 * tests, never in code. `pnpm --filter @ld/skirting-board-gp-core pacing` plays it and prints the first fifteen minutes.
 */
export type UpgradeId = 'motor' | 'tap' | 'car' | 'sponsor'

/** In the order they appear on screen, which is also the order they are first shown in. */
export const UPGRADE_IDS: readonly UpgradeId[] = ['motor', 'tap', 'car', 'sponsor']

const count = z.number().int().nonnegative()
const positive = z.number().int().positive()

const upgradeSchema = z.object({
  /** Price of the first level. */
  base: positive,
  /** Each level's price is the last one × this / 100, rounded half up. */
  growthPercent: z.number().int().min(100),
  cap: positive,
  /** Coins earned this run before it is shown at all: nothing is offered long before it can be bought. */
  shownAt: count,
})

/** The circuits this build draws, in the order they are built. Each has a route in `track/house.ts`. */
export const LAYOUT_IDS = ['bedroom', 'flyover', 'desk', 'hallway'] as const
export type LayoutId = typeof LAYOUT_IDS[number]

const trackSchema = z.object({
  id: z.enum(LAYOUT_IDS),
  price: count,
  /** The most cars it holds. */
  cars: positive,
  /** Laps and taps are multiplied by this. */
  pay: positive,
  /** Taps a second the crew does for the player once it is built, open or away. Nobody has to keep tapping. */
  crewTaps: count,
})

export const balanceSchema = z.object({
  version: positive,
  /** Work units in one lap. Each millisecond a car adds its rate. */
  lapWork: positive,
  /** The most time away that is paid on return. */
  awayCapMs: positive,
  maxCars: positive,
  pace: z.object({
    /** Rate multiplier for even slots (sprinters, one lane) and odd slots (cruisers, the other). */
    sprinter: positive,
    cruiser: positive,
    /** Pace points with no motor, and what each motor level adds. */
    basePoints: positive,
    motorPoints: count,
  }),
  pay: z.object({
    /** Coins a lap, before the multiplier: base + sponsor levels. */
    lap: positive,
    lapPerSponsor: count,
    /** Coins a tap, before the multiplier: base + tap levels. */
    tap: positive,
    tapPerLevel: count,
  }),
  /** One tap in `oneIn` is lucky and pays `times` as much. */
  lucky: z.object({ oneIn: positive, times: positive }),
  /** Taps fill it; full, every car runs `speed` times as fast for `ms`. Taps during it pay but do not charge it. */
  turbo: z.object({ taps: positive, ms: positive, speed: positive }),
  /** A loose battery rolls in now and then: tap it for `seconds` of laps plus `taps` taps. */
  battery: z.object({ firstAtMs: positive, minGapMs: positive, maxGapMs: positive, staysMs: positive, seconds: count, taps: count }),
  /** Reaching one of these levels in one of `upgrades` doubles what that upgrade gives. */
  milestones: z.object({ levels: z.array(positive).min(1), upgrades: z.array(z.enum(['motor', 'tap', 'car', 'sponsor'])) }),
  upgrades: z.object({ motor: upgradeSchema, tap: upgradeSchema, car: upgradeSchema, sponsor: upgradeSchema }),
  /** The circuits, in the order they are built. The first is free. */
  tracks: z.array(trackSchema).min(1),
  /** Coins earned this run before the next track is first shown. */
  tracksShownAt: count,
}).superRefine((balance, context) => {
  balance.tracks.forEach((track, index) => {
    const before = balance.tracks[index - 1]
    if (track.cars > balance.maxCars || (before && track.cars < before.cars))
      context.addIssue({ code: 'custom', message: 'A new track never holds fewer cars, nor more than the most.', path: ['tracks', index, 'cars'] })
    if (before ? track.price <= before.price : track.price !== 0)
      context.addIssue({ code: 'custom', message: 'The first track is free and each one costs more than the last.', path: ['tracks', index, 'price'] })
  })
  if (balance.battery.maxGapMs < balance.battery.minGapMs)
    context.addIssue({ code: 'custom', message: 'The longest gap is at least the shortest.', path: ['battery', 'maxGapMs'] })
})

export type Balance = z.infer<typeof balanceSchema>
export type TrackStep = Balance['tracks'][number]

/** Validates balance data before use: the economy accepts only a parsed balance. */
export function parseBalance(raw: unknown): Balance {
  return balanceSchema.parse(raw)
}

export const DEFAULT_BALANCE: Balance = parseBalance({
  version: 2,
  lapWork: 3_600_000,
  awayCapMs: 86_400_000,
  maxCars: 20,
  pace: { sprinter: 3, cruiser: 2, basePoints: 150, motorPoints: 9 },
  pay: { lap: 10, lapPerSponsor: 4, tap: 1, tapPerLevel: 1 },
  lucky: { oneIn: 20, times: 10 },
  turbo: { taps: 40, ms: 8000, speed: 3 },
  battery: { firstAtMs: 70_000, minGapMs: 45_000, maxGapMs: 75_000, staysMs: 12_000, seconds: 20, taps: 30 },
  milestones: { levels: [10, 25, 40, 60, 80], upgrades: ['tap', 'sponsor'] },
  upgrades: {
    motor: { base: 15, growthPercent: 142, cap: 40, shownAt: 5 },
    tap: { base: 20, growthPercent: 140, cap: 80, shownAt: 15 },
    car: { base: 100, growthPercent: 250, cap: 19, shownAt: 60 },
    sponsor: { base: 150, growthPercent: 142, cap: 80, shownAt: 150 },
  },
  tracks: [
    { id: 'bedroom', price: 0, cars: 3, pay: 1, crewTaps: 0 },
    { id: 'flyover', price: 2000, cars: 6, pay: 2, crewTaps: 1 },
    { id: 'desk', price: 36_000, cars: 10, pay: 4, crewTaps: 2 },
    { id: 'hallway', price: 260_000, cars: 16, pay: 8, crewTaps: 3 },
  ],
  tracksShownAt: 700,
})
