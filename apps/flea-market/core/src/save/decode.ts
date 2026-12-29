import type { SealedDay } from '../day/sealed'
import type { ThingKey } from '../goods/things'
import type { PersonId } from '../people/types'
import type { Save } from './save'
import { z } from 'zod'
import { seal } from '../day/sealed'
import { JOBS } from '../goods/jobs'
import { keyOf, LINES, THINGS } from '../goods/things'
import { STALL } from '../numbers'
import { LINES_OF } from '../people/lines'
import { isPersonId, PEOPLE } from '../people/people'
import { SAVE_VERSION } from './save'
import { boardSchema, facingSchema, moveListSchema, thingSchema } from './schemas'

const count = z.number().int().nonnegative()
const money = z.number().nonnegative()
const line = z.number().int().min(0).max(LINES.length - 1)

const KEYS = new Set<string>(THINGS.map(keyOf))
const thingKey = z.custom<ThingKey>(value => typeof value === 'string' && KEYS.has(value))
const personId = z.custom<PersonId>(value => typeof value === 'string' && isPersonId(value))

const customer = z.object({
  id: count,
  who: personId,
  wants: thingSchema,
  usual: money,
  top: money,
  offer: money,
  firstOffer: money,
  patience: z.number().int(),
  goesLeft: z.number().int(),
  asked: z.array(money),
  opener: count,
}).refine(({ who, opener }) => opener < LINES_OF[who].first.length)

const day = z.object({
  number: count.min(1),
  seed: z.number().int(),
  drawn: count,
  hall: z.object({
    spaces: count.max(STALL.spaces),
    people: count,
    lines: count.min(1).max(LINES.length),
    wait: count,
    patience: count,
    better: z.number(),
    van: count,
    isPosh: z.boolean(),
  }),
  favoured: z.array(line).nullable(),
  van: count,
  board: boardSchema,
  here: z.array(customer.nullable()).length(STALL.places),
  people: z.array(personId),
  arrived: count,
  sold: z.array(z.object({ who: personId, thing: thingSchema, price: money, usual: money, isFirstOffer: z.boolean() })),
  takings: money,
  walked: count,
  moves: count,
  nextId: count,
}).refine(({ board, hall }) => board.length === hall.spaces).transform((value): SealedDay => seal(value))

const perPerson = z.partialRecord(z.enum(PEOPLE.map(person => person.id)), money)
const perThing = <T extends z.ZodType>(value: T) => z.partialRecord(z.templateLiteral([z.enum(LINES.map(each => each.id)), '-', z.number()]), value)

const save = z.object({
  version: z.literal(SAVE_VERSION),
  game: count,
  day: count.min(1),
  pot: money,
  jobsDone: count.max(JOBS.length),
  board: boardSchema,
  today: day.nullable(),
  facing: facingSchema.nullable(),
  night: z.object({
    day: count,
    sales: count,
    walked: count,
    best: z.object({ who: personId, thing: thingKey, price: money }).nullable(),
    takings: money,
  }).nullable(),
  openedOn: count.nullable(),
  found: z.array(thingKey),
  hasMade: z.boolean(),
  soldTo: perPerson,
  mostPaid: perPerson,
  soldOf: perThing(count),
  best: perThing(z.object({ price: money, who: personId })),
  fairs: z.record(z.string(), z.object({ moves: moveListSchema, facing: facingSchema.nullable(), isPackedUp: z.boolean() })),
  freeFair: z.string().nullable(),
  unlocked: z.boolean(),
  offered: z.boolean(),
  name: z.string(),
  settings: z.object({
    voices: z.boolean(),
    sounds: z.boolean(),
    music: z.boolean(),
    names: z.boolean(),
    nobodyLeaves: z.boolean(),
    buttons: z.boolean(),
    wouldHavePaid: z.boolean(),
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
