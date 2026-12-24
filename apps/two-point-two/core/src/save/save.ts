import type { CarId } from '../cars'
import type { LostWheel, Parts } from '../rules/types'
import { z } from 'zod'
import { CAR_IDS } from '../cars'

/** The newest save format this build writes. A save with a higher number came from a newer build. */
export const SAVE_VERSION = 1 as const
export const LONGEST_NAME = 16
/** Goes kept to draw the chart and work out the usual time. */
export const GOES_KEPT = 60

/** How the stop is played. Each has its own times and its own table, and neither is the easy one. */
export const HANDS = ['three', 'one'] as const
export type Hands = typeof HANDS[number]

/** A lost wheel as it is remembered. */
export type Lost = Pick<LostWheel, 'during' | 'early' | 'would' | 'clicksLeft'>

/** Everything about somebody’s times, playing one way. */
export interface Times {
  /** Whole stops, newest last. Null is a lost wheel. */
  recent: (number | null)[]
  best?: number
  /** The best each job has ever been, in any stop that finished. */
  bestParts?: Parts
  goes: number
  lost: number
}

/** A day’s one go. It is written down as it starts, so one with neither a time nor a lost wheel was walked away from. */
export interface DailyRecord {
  /** Which way of making a daily stop it was. */
  made: number
  hands: Hands
  parts?: Parts
  lost?: Lost
}

/** What a mate sent. No time is a lost wheel. */
export interface MateTime {
  name: string
  hands: Hands
  time?: number
}

export interface Settings {
  bigTargets: boolean
  oneFinger: boolean
  leftHanded: boolean
  sound: boolean
  /** Undefined until it is set, which is whatever the phone asks for. */
  lessMovement?: boolean
  /** Anonymous counts, off until allowed. */
  shareCounts: boolean
}

export const FIRST_SETTINGS: Settings = { bigTargets: false, oneFinger: false, leftHanded: false, sound: true, shareCounts: false }

/** Everything the phone remembers. There is no account and no server: this is all of it. */
export interface Save {
  version: typeof SAVE_VERSION
  /** The one purchase: no adverts, four more cars and every day that was missed. */
  unlocked: boolean
  /** Whether the slow practice, or a way past it, has been seen. */
  hasLearned: boolean
  car: CarId
  times: Record<Hands, Times>
  /** By date. */
  dailies: Record<string, DailyRecord>
  /** Mates’ goes, by date. */
  mates: Record<string, MateTime[]>
  /** First name for the table. Asked for the first time a time is sent. */
  name?: string
  /** Times the game has been opened. There are no adverts in the first. */
  sessions: number
  /** When the last advert was. */
  lastAdAt?: number
  settings: Settings
}

const NO_TIMES: Times = { recent: [], goes: 0, lost: 0 }

export function newSave(): Save {
  return {
    version: SAVE_VERSION,
    unlocked: false,
    hasLearned: false,
    car: 'racer',
    times: { three: NO_TIMES, one: NO_TIMES },
    dailies: {},
    mates: {},
    sessions: 0,
    settings: FIRST_SETTINGS,
  }
}

const count = z.number().int().nonnegative()
const parts = z.object({ jackUp: count, nutOff: count, swap: count, nutOn: count, jackDown: count })
const hands = z.enum(HANDS)
const times = z.object({
  recent: z.array(count.nullable()),
  best: count.optional(),
  bestParts: parts.optional(),
  goes: count,
  lost: count,
})

const saveSchema = z.object({
  version: z.literal(SAVE_VERSION),
  unlocked: z.boolean(),
  hasLearned: z.boolean(),
  car: z.enum(CAR_IDS),
  times: z.object({ three: times, one: times }),
  dailies: z.record(z.string(), z.object({
    made: count,
    hands,
    parts: parts.optional(),
    lost: z.object({ during: z.enum(['nutOff', 'swap', 'nutOn']), early: count, would: count, clicksLeft: count }).optional(),
  })),
  mates: z.record(z.string(), z.array(z.object({ name: z.string().min(1).max(LONGEST_NAME), hands, time: count.optional() }))),
  name: z.string().min(1).max(LONGEST_NAME).optional(),
  sessions: count,
  lastAdAt: z.number().optional(),
  settings: z.object({
    bigTargets: z.boolean(),
    oneFinger: z.boolean(),
    leftHanded: z.boolean(),
    sound: z.boolean(),
    lessMovement: z.boolean().optional(),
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
