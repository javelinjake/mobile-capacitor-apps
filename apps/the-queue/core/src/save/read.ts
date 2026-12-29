import type { RumourId } from '../content/rumours'
import type { UpgradeId } from '../content/upgrades'
import type { Save } from './save'
import { z } from 'zod'
import { LAST_PLACE } from '../content/places'
import { RUMOURS } from '../content/rumours'
import { UPGRADES } from '../content/upgrades'
import { FIRST_SETTINGS, SAVE_VERSION, STEPS } from './save'

const amount = z.number().nonnegative()
const rumour = z.enum(Object.keys(RUMOURS) as [RumourId, ...RumourId[]])
const upgrade = z.enum(UPGRADES.map(one => one.id) as [UpgradeId, ...UpgradeId[]])

const queue = z.object({
  people: z.number().positive(),
  money: amount,
  arrivals: z.number().positive(),
  takings: z.number().positive(),
  bought: z.array(upgrade),
  place: z.number().int().min(0).max(LAST_PLACE),
  rumours: z.array(rumour),
  played: amount,
  reached: z.array(amount).min(1),
  seen: z.number(),
  wanted: z.string().optional(),
})

const settings = z.object({
  biggerPeople: z.boolean(),
  plainNumbers: z.boolean(),
  sound: z.boolean(),
  reminder: z.boolean(),
  lessMovement: z.boolean().nullable(),
  buttonsLeft: z.boolean(),
  counts: z.boolean(),
})

const saveShape = z.object({
  version: z.literal(SAVE_VERSION),
  step: z.enum(STEPS),
  queue,
  said: z.array(z.number().int().nonnegative()),
  away: z.object({ seconds: amount, people: z.number(), money: z.number(), onDoorstep: z.boolean() }).nullable(),
  draft: z.string(),
  walked: z.number().min(0).max(1),
  ticket: z.object({ wanted: z.string(), waited: amount, rumours: z.array(rumour) }).nullable(),
  paid: z.boolean(),
  offered: z.boolean(),
  startedAt: z.number(),
  settings,
})

export type ReadSave = { ok: true, value: Save } | { ok: false, reason: 'future' | 'invalid', detail?: string }

/**
 * Checks a save read back from the phone. A setting it has never heard of is left at how it starts, so a save from
 * before a setting existed still opens. When the format changes, turn the old one into the new one here, first.
 */
export function readSave(raw: unknown): ReadSave {
  const version = (raw as { version?: unknown } | null)?.version
  if (typeof version === 'number' && version > SAVE_VERSION)
    return { ok: false, reason: 'future' }
  const old = raw as Partial<Save> | null
  const read = saveShape.safeParse(old && typeof old === 'object' ? { ...old, settings: { ...FIRST_SETTINGS, ...old.settings } } : old)
  return read.success ? { ok: true, value: read.data as Save } : { ok: false, reason: 'invalid', detail: read.error.issues[0]?.path.join('.') }
}
