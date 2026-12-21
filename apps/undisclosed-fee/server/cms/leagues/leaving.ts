import type { GuestLinkPolicy, OwnerLeavingHook } from '@ld/backend'
import type { Payload, PayloadRequest } from 'payload'
import { assertBulk, findAll, lockRows, serverNow } from '@ld/backend'

const read = { depth: 0, pagination: false, overrideAccess: true } as const
const write = { depth: 0, overrideAccess: true } as const

interface MembershipRow {
  id: number
  league: number | { id: number }
  role: 'admin' | 'member'
}

const idOf = (value: number | { id: number }) => (typeof value === 'object' ? value.id : value)

/**
 * A player leaving for good (their account deleted, or a guest's data dropped on sign-in) leaves each of their
 * leagues as `/league/leave` does: the admin role passes to the longest-standing member, and the last one out closes
 * the league. Their membership rows are deleted with the rest of their data straight after.
 */
export const leaveEveryLeague: OwnerLeavingHook = async ({ payload, req, ownerId }) => {
  const now = req ? serverNow(req) : Date.now()
  const mine = await payload.find({ collection: 'league-members', where: { and: [{ owner: { equals: ownerId } }, { leftAt: { exists: false } }] }, ...read, req })
  for (const membership of mine.docs as unknown as MembershipRow[]) {
    const leagueId = idOf(membership.league)
    if (req)
      await lockRows(req, 'leagues', 'id', leagueId)
    const found = await payload.find({ collection: 'league-members', where: { and: [{ league: { equals: leagueId } }, { leftAt: { exists: false } }, { owner: { not_equals: ownerId } }] }, ...read, sort: 'since', req })
    const rest = found.docs as unknown as MembershipRow[]
    if (membership.role === 'admin' && rest.length > 0 && !rest.some(m => m.role === 'admin'))
      await payload.update({ collection: 'league-members', id: rest[0]!.id, data: { role: 'admin' } as never, ...write, req })
    await payload.update({ collection: 'leagues', id: leagueId, data: { members: rest.length, ...(rest.length === 0 ? { closedAt: new Date(now).toISOString() } : {}) } as never, ...write, req })
  }
}

/** Collections that hold one row per player (or per player and day), so a guest's rows cannot join an account's. */
const ONE_PER_PLAYER = ['profiles', 'day-results', 'notification-prefs'] as const

/**
 * A guest who signs in to an account that already has a history keeps the account's: the guest's games, name and
 * leagues are dropped, because a player has one profile and one result a day. Into a fresh account, everything moves.
 */
export const keepAccountHistory: GuestLinkPolicy = async ({ payload, guestId, accountId, req }) => {
  for (const collection of ONE_PER_PLAYER) {
    const held = await payload.count({ collection, where: { owner: { equals: accountId } }, overrideAccess: true, req })
    if (held.totalDocs > 0)
      return 'discard'
  }
  await dropClashingPastPlays(payload, guestId, accountId, req)
  return 'move'
}

/**
 * Past plays are one per player and day too, but they count for nothing, so they never decide whose history is
 * kept. Where the guest and the account both played the same past day, the guest's goes before the move: the
 * unique index would otherwise refuse the move, and with it the sign-in.
 */
async function dropClashingPastPlays(payload: Payload, guestId: number | string, accountId: number | string, req?: PayloadRequest) {
  const held = await findAll(payload, { collection: 'past-plays', where: { owner: { equals: accountId } }, select: { day: true }, depth: 0, overrideAccess: true, req })
  const days = held.map(doc => doc.day)
  if (days.length === 0)
    return
  const dropped = await payload.delete({ collection: 'past-plays', where: { and: [{ owner: { equals: guestId } }, { day: { in: days } }] }, ...write, req })
  assertBulk(dropped, 'Dropping the guest\'s past plays')
}
