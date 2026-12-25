import type { FounderId } from '../family/founders'
import type { Save } from './save'
import { z } from 'zod'
import { isFounderId } from '../family/founders'
import { bakesSchema, jarSchema, lookSchema, townSchema } from './record'
import { SAVE_VERSION } from './save'

const count = z.number().int().nonnegative()

const starter = jarSchema.extend({
  id: z.string().min(1),
  name: z.string(),
  parent: z.string().nullable(),
  born: count,
  town: townSchema.optional(),
})

const save = z.object({
  version: z.literal(SAVE_VERSION),
  starter: starter.nullable(),
  roots: z.object({ founder: z.custom<FounderId>(isFounderId), generation: count }).nullable(),
  look: lookSchema,
  bakes: bakesSchema,
  feeds: count,
  lastFedAt: count,
  ownsJars: z.boolean(),
  reported: z.array(z.string()),
  settings: z.object({
    reminders: z.enum(['ask', 'on', 'off']),
    sound: z.boolean(),
    lessMovement: z.boolean(),
    shareCounts: z.boolean(),
  }),
})

export type DecodedSave = { ok: true, value: Save } | { ok: false, reason: 'future' | 'invalid', detail: string }

/** Reads a stored save. One from a newer build is reported as `future`, so it is never written over. */
export function decodeSave(raw: unknown): DecodedSave {
  const version = typeof raw === 'object' && raw !== null && 'version' in raw ? raw.version : undefined
  if (typeof version === 'number' && version > SAVE_VERSION)
    return { ok: false, reason: 'future', detail: `format ${version}` }
  const parsed = save.safeParse(raw)
  if (!parsed.success)
    return { ok: false, reason: 'invalid', detail: parsed.error.issues.map(issue => `${issue.path.join('.')}: ${issue.message}`).join('; ') }
  return { ok: true, value: parsed.data }
}
