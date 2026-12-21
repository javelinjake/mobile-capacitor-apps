import type { PayloadRequest, Where } from 'payload'
import type { GroupScope } from './group'
import { APIError } from 'payload'
import { idOf } from '../access'
import { asSlug, toPayloadId } from '../loose'
import { lockRows } from '../transactions'
import { OWNER_FIELD } from './owned'

// Joining and leaving a group (a league, a crew, a household), for the actions that do it. Membership rows live in
// the scope's owned `memberships` collection; which of them count is `scope.active` (for example
// `{ leftAt: { exists: false } }`). Every write here is the server's own (`overrideAccess`), inside the action's
// transaction: pass the action's `req`.

type Id = number | string
export type MembershipRow = Record<string, unknown> & { id: Id, [OWNER_FIELD]: Id | { id: Id } }

const MEMBERSHIP_LIMIT = 10_000

function both(...parts: Array<Where | undefined>): Where {
  const present = parts.filter((part): part is Where => Boolean(part))
  return present.length === 1 ? present[0] : { and: present }
}

function hasField(req: PayloadRequest, collection: string, field: string) {
  const config = req.payload.collections[asSlug(collection)]?.config
  return Boolean(config?.flattenedFields.some(candidate => candidate.name === field))
}

/** The collection the membership field points at: the groups themselves. */
function groupCollectionOf(req: PayloadRequest, scope: GroupScope): string {
  const config = req.payload.collections[asSlug(scope.memberships)]?.config
  const field = config?.flattenedFields.find(candidate => candidate.name === scope.membershipField)
  if (!field || field.type !== 'relationship' || typeof field.relationTo !== 'string')
    throw new Error(`${scope.memberships}.${scope.membershipField} must be a relationship to one collection (the groups).`)
  return field.relationTo
}

/** The Postgres table of a collection, as `lockRows` needs it. */
function tableOf(req: PayloadRequest, collection: string): string {
  const config = req.payload.collections[asSlug(collection)]?.config
  const dbName = typeof config?.dbName === 'string' ? config.dbName : undefined
  const snake = dbName ?? collection.replace(/-/g, '_')
  const map = (req.payload.db as unknown as { tableNameMap?: Map<string, string> }).tableNameMap
  return map?.get(snake) ?? snake
}

/** The active memberships of a group: every member, per `scope.active`. */
export async function activeMemberships(req: PayloadRequest, scope: GroupScope, groupId: Id): Promise<MembershipRow[]> {
  const found = await req.payload.find({
    collection: asSlug(scope.memberships),
    where: both({ [scope.membershipField]: { equals: groupId } }, scope.active),
    depth: 0,
    limit: MEMBERSHIP_LIMIT,
    pagination: false,
    overrideAccess: true,
    req,
  })
  return found.docs as unknown as MembershipRow[]
}

/** The owner of a membership row, as an id. */
export const memberOf = (row: MembershipRow): Id => idOf(row[OWNER_FIELD]) as Id

export interface JoinGroupOptions {
  scope: GroupScope
  groupId: Id
  /** Who joins. Better Auth's string id is fine: it is converted. */
  userId: Id
  /** The most active members the group may have. */
  maxMembers: number
  /** Further fields for the new membership (a role, a display name). */
  data?: Record<string, unknown>
  /** The server's clock (`serverNow(req)`). Written to `startField` when the membership collection has it. */
  now: number
  /** Default `joinedAt`, set only when the membership collection has such a field. */
  startField?: string
}

export interface JoinGroupResult {
  membership: MembershipRow
  /** False when they were already an active member: nothing changed. */
  joined: boolean
  /** Active members now, them included. */
  members: number
}

/**
 * Adds a user to a group. The group's row is locked first (`SELECT … FOR UPDATE`), so two people joining at once
 * cannot both take the last place. Already an active member: their membership comes back and nothing changes. Full:
 * a 409 the app can show. Call inside a `defineAction` (or `withTransaction`); 404 when the group does not exist.
 */
export async function joinGroup(req: PayloadRequest, options: JoinGroupOptions): Promise<JoinGroupResult> {
  const { scope, groupId, maxMembers, now } = options
  const userId = toPayloadId(req.payload, options.userId)
  const locked = await lockRows(req, tableOf(req, groupCollectionOf(req, scope)), 'id', groupId)
  if (locked.length === 0)
    throw new APIError('That group does not exist.', 404, undefined, true)

  const active = await activeMemberships(req, scope, groupId)
  const existing = active.find(row => String(memberOf(row)) === String(userId))
  if (existing)
    return { membership: existing, joined: false, members: active.length }
  if (active.length >= maxMembers)
    throw new APIError(`This group is full: it has the most members it can (${maxMembers}).`, 409, { code: 'group-full' }, true)

  const startField = options.startField ?? 'joinedAt'
  const membership = await req.payload.create({
    collection: asSlug(scope.memberships),
    data: {
      ...options.data,
      ...(hasField(req, scope.memberships, startField) ? { [startField]: new Date(now).toISOString() } : {}),
      [scope.membershipField]: groupId,
      [OWNER_FIELD]: userId,
    } as never,
    depth: 0,
    overrideAccess: true,
    req,
  })
  return { membership: membership as unknown as MembershipRow, joined: true, members: active.length + 1 }
}

export interface LeaveGroupOptions {
  scope: GroupScope
  groupId: Id
  userId: Id
  now: number
  /**
   * The field that ends a membership, set to `now`. Default `leftAt`: the row stays as history and drops out of
   * `scope.active` (which must then exclude it, e.g. `{ leftAt: { exists: false } }`). `null` deletes the row instead.
   */
  endField?: string | null
}

/** Ends a user's active membership of a group. Leaving a group you are not in is not an error: `left` is false. */
export async function leaveGroup(req: PayloadRequest, options: LeaveGroupOptions): Promise<{ left: boolean }> {
  const { scope, groupId, now } = options
  const userId = toPayloadId(req.payload, options.userId)
  const endField = options.endField === undefined ? 'leftAt' : options.endField
  const mine = (await activeMemberships(req, scope, groupId)).filter(row => String(memberOf(row)) === String(userId))

  for (const row of mine) {
    if (endField === null)
      await req.payload.delete({ collection: asSlug(scope.memberships), id: row.id, overrideAccess: true, req })
    else
      await req.payload.update({ collection: asSlug(scope.memberships), id: row.id, data: { [endField]: new Date(now).toISOString() } as never, depth: 0, overrideAccess: true, req })
  }
  return { left: mine.length > 0 }
}
