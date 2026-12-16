import type { Balance, ProjectId } from './balance'
import type { EconomyState } from './state'
import { z } from 'zod'
import { PROJECT_IDS, UPGRADE_IDS } from './balance'
import { gateLaps } from './settle'
import { newEconomy, targetField } from './state'

/** The newest save format this build writes. A save with a higher number came from a newer build. */
export const SAVE_SCHEMA = 1 as const
/** Saves larger than this are refused before parsing. */
export const MAX_SAVE_BYTES = 256 * 1024

/** What the player was paid while away, kept until they have seen it, so a killed app shows it once and pays once. */
export interface ReturnSummary {
  awayMs: number
  laps: number
  credits: number
  /** Rooms and modules opened while away, in order. */
  gates: string[]
}

/** Everything one device keeps for a profile. Device settings (vibration, quality) are kept apart from this. */
export interface GameSave {
  schema: typeof SAVE_SCHEMA
  balanceVersion: number
  /** UTC milliseconds up to which time has been paid: time away is measured from here and never paid twice. */
  settledUtcMs: number
  economy: EconomyState
  pendingSummary: ReturnSummary | null
  /** One-off captions already shown, so they are not shown again. */
  seen: string[]
}

export function newSave(balance: Balance, nowUtcMs: number): GameSave {
  return { schema: SAVE_SCHEMA, balanceVersion: balance.version, settledUtcMs: nowUtcMs, economy: newEconomy(balance), pendingSummary: null, seen: [] }
}

const int = z.number().int().nonnegative().refine(Number.isSafeInteger, 'Expected a safe integer')
const signedInt = z.number().int().refine(Number.isSafeInteger, 'Expected a safe integer')

const economySchema = z.strictObject({
  schema: z.literal(1),
  moves: int,
  earned: int,
  bank: int,
  research: z.strictObject({ launch: int, draft: int, sponsor_plus: int }),
  lifetime: z.strictObject({ laps: int, credits: int }),
  run: z.strictObject({
    laps: int,
    coins: int,
    gross: int,
    stage: int,
    phase: z.array(signedInt),
    slotLaps: z.array(int),
    elapsed: int,
    level: z.strictObject({ motor: int, sponsor: int, track: int }),
  }),
})

const saveSchema = z.strictObject({
  schema: z.literal(SAVE_SCHEMA),
  balanceVersion: int,
  settledUtcMs: int,
  economy: economySchema,
  pendingSummary: z.strictObject({ awayMs: int, laps: int, credits: int, gates: z.array(z.string().max(40)).max(20) }).nullable(),
  seen: z.array(z.string().min(1).max(40)).max(64),
})

/** Blueprints spent to reach a project's rank: each rank cost the base plus the ranks before it. */
function projectSpend(balance: Balance, id: ProjectId, rank: number): number {
  return rank * balance.research[id].base + rank * (rank - 1) / 2
}

/** Every rule a valid economy keeps. Returns the broken ones, empty when it is valid. */
export function economyProblems(state: EconomyState, balance: Balance): string[] {
  const problems: string[] = []
  const { run } = state
  const slots = run.phase.length
  if (slots < 1 || slots > balance.maxField)
    problems.push(`field of ${slots} cars`)
  if (run.slotLaps.length !== slots)
    problems.push('a lap count for each car')
  if (run.stage >= balance.gates.length)
    problems.push('unknown gate')
  for (const phase of run.phase) {
    if (phase >= balance.lapWork || phase < -balance.pitStagger * (balance.maxField - 1))
      problems.push(`car progress ${phase}`)
  }
  for (const id of UPGRADE_IDS) {
    if (run.level[id] > balance.upgrades[id].cap)
      problems.push(`${id} above its cap`)
  }
  for (const id of PROJECT_IDS) {
    if (state.research[id] > balance.research[id].cap)
      problems.push(`${id} above its cap`)
  }
  if (run.coins > run.gross)
    problems.push('more credits than earned')
  if (state.bank > state.earned)
    problems.push('more blueprints than earned')
  const spent = PROJECT_IDS.reduce((sum, id) => sum + projectSpend(balance, id, state.research[id]), 0)
  if (state.earned - state.bank !== spent)
    problems.push('blueprints spent do not match research')
  if (run.slotLaps.reduce((sum, laps) => sum + laps, 0) !== run.laps)
    problems.push('car laps do not add up to team laps')
  if (run.laps > state.lifetime.laps || run.gross > state.lifetime.credits)
    problems.push('run beyond lifetime')
  if (problems.length > 0)
    return problems
  if (run.laps < gateLaps(state, balance, run.stage))
    problems.push('gate not reached')
  if (run.stage + 1 < balance.gates.length && run.laps >= gateLaps(state, balance, run.stage + 1))
    problems.push('gate passed but not opened')
  if (slots !== targetField(state, balance))
    problems.push('field size does not match the gate')
  return problems
}

