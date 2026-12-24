import type { FeudId } from '../family/feuds'
import type { Person } from '../types'
import type { Playing } from './playing'
import type { Streak } from './streak'
import { z } from 'zod'
import { GAME } from '../config'
import { FEUD_IDS } from '../family/feuds'
import { PEOPLE_IDS } from '../types'

/** The newest save format this build writes. A save with a higher number came from a newer build. */
export const SAVE_VERSION = 1 as const

/** How a finished wedding went. Kept from the first time it was solved. */
export interface Result {
  seconds: number
  keithMoves: number
  hints: number
  /** What the family said about it. */
  line: { by: Person, says: string }
}

export interface Settings {
  /** The daily reminder: off until they turn it on. `at` is minutes after midnight. */
  reminder: { on: boolean, at: number }
  /** Clashes glow as soon as they happen, or only when a full table is checked. */
  showClashes: boolean
  /** Names under faces at the table. */
  names: boolean
  /** Ticks, crosses and stripes as well as colour. */
  patterns: boolean
  largerClues: boolean
  lessMovement: boolean
  sound: boolean
  /** Anonymous counts, off until allowed. */
  shareCounts: boolean
}

export const FIRST_SETTINGS: Settings = {
  reminder: { on: false, at: GAME.reminderAt },
  showClashes: true,
  names: true,
  patterns: true,
  largerClues: false,
  lessMovement: false,
  sound: true,
  shareCounts: false,
}

/** A wedding put down half way through. Undo starts again when it is picked back up. */
export type SavedTable = Omit<Playing, 'before'>

/** Everything the phone remembers. There is no account and no server: this is all of it. */
export interface Save extends Streak {
  version: typeof SAVE_VERSION
  /** The one purchase: no ads, unlimited hints, and every archive wedding and missed daily. */
  noAds: boolean
  /** Finished weddings by id. */
  solved: Record<string, Result>
  /** Weddings started but not finished, by id. */
  tables: Record<string, SavedTable>
  /** Relatives met at a finished wedding. */
  met: Person[]
  /** Weddings finished with both sides of a feud at the table. Story pieces are found by these. */
  feuds: Partial<Record<FeudId, number>>
  /** Whoever was married last time, so the family can mention it next time. */
  lastCouple?: Person[]
  /** They chose to skip the two introduction weddings. */
  skippedIntro: boolean
  /** The purchase has been offered after a wedding. It only happens once. */
  offered: boolean
  /** The reminder has been offered after a wedding. It only happens once. */
  reminderOffered: boolean
  /** Full-screen ads shown on one day. */
  ads: { day: string, shown: number }
  settings: Settings
}

export function newSave(): Save {
  return {
    version: SAVE_VERSION,
    noAds: false,
    solved: {},
    tables: {},
    streak: 0,
    bestStreak: 0,
    met: [],
    feuds: {},
    skippedIntro: false,
    offered: false,
    reminderOffered: false,
    ads: { day: '', shown: 0 },
    settings: FIRST_SETTINGS,
  }
}

const count = z.number().int().nonnegative()
const person = z.enum(PEOPLE_IDS)

const tableSchema = z.object({
  seating: z.partialRecord(person, count),
  pencil: z.record(z.string(), z.array(person).max(GAME.pencilMarks)),
  keithMoves: count,
  hintsShown: z.array(count),
  seconds: count,
})

const saveSchema = z.object({
  version: z.literal(SAVE_VERSION),
  noAds: z.boolean(),
  solved: z.record(z.string(), z.object({ seconds: count, keithMoves: count, hints: count, line: z.object({ by: person, says: z.string() }) })),
  tables: z.record(z.string(), tableSchema),
  streak: count,
  bestStreak: count,
  lastDaily: z.string().optional(),
  met: z.array(person),
  feuds: z.partialRecord(z.enum(FEUD_IDS), count),
  lastCouple: z.array(person).optional(),
  skippedIntro: z.boolean(),
  offered: z.boolean(),
  reminderOffered: z.boolean(),
  ads: z.object({ day: z.string(), shown: count }),
  settings: z.object({
    reminder: z.object({ on: z.boolean(), at: count.max(24 * 60 - 1) }),
    showClashes: z.boolean(),
    names: z.boolean(),
    patterns: z.boolean(),
    largerClues: z.boolean(),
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
  return { ok: true, save: parsed.data as Save }
}
