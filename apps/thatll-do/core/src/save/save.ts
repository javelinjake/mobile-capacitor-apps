import type { DogId, ProductId } from '../dogs/dogs'
import type { Stars } from '../play/stars'
import type { TrialGo } from '../trial/score'
import { z } from 'zod'
import { FIELDS, MOST_SHEEP } from '../fields'

/** The newest save format this build writes. A save with a higher number came from a newer build. */
export const SAVE_VERSION = 1 as const

/** The best there has been at one field. A field with no record has not been passed. */
export interface FieldRecord {
  stars: Exclude<Stars, 0>
  /** The quickest with every sheep home, in seconds. */
  best?: number
  /** How many sheep were in it the first time. Playing it again uses the same number. */
  arrived: number
}

/** The field just finished, kept so "Again" and the neighbour can put right what it cost. */
export interface LastField {
  id: number
  /** The flock before it, to go back to. */
  before: number
  /** Strays, left out overnight. */
  lost: number
  /** The neighbour has been. */
  fetched: boolean
}

export interface TrialWeek {
  /** The Monday it began. */
  week: string
  /** Goes begun. One that is walked away from is still a go. */
  begun: number
  goes: TrialGo[]
}

/** The name and the table somebody has put themselves down for. */
export interface TrialEntry {
  name: string
  /** The code that mates join the same table with. */
  code: string
}

export interface Settings {
  /** Drag anywhere, or run to where the finger is. */
  steering: 'drag' | 'finger'
  noDusk: boolean
  fearRing: boolean
  outline: boolean
  shake: boolean
  baas: boolean
  lessMovement: boolean
  /** Anonymous counts, off until allowed. */
  shareCounts: boolean
}

export const FIRST_SETTINGS: Settings = {
  steering: 'drag',
  noDusk: false,
  fearRing: true,
  outline: false,
  shake: true,
  baas: true,
  lessMovement: false,
  shareCounts: false,
}

/** Everything the phone remembers. The flock lives here and nowhere else. */
export interface Save {
  version: typeof SAVE_VERSION
  flock: number
  /** Passed fields, by id. */
  fields: Record<string, FieldRecord>
  last?: LastField
  /** The Fell opens once, and stays open if the flock shrinks after. */
  fellOpen: boolean
  dog: DogId
  /** What the shop says is theirs. */
  owned: ProductId[]
  neighbour: { uses: number, freeUsedOn?: string, offered: boolean }
  trial?: TrialWeek
  entry?: TrialEntry
  /** The weeks of the trials won. Kept here as well as on the server, so they outlast a deleted table. */
  trialsWon: string[]
  seen: { howToRun: boolean, distance: boolean }
  settings: Settings
}

export function newSave(): Save {
  return {
    version: SAVE_VERSION,
    flock: FIELDS[0].adds,
    fields: {},
    fellOpen: false,
    dog: 'bess',
    owned: [],
    neighbour: { uses: 0, offered: false },
    trialsWon: [],
    seen: { howToRun: false, distance: false },
    settings: FIRST_SETTINGS,
  }
}

/** Start my flock again: ten sheep and no stars. What was bought, won and chosen stays. */
export function startAgain(save: Save): Save {
  const { flock, fields, fellOpen } = newSave()
  const { last: _, ...kept } = save
  return { ...kept, flock, fields, fellOpen }
}

const count = z.number().int().nonnegative()
const seconds = z.number().nonnegative()
const products = z.enum(['no_ads', 'mist', 'biscuit', 'mop'])

const saveSchema = z.object({
  version: z.literal(SAVE_VERSION),
  flock: count.max(MOST_SHEEP),
  fields: z.record(z.string(), z.object({
    stars: z.union([z.literal(1), z.literal(2), z.literal(3)]),
    best: seconds.optional(),
    arrived: count.positive().max(MOST_SHEEP),
  })),
  last: z.object({ id: count, before: count, lost: count, fetched: z.boolean() }).optional(),
  fellOpen: z.boolean(),
  dog: z.enum(['bess', 'rusty', 'mist', 'biscuit', 'mop', 'midnight']),
  owned: z.array(products),
  neighbour: z.object({ uses: count, freeUsedOn: z.string().optional(), offered: z.boolean() }),
  trial: z.object({
    week: z.string(),
    begun: count,
    goes: z.array(z.object({ go: count.positive(), seconds, lost: count })),
  }).optional(),
  entry: z.object({ name: z.string(), code: z.string() }).optional(),
  trialsWon: z.array(z.string()),
  seen: z.object({ howToRun: z.boolean(), distance: z.boolean() }),
  settings: z.object({
    steering: z.enum(['drag', 'finger']),
    noDusk: z.boolean(),
    fearRing: z.boolean(),
    outline: z.boolean(),
    shake: z.boolean(),
    baas: z.boolean(),
    lessMovement: z.boolean(),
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
