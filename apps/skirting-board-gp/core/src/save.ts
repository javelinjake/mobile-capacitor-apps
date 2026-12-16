import type { Balance } from './balance'
import type { EconomyState } from './state'
import { z } from 'zod'
import { DEFAULT_BALANCE, UPGRADE_IDS } from './balance'
import { newEconomy } from './state'

/** The newest save format this build writes. A save with a higher number came from a newer build. */
export const SAVE_SCHEMA = 2 as const
/** Saves larger than this are refused before parsing. */
export const MAX_SAVE_BYTES = 256 * 1024

/** What the player was paid while away, kept until they have seen it, so a killed app shows it once and pays once. */
export interface ReturnSummary {
  awayMs: number
  laps: number
  credits: number
}

/** Everything one device keeps for a profile. Device settings (vibration, quality) are kept apart from this. */
export interface GameSave {
  schema: typeof SAVE_SCHEMA
  balanceVersion: number
  /** UTC milliseconds up to which time has been paid: time away is measured from here and never paid twice. */
  settledUtcMs: number
  economy: EconomyState
  pendingSummary: ReturnSummary | null
}

/** A new game. Its seed comes from the moment it starts. */
export function newSave(balance: Balance, nowUtcMs: number): GameSave {
  return { schema: SAVE_SCHEMA, balanceVersion: balance.version, settledUtcMs: nowUtcMs, economy: newEconomy(balance, nowUtcMs % 0x7FFFFFFF), pendingSummary: null }
}

const int = z.number().int().nonnegative().refine(Number.isSafeInteger, 'Expected a safe integer')

const economySchema = z.strictObject({
  seed: int,
  coins: int,
  gross: int,
  laps: int,
  taps: int,
  elapsed: int,
  track: int,
  phase: z.array(int),
  level: z.strictObject({ motor: int, tap: int, car: int, sponsor: int }),
  turbo: z.strictObject({ charge: int, leftMs: int }),
  battery: z.strictObject({ serial: int, at: int }),
})

const saveSchema = z.strictObject({
  schema: z.literal(SAVE_SCHEMA),
  balanceVersion: int,
  settledUtcMs: int,
  economy: economySchema,
  pendingSummary: z.strictObject({ awayMs: int, laps: int, credits: int }).nullable(),
})

/** Every rule a valid economy keeps. Returns the broken ones, empty when it is valid. */
export function economyProblems(state: EconomyState, balance: Balance): string[] {
  const problems: string[] = []
  const track = balance.tracks[state.track]
  if (!track)
    return ['unknown track']
  if (state.phase.length !== 1 + state.level.car || state.phase.length > track.cars)
    problems.push(`${state.phase.length} cars`)
  if (state.phase.some(phase => phase >= balance.lapWork))
    problems.push('car progress past the line')
  for (const id of UPGRADE_IDS) {
    if (state.level[id] > balance.upgrades[id].cap)
      problems.push(`${id} above its cap`)
  }
  if (state.coins > state.gross)
    problems.push('more coins than earned')
  if (state.turbo.charge >= balance.turbo.taps || state.turbo.leftMs > balance.turbo.ms)
    problems.push('turbo out of range')
  if (state.battery.at + balance.battery.staysMs <= state.elapsed)
    problems.push('battery overdue')
  return problems
}

export type Migration = (save: Record<string, unknown>) => Record<string, unknown>

/**
 * Each format's step to the next, keyed by the format it reads. Format 1 was the first playtest build, whose rules had
 * nothing in common with these (no taps, cars that came by themselves): a save from it starts a new game. `settledUtcMs`
 * of 0 means "starts now", so the new game is not paid for the time since.
 */
export const MIGRATIONS: Readonly<Record<number, Migration>> = {
  1: () => ({ ...newSave(DEFAULT_BALANCE, 0) }),
}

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
