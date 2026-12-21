import { z } from 'zod'
import { rewardSchema } from './config-rewards'

const count = z.number().int().nonnegative()
const positive = z.number().positive()

/**
 * What money buys. Every product pays things the player can see before paying; none is a random roll. `id` is the
 * product id in App Store Connect, Google Play and RevenueCat. The store sets the real price; `price` is shown only
 * where the store's price is not available (the web, the playtest build).
 */
export const shopSchema = z.object({
  products: z.array(z.object({
    id: z.string().min(1),
    kind: z.enum(['pass', 'licence', 'starter', 'gems']),
    title: z.string(),
    price: z.string(),
    /** What it pays. The Pass and the Licence unlock their perks instead. */
    rewards: z.array(rewardSchema),
    /** A small label in the shop: `popular` reads "Most popular", `best` reads "Best value". */
    tag: z.enum(['popular', 'best']).optional(),
  })).min(1),
  /** The starter offer can be bought once, within this many hours of founding the club. */
  starterHours: positive,
  /** Gem prices of the things gems buy, besides an extra arcade play (`cabinets.gemPlayCost`). */
  gems: z.object({
    energyRefill: count,
    benchSlots: count,
    warmupRetry: count,
    identityChange: count,
    /** Brings the next league match forward to now, after the opening run. */
    kickoffNow: count.default(20),
  }),
  /** Extra bench room each purchase of bench slots adds, how many times it can be bought, and what the Licence adds. */
  benchSlotsEach: z.number().int().positive(),
  benchSlotsMaxBuys: count,
  licenceBenchSlots: count,
})

/** Premium kits: bought with gems (`gems`), or Pass rewards only (`gems` null). The eight starting kits are free. */
/** Things coins buy for the club's look, each bought once and then worn or not: something to spend coins on. */
export const LOOK_KINDS = ['pitch', 'banner', 'frame'] as const
export type LookKind = (typeof LOOK_KINDS)[number]

export const DEFAULT_COIN_LOOKS = [
  { id: 'pitch-checks', kind: 'pitch' as const, name: 'Chequered pitch', coins: 25_000, colours: ['#3fa34d', '#348f41'] },
  { id: 'pitch-wide', kind: 'pitch' as const, name: 'Wide stripes', coins: 25_000, colours: ['#46ad55', '#2f8a3d'] },
  { id: 'pitch-winter', kind: 'pitch' as const, name: 'Winter pitch', coins: 60_000, colours: ['#7cbf86', '#5fa86b'] },
  { id: 'banner-club', kind: 'banner' as const, name: 'Club colours banner', coins: 15_000, colours: [] },
  { id: 'banner-gold', kind: 'banner' as const, name: 'Gold banner', coins: 40_000, colours: ['#ffd23f', '#c78a00'] },
  { id: 'frame-silver', kind: 'frame' as const, name: 'Silver crest frame', coins: 50_000, colours: ['#b8c2d6'] },
  { id: 'frame-gold', kind: 'frame' as const, name: 'Gold crest frame', coins: 150_000, colours: ['#ffd23f'] },
  { id: 'frame-holo', kind: 'frame' as const, name: 'Holo crest frame', coins: 400_000, colours: ['#5ec8ff', '#b07cff'] },
]

export const cosmeticsSchema = z.object({
  kits: z.array(z.object({ id: z.string().min(1), name: z.string(), primary: z.string(), secondary: z.string(), gems: count.nullable() })),
  /**
   * Bought with coins: a pitch pattern (the stadium picture and the line-up pitch), a banner on the North Stand, and a
   * frame round the crest (on the player's own screens). `colours` are the look's; an empty banner list is the kit's.
   * PLACEHOLDER prices.
   */
  coinLooks: z.array(z.object({ id: z.string().min(1), kind: z.enum(LOOK_KINDS), name: z.string(), coins: count, colours: z.array(z.string()) })).default(DEFAULT_COIN_LOOKS),
})

export const DEFAULT_SHOP: z.input<typeof shopSchema> = {
  products: [
    { id: 'pp_starter', kind: 'starter', title: 'Starter offer', price: '£1.99', rewards: [{ kind: 'signing', amount: 1 }, { kind: 'gems', amount: 300 }, { kind: 'coins', amount: 5000 }] },
    { id: 'pp_league_pass', kind: 'pass', title: 'League Pass', price: '£3.99', rewards: [] },
    { id: 'pp_chairman_licence', kind: 'licence', title: 'Chairman\'s Licence', price: '£2.99', rewards: [] },
    { id: 'pp_gems_80', kind: 'gems', title: 'Handful of gems', price: '£0.99', rewards: [{ kind: 'gems', amount: 80 }] },
    // The ids keep the amounts they launched with: a store product id can never be changed or reused.
    { id: 'pp_gems_500', kind: 'gems', title: 'Bag of gems', price: '£4.99', rewards: [{ kind: 'gems', amount: 550 }], tag: 'popular' },
    { id: 'pp_gems_1100', kind: 'gems', title: 'Crate of gems', price: '£9.99', rewards: [{ kind: 'gems', amount: 1200 }] },
    { id: 'pp_gems_2400', kind: 'gems', title: 'Vault of gems', price: '£19.99', rewards: [{ kind: 'gems', amount: 2800 }], tag: 'best' },
  ],
  starterHours: 72,
  gems: { energyRefill: 50, benchSlots: 50, warmupRetry: 10, identityChange: 50, kickoffNow: 20 },
  benchSlotsEach: 5,
  benchSlotsMaxBuys: 3,
  licenceBenchSlots: 5,
}

export const DEFAULT_COSMETICS: z.input<typeof cosmeticsSchema> = {
  kits: [
    { id: 'season-gold', name: 'Season gold', primary: '#d4a017', secondary: '#10122a', gems: null },
    { id: 'season-night', name: 'Night shift', primary: '#2b2d6e', secondary: '#5ec8ff', gems: null },
    { id: 'claret', name: 'Claret and sky', primary: '#7a1f3d', secondary: '#8fd3ff', gems: 150 },
    { id: 'tangerine', name: 'Tangerine and black', primary: '#ff7a1a', secondary: '#141414', gems: 150 },
    { id: 'mint', name: 'Mint and white', primary: '#6fe3b4', secondary: '#f4f4f4', gems: 200 },
    { id: 'royal', name: 'Royal purple', primary: '#5a2d91', secondary: '#ffd23f', gems: 250 },
    { id: 'ice', name: 'Ice white', primary: '#eef6ff', secondary: '#3f7fd6', gems: 300 },
  ],
}
