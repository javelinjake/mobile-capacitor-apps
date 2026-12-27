import { z } from 'zod'

/** The newest save format this build writes. A save with a higher number came from a newer build. */
export const SAVE_VERSION = 1 as const

/** The best go at a beach: fewest scoops with the castle still up, then the driest castle. */
export interface Score {
  scoops: number
  /** Percent of the castle left, exactly. */
  left: number
}

/** What the phone remembers about a beach. */
export interface BeachRecord {
  /** Tides let in, won or lost. */
  tides: number
  /** Tides lost since it was last beaten. Five of them and it can be skipped. */
  losses: number
  stars: number
  best?: Score
  wasSkipped?: boolean
  /** The digging on it at the moment, as `writeScoops` has it, so it is there after a phone call. A tide clears it. */
  digging?: string
  /** What was dug for the last tide, which is what its clip shows. */
  lastDigging?: string
}

export interface DailyRecord {
  tides: number
  stars: number
  best?: Score
  /** The scoops of the best go, which is what gets sent to a mate. */
  bestDigging?: string
  /** The last wave got to on the best of the losing goes, until one is won. */
  lostOn?: number
  /** The digging that got that far. */
  lostDigging?: string
  digging?: string
  lastDigging?: string
}

/** A mate's go at a daily beach. It is worked out on this phone from the scoops they sent, never taken on trust. */
export interface MateScore {
  name: string
  scoops: number
  left: number
  stars: number
  lostOn?: number
}

export interface Settings {
  sound: boolean
  /** Two steps for each one, once the tide starts. */
  fasterTides: boolean
  /** Dark edges round everything that has been built. */
  outline: boolean
  /** Tap where a scoop starts, then where it ends. */
  tapInstead: boolean
  /** Eight o'clock, if they said yes. */
  remind: boolean
  /** Anonymous counts, off until allowed. */
  shareCounts: boolean
}

export const FIRST_SETTINGS: Settings = {
  sound: true,
  fasterTides: false,
  outline: false,
  tapInstead: false,
  remind: false,
  shareCounts: false,
}

/** Everything the phone remembers. There is no account and no server: this is all of it. */
export interface Save {
  version: typeof SAVE_VERSION
  /** The one purchase: forty more beaches, every past daily, and no adverts. */
  unlocked: boolean
  beaches: Record<string, BeachRecord>
  /** By date. */
  dailies: Record<string, DailyRecord>
  /** Mates' goes at each daily beach, by date. */
  mates: Record<string, MateScore[]>
  /** First name for the daily table. Asked for the first time a result is sent. */
  name?: string
  /** Beaches beaten since the last advert. */
  beatenSinceAd: number
  settings: Settings
}

export function newSave(): Save {
  return { version: SAVE_VERSION, unlocked: false, beaches: {}, dailies: {}, mates: {}, beatenSinceAd: 0, settings: FIRST_SETTINGS }
}

const count = z.number().int().nonnegative()
const percent = z.number().min(0).max(100)
const stars = count.max(3)
const score = z.object({ scoops: count, left: percent })
export const LONGEST_NAME = 16

const saveSchema = z.object({
  version: z.literal(SAVE_VERSION),
  unlocked: z.boolean(),
  beaches: z.record(z.string(), z.object({
    tides: count,
    losses: count,
    stars,
    best: score.optional(),
    wasSkipped: z.boolean().optional(),
    digging: z.string().optional(),
    lastDigging: z.string().optional(),
  })),
  dailies: z.record(z.string(), z.object({
    tides: count,
    stars,
    best: score.optional(),
    bestDigging: z.string().optional(),
    lostOn: count.optional(),
    lostDigging: z.string().optional(),
    digging: z.string().optional(),
    lastDigging: z.string().optional(),
  })),
  mates: z.record(z.string(), z.array(z.object({
    name: z.string().min(1).max(LONGEST_NAME),
    scoops: count,
    left: percent,
    stars,
    lostOn: count.optional(),
  }))),
  name: z.string().min(1).max(LONGEST_NAME).optional(),
  beatenSinceAd: count,
  settings: z.object({
    sound: z.boolean(),
    fasterTides: z.boolean(),
    outline: z.boolean(),
    tapInstead: z.boolean(),
    remind: z.boolean(),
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