export type Migration = (save: Record<string, unknown>) => Record<string, unknown>

/**
 * Each format's step to the next, keyed by the format it reads. Empty while format 1 is the only one: a change to the
 * save adds a step here, a test that reads a fixture of the old format, and raises `SAVE_SCHEMA`.
 */
export const MIGRATIONS: Readonly<Record<number, Migration>> = {}

export type DecodeRefusal = { ok: false, reason: 'future', schema: number } | { ok: false, reason: 'invalid', problems: string[] }
export type DecodeResult = { ok: true, save: GameSave, migrated: boolean } | DecodeRefusal

/** Runs `raw` forward through `migrations` to `current`. Exported for testing the chain itself. */
export function migrate(raw: unknown, migrations: Readonly<Record<number, Migration>>, current: number): DecodeRefusal | { ok: true, value: Record<string, unknown>, migrated: boolean } {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw))
    return { ok: false, reason: 'invalid', problems: ['not an object'] }
  let value = raw as Record<string, unknown>
  const start = value.schema
  if (typeof start !== 'number' || !Number.isInteger(start) || start < 1)
    return { ok: false, reason: 'invalid', problems: ['no format number'] }
  if (start > current)
    return { ok: false, reason: 'future', schema: start }
  for (let schema = start; schema < current; schema++) {
    const step = migrations[schema]
    if (!step)
      return { ok: false, reason: 'invalid', problems: [`no step from format ${schema}`] }
    value = step(value)
  }
  return { ok: true, value, migrated: start !== current }
}

/**
 * Reads a stored save: migrates it to the current format, then checks its shape and every economy rule. A save from a
 * newer build is reported as `future` and must never be replaced. A save made with another balance version is invalid
 * until a migration converts it.
 */
export function decodeSave(raw: unknown, balance: Balance): DecodeResult {
  const migrated = migrate(raw, MIGRATIONS, SAVE_SCHEMA)
  if (!migrated.ok)
    return migrated
  const parsed = saveSchema.safeParse(migrated.value)
  if (!parsed.success)
    return { ok: false, reason: 'invalid', problems: parsed.error.issues.map(issue => `${issue.path.join('.')}: ${issue.message}`) }
  const save = parsed.data as GameSave
  if (save.balanceVersion !== balance.version)
    return { ok: false, reason: 'invalid', problems: [`made with balance ${save.balanceVersion}`] }
  const problems = economyProblems(save.economy, balance)
  if (problems.length > 0)
    return { ok: false, reason: 'invalid', problems }
  return { ok: true, save, migrated: migrated.migrated }
}

/** Reads the save from its stored text, refusing text above `MAX_SAVE_BYTES` before parsing it. */
export function decodeSaveText(text: string, balance: Balance): DecodeResult {
  if (text.length * 3 > MAX_SAVE_BYTES && new TextEncoder().encode(text).length > MAX_SAVE_BYTES)
    return { ok: false, reason: 'invalid', problems: ['too large'] }
  let raw: unknown
  try {
    raw = JSON.parse(text)
  }
  catch {
    return { ok: false, reason: 'invalid', problems: ['not JSON'] }
  }
  return decodeSave(raw, balance)
}
