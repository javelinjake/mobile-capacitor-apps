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

/** The four circuits of the first room, which grow into one another. Each has a route in `track/house.ts`. */
export const HOUSE_LAYOUT_IDS = ['bedroom', 'flyover', 'desk', 'hallway'] as const
export type HouseLayoutId = typeof HOUSE_LAYOUT_IDS[number]

/** The rooms after it, one circuit each. Each has a route in `track/rooms.ts`. */
export const VENUE_LAYOUT_IDS = ['landing', 'study', 'kitchen', 'lounge', 'hall', 'garage', 'garden', 'loft', 'conservatory', 'club', 'cup'] as const
export type VenueLayoutId = typeof VENUE_LAYOUT_IDS[number]

/** Every circuit this build draws, in the order they are built. */
export const LAYOUT_IDS = [...HOUSE_LAYOUT_IDS, ...VENUE_LAYOUT_IDS] as const
export type LayoutId = typeof LAYOUT_IDS[number]

/** The twelve rooms of the season, in order. The first has four circuits, every other one has its own. */
export const ROOM_IDS = ['bedroom', ...VENUE_LAYOUT_IDS] as const
export type RoomId = typeof ROOM_IDS[number]

/** The room a circuit is in. */
export function roomOf(layout: LayoutId): RoomId {
  return (HOUSE_LAYOUT_IDS as readonly LayoutId[]).includes(layout) ? 'bedroom' : layout as VenueLayoutId
}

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

/** What winning a medal in a room's first race gives for good. One each, in `balance.perks`. */
export const PERK_KINDS = ['turbo-taps', 'crew-buy', 'moving', 'battery', 'crew-taps', 'turbo-ms', 'lucky', 'prizes', 'laps', 'turbo-speed', 'away', 'champions'] as const
export type PerkKind = typeof PERK_KINDS[number]

const perkSchema = z.object({
  /** The room whose first race gives it. */
  room: z.enum(ROOM_IDS),
  /**
   * What it sets: `turbo-taps` taps to fill the bar, `turbo-ms` how long it runs, `turbo-speed` how fast, `lucky` one in
   * how many taps, `away` the most time away that is paid, `crew-taps` extra crew taps a second; `battery` and
   * `prizes` multiply; `laps` and `champions` are percentages. `crew-buy` and `moving` open something and use none.
   */
  value: count,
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
  perks: z.record(z.enum(PERK_KINDS), perkSchema),
  /** How much of what is in hand the crew may spend at once, percent. The first is off. */
  crewShares: z.array(count).min(2),
  /**
   * Moving day. The nth blueprint takes `laps` × n more laps than the one before, counted over the whole save, and each
   * adds `percent` to everything that pays.
   */
  moving: z.object({ laps: positive, percent: positive }),
  /** Prize for each medal as a percentage of the room's price, and what a room's second and third races pay of that. */
  prizes: z.object({ bronze: positive, silver: positive, gold: positive, races: z.array(positive).length(3), firstRoom: positive }),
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
  version: 3,
  lapWork: 3_600_000,
  awayCapMs: 86_400_000,
  maxCars: 20,
  pace: { sprinter: 3, cruiser: 2, basePoints: 150, motorPoints: 9 },
  pay: { lap: 10, lapPerSponsor: 4, tap: 1, tapPerLevel: 1 },
  lucky: { oneIn: 20, times: 10 },
  turbo: { taps: 40, ms: 8000, speed: 3 },
  battery: { firstAtMs: 70_000, minGapMs: 45_000, maxGapMs: 75_000, staysMs: 12_000, seconds: 20, taps: 30 },
  milestones: { levels: [10, 25, 40, 60, 80, 90], upgrades: ['tap', 'sponsor'] },
  upgrades: {
    motor: { base: 15, growthPercent: 142, cap: 40, shownAt: 5 },
    tap: { base: 20, growthPercent: 140, cap: 90, shownAt: 15 },
    car: { base: 100, growthPercent: 250, cap: 19, shownAt: 60 },
    sponsor: { base: 150, growthPercent: 142, cap: 90, shownAt: 150 },
  },
  tracks: [
    { id: 'bedroom', price: 0, cars: 3, pay: 1, crewTaps: 0 },
    { id: 'flyover', price: 2000, cars: 6, pay: 2, crewTaps: 1 },
    { id: 'desk', price: 36_000, cars: 10, pay: 4, crewTaps: 2 },
    { id: 'hallway', price: 260_000, cars: 16, pay: 8, crewTaps: 3 },
    { id: 'landing', price: 2_000_000, cars: 16, pay: 16, crewTaps: 3 },
    { id: 'study', price: 12_000_000, cars: 17, pay: 32, crewTaps: 4 },
    { id: 'kitchen', price: 80_000_000, cars: 17, pay: 64, crewTaps: 4 },
    { id: 'lounge', price: 600_000_000, cars: 18, pay: 128, crewTaps: 5 },
    { id: 'hall', price: 5_000_000_000, cars: 18, pay: 256, crewTaps: 5 },
    { id: 'garage', price: 40_000_000_000, cars: 19, pay: 512, crewTaps: 6 },
    { id: 'garden', price: 320_000_000_000, cars: 19, pay: 1024, crewTaps: 6 },
    { id: 'loft', price: 2_400_000_000_000, cars: 20, pay: 2048, crewTaps: 7 },
    { id: 'conservatory', price: 16_000_000_000_000, cars: 20, pay: 4096, crewTaps: 7 },
    { id: 'club', price: 70_000_000_000_000, cars: 20, pay: 8192, crewTaps: 8 },
    { id: 'cup', price: 300_000_000_000_000, cars: 20, pay: 16_384, crewTaps: 8 },
  ],
  tracksShownAt: 700,
  perks: {
    'turbo-taps': { room: 'bedroom', value: 28 },
    'crew-buy': { room: 'landing', value: 0 },
    'moving': { room: 'study', value: 0 },
    'battery': { room: 'kitchen', value: 2 },
    'crew-taps': { room: 'lounge', value: 4 },
    'turbo-ms': { room: 'hall', value: 12_000 },
    'lucky': { room: 'garage', value: 10 },
    'prizes': { room: 'garden', value: 2 },
    'laps': { room: 'loft', value: 150 },
    'turbo-speed': { room: 'conservatory', value: 4 },
    'away': { room: 'club', value: 172_800_000 },
    'champions': { room: 'cup', value: 200 },
  },
  crewShares: [0, 10, 50],
  moving: { laps: 10_000, percent: 10 },
  prizes: { bronze: 10, silver: 20, gold: 40, races: [100, 75, 100], firstRoom: 400_000 },
})
