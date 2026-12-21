import type { CollectionConfig, Field, PayloadRequest, Where } from 'payload'
import { adminOnly, idOf, isAdminUser } from '../access'
import { asSlug } from '../loose'
import { OWNER_FIELD } from './owned'

/** Who belongs to a group, and which documents are that group's. */
export interface GroupScope {
  /**
   * The membership collection: an `ownedCollection` with one document per membership, owned by the member. Deleting
   * an account deletes its memberships, so the person leaves their groups and the groups stay for everyone else.
   */
  memberships: string
  /** The field on a membership that names its group. */
  membershipField: string
  /** The field on this collection that names a document's group. `id` when the document is the group itself. */
  groupField: string
  /** Which memberships count: for example, accepted and not yet left. Every membership counts when it is absent. */
  active?: Where
}

export interface GroupCollectionOptions extends Omit<CollectionConfig, 'access' | 'fields'> {
  slug: string
  fields: Field[]
  group: GroupScope
}

/** The groups the signed-in user belongs to, as ids. Server code can use it to scope its own reads the same way. */
export async function memberGroupIds(req: PayloadRequest, scope: GroupScope): Promise<Array<string | number>> {
  const user = req.user
  if (!user)
    return []
  const mine: Where = { [OWNER_FIELD]: { equals: user.id } }
  const found = await req.payload.find({
    collection: asSlug(scope.memberships),
    where: scope.active ? { and: [mine, scope.active] } : mine,
    depth: 0,
    limit: 100,
    pagination: false,
    overrideAccess: true,
    req,
  })
  return found.docs.flatMap((doc) => {
    const id = idOf((doc as unknown as Record<string, unknown>)[scope.membershipField])
    return id === undefined ? [] : [id]
  })
}

/** Read reaches the documents of the groups the signed-in user belongs to. Admins reach everything. */
export function groupScoped(scope: GroupScope): NonNullable<CollectionConfig['access']>['read'] {
  return async ({ req }) => {
    const user = req.user
    if (!user)
      return false
    if (isAdminUser(user))
      return true
    const groups = await memberGroupIds(req, scope)
    if (groups.length === 0)
      return false
    return { [scope.groupField]: { in: groups } }
  }
}

/**
 * Fails at startup when a group's memberships could be written by a member. Membership is what grants read access to
 * the group's documents, so a member who could create their own membership row could join any group by id and read
 * it. The memberships must be an `ownedCollection` with `writes: 'server'`, and joining goes through an action.
 */
export function assertGroupMemberships(collections: ReadonlyArray<Pick<CollectionConfig, 'slug' | 'custom'>>) {
  for (const collection of collections) {
    const group = collection.custom?.group as GroupScope | undefined
    if (!group)
      continue
    const memberships = collections.find(candidate => candidate.slug === group.memberships)
    if (!memberships)
      throw new Error(`The group collection "${collection.slug}" names "${group.memberships}" as its memberships, but the app declares no such collection.`)
    if (memberships.custom?.owned !== true || memberships.custom?.writes !== 'server') {
      throw new Error(
        `"${group.memberships}" holds the memberships of "${collection.slug}", so it must be \`ownedCollection({ writes: 'server', ... })\`. `
        + 'Otherwise a member could add themselves to any group and read it. Join and leave through a `defineAction` (`joinGroup`, `leaveGroup`).',
      )
    }
  }
}

/**
 * The way to declare a collection that a group of users shares (a team, a household, a game's crew). Its documents
 * belong to the group, not to one person: members of the group read them, and every write goes through a
 * `defineAction` (server code passes `overrideAccess: true`) or an admin, so no member can edit the group's record
 * directly. Membership itself lives in an `ownedCollection` (`group.memberships`), so leaving and account deletion
 * are ordinary owned writes. Anything anyone may see belongs in an action that answers only the public parts.
 *
 * The architecture check accepts it beside `ownedCollection` and `// architecture: public-data`.
 */
export function groupCollection(options: GroupCollectionOptions): CollectionConfig {
  const { group, custom, ...rest } = options
  return {
    ...rest,
    custom: { ...custom, group: { ...group } },
    access: {
      create: adminOnly,
      read: groupScoped(group),
      update: adminOnly,
      delete: adminOnly,
    },
  }
}
