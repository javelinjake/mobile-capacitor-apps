import type { CarDocument } from './types'
import { CAR_SCHEMA_VERSION, CarDocumentSchema } from './types'

/**
 * Saved cars are versioned from the first release. A car saved by an older version goes through each step in order,
 * one version at a time, and is then checked against the current schema. The caller keeps the untouched original until
 * the migrated car has been saved, so a failed migration loses nothing.
 */
type Raw = Record<string, unknown>

/** What the caller knows about where a save came from. */
export interface MigrationContext {
  /**
   * The id the car is stored under. It wins over whatever the old save says, so the migrated car is written back to
   * the same place and saving it again replaces it rather than adding a second car.
   */
  carId?: string
}

interface Migration {
  from: number
  to: number
  /** What this step changes, for the handover and for anyone reading a backup. */
  note: string
  run: (raw: Raw, context: MigrationContext) => Raw
}

/**
 * Version 0 is the foundation prototype's save: parts listed as `parts` with a `type`, a flat `at` position and a turn
 * count, and no connections, wheel groups or stored forward direction. The step rebuilds the V1 shape from it.
 */
const v0ToV1: Migration = {
  from: 0,
  to: 1,
  note: 'Foundation prototype: parts become instances, forward is stored (default +z), connections and wheel groups start empty and are re-derived on load.',
  run: (raw, context) => {
    const parts = Array.isArray(raw.parts) ? (raw.parts as Raw[]) : []
    const now = typeof raw.updatedAt === 'number' ? raw.updatedAt : 0
    const carId = String(context.carId ?? raw.id ?? raw.carId ?? 'car_migrated')
    return {
      schemaVersion: 1,
      carId,
      // Snapshots and pictures are keyed by revision, so two migrated cars must never share one.
      revisionId: String(raw.revisionId ?? `rev_${carId}`),
      parentRevisionId: null,
      name: String(raw.name ?? 'My car'),
      createdAt: typeof raw.createdAt === 'number' ? raw.createdAt : now,
      updatedAt: now,
      forward: [0, 1],
      rootInstanceId: parts.length > 0 ? String(parts[0]!.id) : null,
      instances: parts.map(part => ({
        id: String(part.id),
        defId: String(part.type),
        defVersion: 1,
        pos: Array.isArray(part.at) ? part.at : [0, 0, 0],
        yaw: typeof part.turns === 'number' ? ((part.turns % 4) + 4) % 4 : 0,
        colour: typeof part.colour === 'string' ? part.colour : 'orange',
        config: {},
      })),
      connections: [],
      wheelGroups: [],
      uiPreferences: {},
      thumbnailId: null,
      starterId: null,
    }
  },
}

export const MIGRATIONS: readonly Migration[] = [v0ToV1]

export type MigrationResult
  = | { ok: true, car: CarDocument, migrated: boolean, from: number }
    | { ok: false, reason: 'newer' | 'unreadable', version: number | null }

export function versionOf(raw: unknown): number | null {
  if (typeof raw !== 'object' || raw === null)
    return null
  const version = (raw as Raw).schemaVersion
  // A car with no version at all is a prototype save.
  return typeof version === 'number' ? version : (raw as Raw).parts ? 0 : null
}

export function migrateCar(raw: unknown, context: MigrationContext = {}): MigrationResult {
  const start = versionOf(raw)
  if (start === null)
    return { ok: false, reason: 'unreadable', version: null }
  if (start > CAR_SCHEMA_VERSION)
    return { ok: false, reason: 'newer', version: start }
  let current = raw as Raw
  let version = start
  while (version < CAR_SCHEMA_VERSION) {
    const step = MIGRATIONS.find(migration => migration.from === version)
    if (!step)
      return { ok: false, reason: 'unreadable', version: start }
    current = step.run(current, context)
    version = step.to
  }
  const parsed = CarDocumentSchema.safeParse(current)
  return parsed.success ? { ok: true, car: parsed.data, migrated: start !== CAR_SCHEMA_VERSION, from: start } : { ok: false, reason: 'unreadable', version: start }
}
