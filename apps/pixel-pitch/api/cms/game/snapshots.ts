import type { ClubState, DatedSnapshot, Fielded, FormationId, GameConfig, OwnedCard, PlayerLookup } from '@ld/pixel-pitch-core'
import type { Payload, PayloadRequest } from 'payload'
import type { LineupSnapshot as SnapshotDoc } from '../../payload-types'
import { snapshotKey, snapshotScore, takeSnapshot } from '@ld/pixel-pitch-core'
import { sql } from '@payloadcms/db-postgres'

// Line-up snapshots: what each player fielded, and from when. `saveClub` records one whenever an action changes the
// fielded side, so the crew games can play any kick-off with the line-up as it stood then.

/** How long snapshots are kept; a player's newest is always kept, however old. */
export const SNAPSHOT_DAYS = 21

export function toSnapshot(doc: SnapshotDoc): DatedSnapshot {
  return {
    at: Date.parse(doc.at),
    formation: doc.formation as FormationId,
    players: doc.players as Array<Fielded | null>,
    names: doc.names as Array<string | null>,
    bonus: doc.bonus,
  }
}

/** A player's newest snapshot, or null before their first. */
export async function latestSnapshot(req: PayloadRequest, owner: number | string): Promise<DatedSnapshot | null> {
  const found = await req.payload.find({ collection: 'lineup-snapshots', where: { owner: { equals: owner } }, sort: '-at', limit: 1, depth: 0, overrideAccess: true, req })
  return found.docs[0] ? toSnapshot(found.docs[0]) : null
}

/**
 * Records the club's line-up at `now` if it differs from the last one recorded. `known` is the club's stored
 * `snapshotKey`; only a club from before it was kept reads its newest snapshot back, once. Returns the key to store on
 * the club, so the next save needs no read at all.
 */
export async function recordSnapshot(req: PayloadRequest, owner: number | string, input: { state: ClubState, cards: readonly OwnedCard[], players: PlayerLookup, config: GameConfig, now: number }, known: string | null | undefined): Promise<string> {
  const snapshot = takeSnapshot(input.state, input.cards, input.players, input.config)
  const key = snapshotKey(snapshot)
  if (key === known)
    return key
  if (!known) {
    const latest = await latestSnapshot(req, owner)
    if (latest && snapshotKey(latest) === key)
      return key
  }
  await req.payload.create({
    collection: 'lineup-snapshots',
    data: { owner: Number(owner), at: new Date(input.now).toISOString(), formation: snapshot.formation, players: snapshot.players, names: snapshot.names, bonus: snapshot.bonus, score: Math.round(snapshotScore(snapshot, input.config) * 100) / 100 },
    depth: 0,
    overrideAccess: true,
    req,
  })
  return key
}

/**
 * The daily cleanup's part: snapshots from before `SNAPSHOT_DAYS` ago that another from before then replaces. Each
 * player keeps the one in force at the cutoff, so a kick-off nobody has settled yet still finds the line-up that was
 * on the pitch, never a later one.
 */
export async function pruneSnapshots(payload: Payload, now = Date.now()): Promise<number> {
  const cutoff = new Date(now - SNAPSHOT_DAYS * 86_400_000).toISOString()
  const db = (payload.db as unknown as { drizzle: { execute: (query: unknown) => Promise<{ rowCount?: number | null, rows?: unknown[] }> } }).drizzle
  const result = await db.execute(sql`
    DELETE FROM "lineup_snapshots" AS old
    WHERE old."at" < ${cutoff}
      AND EXISTS (SELECT 1 FROM "lineup_snapshots" AS newer WHERE newer."owner_id" = old."owner_id" AND newer."at" > old."at" AND newer."at" <= ${cutoff})`)
  return result.rowCount ?? 0
}
