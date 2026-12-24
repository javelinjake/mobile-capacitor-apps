import type { Balance } from './balance'
import type { EconomyState } from './state'
import { z } from 'zod'
import { raceIdSchema, UPGRADE_IDS } from './balance'
import { SETUP_IDS } from './career'
import { blueprintsFor } from './moving'
import { rulesFor } from './perks'
import { FIRST_LOOK, newEconomy } from './state'
import { COUNT_IDS, JOB_KINDS } from './tour/config'
import { PART_IDS } from './tour/parts'
import { placeOf } from './tour/place'
import { tourProblems } from './tour/problems'
import { newTour } from './tour/state'

/** The newest save format this build writes. A save with a higher number came from a newer build. */
export const SAVE_SCHEMA = 4 as const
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
  /** The end of the season has been shown: it comes up by itself once. */
  seasonSeen: boolean
  /** Years of the tour whose end has been shown, the same way. */
  yearsSeen: number
}

/** A new game. Its seed comes from the moment it starts. */
export function newSave(balance: Balance, nowUtcMs: number): GameSave {
  return { schema: SAVE_SCHEMA, balanceVersion: balance.version, settledUtcMs: nowUtcMs, economy: newEconomy(balance, nowUtcMs % 0x7FFFFFFF), pendingSummary: null, seasonSeen: false, yearsSeen: 0 }
}

const int = z.number().int().nonnegative().refine(Number.isSafeInteger, 'Expected a safe integer')

const tourSchema = z.strictObject({
  house: int,
  golds: z.array(int),
  cogs: int,
  parts: z.partialRecord(z.enum(PART_IDS), int),
  fitted: z.array(z.enum(PART_IDS)),
  counts: z.strictObject(Object.fromEntries(COUNT_IDS.map(id => [id, int]))),
  jobs: z.strictObject({
    open: z.array(z.strictObject({ serial: int, kind: z.enum(JOB_KINDS), size: z.literal([0, 1, 2]), from: int })),
    serial: int,
    at: z.number().int().refine(Number.isSafeInteger, 'Expected a safe integer'),
  }),
})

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
  medals: z.partialRecord(raceIdSchema, z.literal([1, 2, 3])),
  plans: z.partialRecord(raceIdSchema, z.strictObject({ setup: z.enum(SETUP_IDS), option: z.string().nullable() })),
  races: int,
  blueprints: int,
  moves: int,
  crewShare: int,
  look: z.strictObject({ paint: z.string(), body: z.string() }),
  tour: tourSchema,
})

const saveSchema = z.strictObject({
  schema: z.literal(SAVE_SCHEMA),
  balanceVersion: int,
  settledUtcMs: int,
  economy: economySchema,
  pendingSummary: z.strictObject({ awayMs: int, laps: int, credits: int }).nullable(),
  seasonSeen: z.boolean(),
  yearsSeen: int,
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
  const { turbo } = rulesFor(state, balance)
  if (state.turbo.charge >= turbo.taps || state.turbo.leftMs > turbo.ms)
    problems.push('turbo out of range')
  if (state.battery.at + balance.battery.staysMs <= state.elapsed)
    problems.push('battery overdue')
  if (state.blueprints > blueprintsFor(balance, state.laps))
    problems.push('more blueprints than laps')
  if (!balance.crewShares.includes(state.crewShare))
    problems.push('unknown crew share')
  problems.push(...tourProblems(state))
  return problems
}

export type Migration = (save: Record<string, unknown>) => Record<string, unknown>

/** A new game as format 2 wrote it. */
const NEW_IN_FORMAT_2 = {
  schema: 2,
  balanceVersion: 2,
  settledUtcMs: 0,
  economy: {
    seed: 0,
    coins: 0,
    gross: 0,
    laps: 0,
    taps: 0,
    elapsed: 0,
    track: 0,
    phase: [0],
    level: { motor: 0, tap: 0, car: 0, sponsor: 0 },
    turbo: { charge: 0, leftMs: 0 },
    battery: { serial: 0, at: 70_000 },
  },
  pendingSummary: null,
}

/**
 * Each format's step to the next, keyed by the format it reads.
 *
 * Format 1 was the first playtest build, whose rules had nothing in common with these (no taps, cars that came by
 * themselves): a save from it starts a new game. `settledUtcMs` of 0 means "starts now", so the new game is not paid
 * for the time since.
 *
 * Format 2 was the four bedroom circuits, with no races. Everything in it means the same in format 3, which adds the
 * season: the player carries on exactly where they were, with no medals yet.
 *
 * Format 3 was the season alone. Format 4 adds the tour, not started yet: nothing else changed.
 */
export const MIGRATIONS: Readonly<Record<number, Migration>> = {
  1: () => structuredClone(NEW_IN_FORMAT_2),
  2: save => ({
    ...save,
    schema: 3,
    // Balance 3 left every price and payment of balance 2 as it was.
    balanceVersion: save.balanceVersion === 2 ? 3 : save.balanceVersion,
    seasonSeen: false,
    economy: { ...save.economy as object, medals: {}, plans: {}, races: 0, blueprints: 0, moves: 0, crewShare: 0, look: { ...FIRST_LOOK } },
  }),
  3: save => ({ ...save, schema: 4, yearsSeen: 0, economy: { ...save.economy as object, tour: newTour() } }),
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
 * until a migration converts it. `balance` is the first house's: a house on tour has its own, worked out from it.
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
  const problems = economyProblems(save.economy, save.economy.tour.house > 0 ? placeOf(save.economy).balance : balance)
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
