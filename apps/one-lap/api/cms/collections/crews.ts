import type { GroupScope } from '@ld/backend'
import { groupCollection, ownedCollection } from '@ld/backend'
import { CREW_NAME_LENGTH } from '@ld/one-lap-core'

/** Who is in a group: a place in it that has not ended. */
export const CREW_GROUP: GroupScope = {
  memberships: 'crew-members',
  membershipField: 'crew',
  groupField: 'id',
  active: { leftAt: { exists: false } },
}

/** A group of mates. Its members read it; only the `/crew` actions write it. */
export const crewsCollection = groupCollection({
  slug: 'crews',
  group: CREW_GROUP,
  admin: { useAsTitle: 'name', defaultColumns: ['name', 'code', 'createdAt'] },
  fields: [
    { name: 'name', type: 'text', required: true, maxLength: CREW_NAME_LENGTH.most },
    { name: 'code', type: 'text', required: true, unique: true, index: true },
    { name: 'closedAt', type: 'date' },
  ],
})

/** One person's place in a group. Theirs, so deleting the account takes them out of every group. */
export const crewMembersCollection = ownedCollection({
  slug: 'crew-members',
  writes: 'server',
  admin: { defaultColumns: ['crew', 'owner', 'since', 'leftAt'] },
  indexes: [{ fields: ['crew', 'leftAt'] }],
  fields: [
    { name: 'crew', type: 'relationship', relationTo: 'crews', required: true, index: true },
    { name: 'since', type: 'date', required: true },
    { name: 'leftAt', type: 'date', index: true },
  ],
})
