import type { Save } from '../types'
// The small build of zod. This is the only thing the game needs it for, and the full one is 25 KB more to download.
import * as z from 'zod/mini'
import { ENDING_IDS, isEndingId } from '../content/endings'
import { isFactId } from '../content/facts'
import { isRegularId, REGULAR_IDS } from '../content/regulars'
import { newSave } from './new-save'

export const SAVE_VERSION = 1

export type Decoded = { ok: true, save: Save } | { ok: false, reason: 'future' | 'invalid', detail?: string }

type RawSave = Record<string, unknown>

/**
 * One small function for each time the save changed shape: `UPGRADES[1]` turns a version 1 save into version 2. Add to
 * it, and never change an old one.
 */
const UPGRADES: Record<number, (save: RawSave) => RawSave> = {}

/** A list that forgets anything this version has never heard of, rather than refusing the whole save. */
function knownOnly<T extends string>(isKnown: (value: unknown) => value is T) {
  return z.pipe(z.array(z.unknown()), z.transform(values => values.filter(isKnown)))
}

const count = z.int().check(z.nonnegative())
const meters = z.object({ residents: count, budget: count, echo: count, ducks: count })
const side = z.enum(['yes', 'no'])

const term = z.object({
  number: count,
  seed: count,
  count,
  meters,
  facts: knownOnly(isFactId),
  due: z.array(z.object({ motion: z.string(), month: count })),
  decisions: z.array(z.object({ motion: z.string(), regular: z.enum(REGULAR_IDS), side, after: meters })),
  current: z.string(),
  showing: z.enum(['motion', 'minutes', 'echo']),
  ending: z.optional(z.enum(ENDING_IDS)),
  endingIsNew: z.optional(z.boolean()),
})

const settings = z.object({
  buttonsOnly: z.boolean(),
  largePrint: z.boolean(),
  lessMovement: z.nullable(z.boolean()),
  showChanges: z.boolean(),
  sound: z.boolean(),
  shareCounts: z.nullable(z.boolean()),
})

const save = z.object({
  version: z.literal(SAVE_VERSION),
  bought: z.boolean(),
  freeTermUsed: z.boolean(),
  termsPlayed: count,
  bestMonths: count,
  endings: knownOnly(isEndingId),
  regularsMet: knownOnly(isRegularId),
  byLaws: knownOnly(isFactId),
  lastSeen: z.record(z.string(), count),
  // A setting added since the save was written starts at its usual value.
  settings: z.pipe(z.transform(value => ({ ...newSave().settings, ...(value as object | undefined) })), settings),
  launches: count,
  // A term that can’t be read is lost, but everything found before it is kept.
  term: z.catch(z.optional(term), undefined),
})

function versionOf(raw: unknown): number | undefined {
  if (typeof raw !== 'object' || raw === null || !('version' in raw))
    return undefined
  return typeof raw.version === 'number' ? raw.version : undefined
}

function upgrade(raw: RawSave, version: number): RawSave {
  let upgraded = raw
  for (let from = version; from < SAVE_VERSION; from++)
    upgraded = UPGRADES[from](upgraded)
  return upgraded
}

/** Reads a save of any version. One written by a newer build is left alone, so an update can still open it. */
export function decodeSave(raw: unknown): Decoded {
  const version = versionOf(raw)
  if (version === undefined || version < 1)
    return { ok: false, reason: 'invalid', detail: 'no version' }
  if (version > SAVE_VERSION)
    return { ok: false, reason: 'future' }

  const read = save.safeParse(upgrade(raw as RawSave, version))
  if (!read.success)
    return { ok: false, reason: 'invalid', detail: z.prettifyError(read.error) }
  return { ok: true, save: read.data }
}
