import type { BakeCounts } from '../bakes/bakes'
import type { LookId } from '../jars/jars'
import type { Jar } from '../starter/types'
import { isDayKey } from '@ld/utils/date/local-time'
import { z } from 'zod'
import { isLookId } from '../jars/jars'
import { FEED, FEEDS_TO_FORGIVE } from '../numbers'
import { isTownId } from '../towns/towns'

/**
 * Everything about a jar that only the phone decides: how he was fed, what he wears and what has been baked. It is sent
 * to the server whole after each change, so the family can see him and a new phone can have him back. His name is not in
 * it: names go through a check of their own.
 */
export interface JarRecord {
  jar: Jar
  /** When he was really last fed, whatever "Slow him down" has done to `fedAt`. */
  lastFedAt: number
  feeds: number
  bakes: BakeCounts
  look: LookId
  town: string | null
}

const count = z.number().int().nonnegative().max(1_000_000)
/** After 2001 and before 2286, so a number that isn't a time is caught. */
const moment = z.number().int().min(1e12).max(1e13)
const sliderStep = z.number().int().min(0).max(FEED.mostSteps)

export const jarSchema = z.object({
  flour: sliderStep,
  water: sliderStep,
  fedAt: moment,
  fedOn: z.string().refine(isDayKey),
  fridgeSince: moment.optional(),
  slow: z.boolean(),
  feedsOwed: count.max(FEEDS_TO_FORGIVE),
  halfTaken: z.boolean(),
  wetDays: count,
})

export const bakesSchema = z.object({ pancakes: count, loaf: count, pizza: count, focaccia: count, crumpets: count })
export const lookSchema = z.custom<LookId>(isLookId)
export const townSchema = z.custom<string>(isTownId)

const recordSchema = z.object({
  jar: jarSchema,
  lastFedAt: moment,
  feeds: count,
  bakes: bakesSchema,
  look: lookSchema,
  town: townSchema.nullable(),
})

/** Reads a jar that came from somewhere else, or null if it isn't one. */
export function readRecord(raw: unknown): JarRecord | null {
  const read = recordSchema.safeParse(raw)
  return read.success ? read.data : null
}
