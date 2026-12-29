import type { FieldIndex, Weekend } from './state'
import { hashSeed } from '@ld/utils/random/rng'
import { FIELDS } from './config'
import { canHire, isOver, starsOf, startWeekend } from './day'
import { packWeekend, readWeekend } from './save'

export const LESSONS = ['sign', 'pull', 'tractor', 'slide', 'heap'] as const
export type Lesson = typeof LESSONS[number]

/** Everything that outlives a weekend. Plain data, replaced and never changed. */
export interface Career {
  seed: number
  /** Weekends started. With the seed, it decides the next one. */
  weekends: number
  /** Fields you can use. Hiring one is for good. */
  fields: FieldIndex[]
  /** The most stars ever had on each field, or -1 if no weekend there has been finished. */
  best: [number, number, number]
  /** Every band ever booked, by index into BANDS. */
  bands: number[]
  /** What you have worked out how to do, so nothing is explained twice. */
  learned: Lesson[]
  /** How the last weekend finished: what a new field is hired with. */
  last: { field: FieldIndex, stars: number, money: number } | null
}

export const newCareer = (seed: number): Career => ({ seed, weekends: 0, fields: [0], best: [-1, -1, -1], bands: [], learned: [], last: null })

/** Opens a new weekend on a field that is yours. Every weekend starts with the same money, wherever it is. */
export function goTo(career: Career, field: FieldIndex): { career: Career, weekend: Weekend } | null {
  if (!career.fields.includes(field))
    return null
  const weekends = career.weekends + 1
  return { career: { ...career, weekends }, weekend: startWeekend({ seed: hashSeed(career.seed, 'weekend', weekends), field }) }
}

/** Writes down who played. */
export function bookedIn(career: Career, bill: readonly number[]): Career {
  const bands = [...new Set([...career.bands, ...bill])].sort((a, b) => a - b)
  return bands.length === career.bands.length ? career : { ...career, bands }
}

export function learn(career: Career, lesson: Lesson): Career {
  return career.learned.includes(lesson) ? career : { ...career, learned: [...career.learned, lesson] }
}

/** Sunday night: the stars and what is left in the tin go down on paper. */
export function finishWeekend(career: Career, w: Weekend): Career {
  if (!isOver(w))
    return career
  const stars = starsOf(w)
  const best = career.best.map((most, field) => field === w.field ? Math.max(most, stars) : most) as Career['best']
  return { ...career, best, last: { field: w.field, stars, money: w.money } }
}

/** What stands between you and a field: 'yours', nothing at all, or what the last weekend was short of. */
export function hiring(career: Career, field: FieldIndex): 'yours' | 'yes' | 'stars' | 'money' {
  if (career.fields.includes(field))
    return 'yours'
  return career.last ? canHire(field, career.last.stars, career.last.money) : 'stars'
}

/** Hires a field with what the last weekend made. */
export function hireField(career: Career, field: FieldIndex): Career | null {
  if (hiring(career, field) !== 'yes')
    return null
  return { ...career, fields: [...career.fields, field].sort((a, b) => a - b), last: { ...career.last!, money: career.last!.money - FIELDS[field].price } }
}

export interface Save {
  career: Career
  /** The weekend being played, or null between them. */
  weekend: Weekend | null
}

const VERSION = 1

export function packSave({ career, weekend }: Save): unknown {
  return { version: VERSION, career, weekend: weekend ? packWeekend(weekend) : null }
}

const isCount = (value: unknown): value is number => Number.isSafeInteger(value) && (value as number) >= 0
const isField = (value: unknown): value is FieldIndex => value === 0 || value === 1 || value === 2
const isListOf = (value: unknown, check: (one: unknown) => boolean): value is never[] => Array.isArray(value) && value.every(check)

function readCareer(raw: unknown): Career | null {
  if (typeof raw !== 'object' || raw === null)
    return null
  const { seed, weekends, fields, best, bands, learned, last } = raw as Partial<Career>
  const goodLast = last === null || (typeof last === 'object' && isField(last.field) && isCount(last.stars) && Number.isFinite(last.money))
  if (!isCount(seed) || !isCount(weekends) || !isListOf(fields, isField) || !(fields as number[]).includes(0) || !goodLast)
    return null
  if (!isListOf(best, value => Number.isInteger(value)) || (best as number[]).length !== 3 || !isListOf(bands, isCount) || !isListOf(learned, one => LESSONS.includes(one as Lesson)))
    return null
  return { seed, weekends, fields, best: best as unknown as Career['best'], bands, learned, last: last ?? null }
}

/** Reads a save back. A weekend that no longer makes sense is dropped, and everything won is kept. */
export function readSave(raw: unknown): { ok: true, save: Save } | { ok: false, reason: 'future' | 'invalid' } {
  if (typeof raw !== 'object' || raw === null || typeof (raw as { version?: unknown }).version !== 'number')
    return { ok: false, reason: 'invalid' }
  const { version, career: rawCareer, weekend } = raw as { version: number, career: unknown, weekend: unknown }
  if (version > VERSION)
    return { ok: false, reason: 'future' }
  const career = readCareer(rawCareer)
  if (!career)
    return { ok: false, reason: 'invalid' }
  return { ok: true, save: { career, weekend: typeof weekend === 'string' ? readWeekend(weekend) : null } }
}
