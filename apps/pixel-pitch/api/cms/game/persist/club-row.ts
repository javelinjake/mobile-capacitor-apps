import type { ClubIdentity, ClubState } from '@ld/pixel-pitch-core'
import type { PayloadRequest } from 'payload'
import type { Club } from '../../../payload-types'
import { assertBulk } from '@ld/backend'
import { APIError } from 'payload'

/** Payload's JSON field type has an index signature; the club state is a plain object, so it fits, but TS needs telling. */
export const stateJson = (state: ClubState) => state as unknown as Record<string, unknown>

/**
 * The last step of a save: the club row, only if nobody changed it since it was read (its `version`), with the
 * version moved on. Returns the new version. The row is locked (`lockClub`), so a stale version means an action forgot
 * to lock: it fails with 409 rather than overwrite.
 */
export async function writeClubRow(req: PayloadRequest, club: Club, state: ClubState, snapshotKey: string | null | undefined, identity?: ClubIdentity): Promise<number> {
  const version = club.version + 1
  const written = await req.payload.update({
    collection: 'clubs',
    where: { and: [{ id: { equals: club.id } }, { version: { equals: club.version } }] },
    data: { state: stateJson(state), version, tier: state.league.tier, points: state.league.points, coins: state.coins, snapshotKey, ...identity },
    depth: 0,
    overrideAccess: true,
    req,
  })
  assertBulk(written, 'Saving the club')
  if (written.docs.length !== 1)
    throw new APIError('Your club changed on another device. Try again.', 409, { code: 'conflict' }, true)
  return version
}
