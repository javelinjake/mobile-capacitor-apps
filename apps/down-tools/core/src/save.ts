import type { Balance } from './config'
import type { DigState } from './state'
import { z } from 'zod'
import { MOST } from './config'
import { daveAt } from './dave'
import { SITES } from './depth'
import { findKind } from './finds'
import { CREW_IDS, GEAR_IDS, KIT_IDS, PERK_IDS } from './ids'
import { PLACES } from './places'
import { courseCount } from './power'
import { startCourse } from './settle'
import { newDig } from './state'

/** The newest save format this build writes. A save with a higher number came from a newer build. */
export const SAVE_SCHEMA = 1 as const

/** What went on while nobody was watching, kept until it has been seen, so a closed app shows it once and pays once. */
export interface AwayReport {
  ms: number
  /** Courses the hole was down when they left, and when they came back. */
  from: number
  to: number
  earned: number
  finds: string[]
  daves: number
}

/** Everything one device keeps. Settings (sound, vibration, quality) are kept apart from this. */
export interface GameSave {
  schema: typeof SAVE_SCHEMA
  /** UTC milliseconds up to which time has been dug: time away is measured from here and never dug twice. */
  settledUtcMs: number
  dig: DigState
  away: AwayReport | null
  /** One-off messages already shown, so none comes up twice. */
  told: string[]
}

/** A new game. What is buried where comes from the moment it starts. */
export function newSave(balance: Balance, nowUtcMs: number): GameSave {
  return { schema: SAVE_SCHEMA, settledUtcMs: nowUtcMs, dig: newDig(balance, nowUtcMs % 0x7FFFFFFF), away: null, told: [] }
}

const count = z.number().int().nonnegative().refine(Number.isSafeInteger, 'Expected a safe integer')
const amount = z.number().nonnegative().max(MOST)
const levels = <Id extends string>(ids: readonly Id[]) => z.strictObject(Object.fromEntries(ids.map(id => [id, count])) as Record<Id, typeof count>)

const digSchema = z.strictObject({
  seed: count,
  holes: count,
  site: count.max(SITES.length - 1),
  through: count,
  course: count,
  worn: amount,
  money: amount,
  earned: amount,
  gear: levels(GEAR_IDS),
  crew: levels(CREW_IDS),
  kit: z.array(z.enum(KIT_IDS)),
  dave: count,
  hurry: z.number().nonnegative(),
  deepest: count,
  shelf: z.record(z.string(), count),
  places: z.array(z.string()),
  knowHow: count,
  learned: count,
  perks: levels(PERK_IDS),
  taps: count,
  daves: count,
  elapsed: amount,
})

const saveSchema = z.strictObject({
  schema: z.literal(SAVE_SCHEMA),
  settledUtcMs: count,
  dig: digSchema,
  away: z.strictObject({ ms: amount, from: count, to: count, earned: amount, finds: z.array(z.string()), daves: count }).nullable(),
  told: z.array(z.string()),
})

/** Every rule a real game keeps. Returns the broken ones, empty when it is sound. */
export function digProblems(state: DigState, balance: Balance): string[] {
  const problems: string[] = []
  if (state.course > courseCount(state, balance))
    problems.push('deeper than the other side')
  if (state.deepest < state.course)
    problems.push('deeper than the deepest')
  if (state.hurry > balance.hurry.full)
    problems.push('hurry bar overfull')
  if (new Set(state.kit).size !== state.kit.length)
    problems.push('the same kit twice')
  if (state.knowHow > state.learned)
    problems.push('more know-how than was learned')
  if (PERK_IDS.some(id => state.perks[id] > balance.perks[id].cap))
    problems.push('a perk past its cap')
  if (Object.keys(state.shelf).some(id => !findKind(id)))
    problems.push('something unknown on the shelf')
  if (state.places.some(id => !PLACES.some(place => place.id === id)))
    problems.push('a place that does not exist')
  if (state.course < courseCount(state, balance) && daveAt(balance, state.dave, startCourse(state, balance)) < state.course)
    problems.push('Dave left behind')
  return problems
}

export type DecodeResult
  = | { ok: true, save: GameSave }
    | { ok: false, reason: 'future' }
    | { ok: false, reason: 'invalid', problems: string[] }

/** Reads a stored save and checks its shape and its sums. One from a newer build must never be replaced. */
export function decodeSave(raw: unknown, balance: Balance): DecodeResult {
  const schema = typeof raw === 'object' && raw !== null ? (raw as { schema?: unknown }).schema : undefined
  if (typeof schema !== 'number')
    return { ok: false, reason: 'invalid', problems: ['no format number'] }
  if (schema > SAVE_SCHEMA)
    return { ok: false, reason: 'future' }
  const parsed = saveSchema.safeParse(raw)
  if (!parsed.success)
    return { ok: false, reason: 'invalid', problems: parsed.error.issues.map(issue => `${issue.path.join('.')}: ${issue.message}`) }
  const problems = digProblems(parsed.data.dig, balance)
  return problems.length > 0 ? { ok: false, reason: 'invalid', problems } : { ok: true, save: parsed.data }
}
