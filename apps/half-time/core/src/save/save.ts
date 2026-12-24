import type { Evening } from '../grid/evening'
import { z } from 'zod'

/** The newest save format this build writes. A save with a higher number came from a newer build. */
export const SAVE_VERSION = 1 as const

/** How a finished day went. */
export interface Result {
  /** How many of the three lights were won. */
  won: number
  townsLit: number
  blackouts: number
  /** Percent of the day in the green band. */
  steady: number
  /** Millions of pounds. */
  cost: number
  /** Tonnes. */
  carbon: number
}

/** What the phone remembers about one of the twelve days. */
export interface DayRecord {
  /** Goes started, finished or not. */
  tries: number
  best?: Result
  /** The least carbon on a go when nobody went dark. Sitting in the dark is not a way to win at carbon. */
  leastCarbon?: number
}

export interface Settings {
  /** Blue and orange in place of green and red. */
  colourSafe: boolean
  /** Three-quarter speed. It still counts. */
  slower: boolean
  /** Hydro stays on until it is tapped again. */
  tapHydro: boolean
  /** Reads the frequency out each time the band changes. */
  speak: boolean
  lessMovement: boolean
  sound: boolean
  /** Anonymous counts, off until allowed. */
  shareCounts: boolean
}

export const FIRST_SETTINGS: Settings = {
  colourSafe: false,
  slower: false,
  tapHydro: false,
  speak: false,
  lessMovement: false,
  sound: true,
  shareCounts: false,
}

/** Everything the phone remembers. There is no account and no server: this is all of it. */
export interface Save {
  version: typeof SAVE_VERSION
  /** The one purchase: all twelve days, and every daily grid that was missed. */
  unlocked: boolean
  /** The twelve days, by id. */
  days: Record<string, DayRecord>
  /** Finished daily grids, by date. There is one go at each, so there is one result. */
  dailies: Record<string, Result>
  /** A daily grid put down half way through. It is the only kind that is kept, because it is the only go there is. */
  underWay?: { date: string, evening: Evening }
  /** What the share picture of the newest daily grid needs. Older ones keep only their result. */
  latest?: { date: string, hertz: number[], townsLost: number[] }
  /** The purchase has been offered after Cup final. It only happens once. */
  offered: boolean
  settings: Settings
}

export function newSave(): Save {
  return {
    version: SAVE_VERSION,
    unlocked: false,
    days: {},
    dailies: {},
    offered: false,
    settings: FIRST_SETTINGS,
  }
}

const count = z.number().int().nonnegative()
const amount = z.number().nonnegative()
const amounts = z.array(amount)

const resultSchema = z.object({
  won: count.max(3),
  townsLit: count,
  blackouts: count,
  steady: count.max(100),
  cost: amount,
  carbon: amount,
})

const gridSchema = z.object({
  second: amount,
  hertz: amount,
  gas: amount,
  hydro: amount,
  reservoir: amount,
  imports: amount,
  onTheWay: z.array(z.object({ lands: amount, to: amount })),
  dark: z.array(z.object({ town: count, until: amount })),
  windOffUntil: amount,
  totals: z.object({ cost: amount, carbon: amount, steady: amount, blackouts: count }),
})

const eveningSchema = z.object({
  seed: z.string(),
  grid: gridSchema,
  wants: z.object({ gas: amount, hydro: z.boolean(), imports: amount }),
  diary: z.object({
    hertz: amounts,
    made: amounts,
    gas: amounts,
    reservoir: amounts,
    townsLost: z.array(count),
    touched: z.boolean(),
  }),
})

const saveSchema = z.object({
  version: z.literal(SAVE_VERSION),
  unlocked: z.boolean(),
  days: z.record(z.string(), z.object({
    tries: count,
    best: resultSchema.optional(),
    leastCarbon: amount.optional(),
  })),
  dailies: z.record(z.string(), resultSchema),
  underWay: z.object({ date: z.string(), evening: eveningSchema }).optional(),
  latest: z.object({ date: z.string(), hertz: amounts, townsLost: amounts }).optional(),
  offered: z.boolean(),
  settings: z.object({
    colourSafe: z.boolean(),
    slower: z.boolean(),
    tapHydro: z.boolean(),
    speak: z.boolean(),
    lessMovement: z.boolean(),
    sound: z.boolean(),
    shareCounts: z.boolean(),
  }),
})

export type DecodedSave = { ok: true, save: Save } | { ok: false, reason: 'future' | 'invalid', detail: string }

/** Reads a stored save. One from a newer build is reported as `future`, so it is never written over. */
export function decodeSave(raw: unknown): DecodedSave {
  const version = typeof raw === 'object' && raw !== null && 'version' in raw ? raw.version : undefined
  if (typeof version === 'number' && version > SAVE_VERSION)
    return { ok: false, reason: 'future', detail: `format ${version}` }
  const parsed = saveSchema.safeParse(raw)
  if (!parsed.success)
    return { ok: false, reason: 'invalid', detail: parsed.error.issues.map(issue => `${issue.path.join('.')}: ${issue.message}`).join('; ') }
  return { ok: true, save: parsed.data }
}
