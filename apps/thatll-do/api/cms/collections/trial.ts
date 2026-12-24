import type { GroupScope } from '@ld/backend'
import { groupCollection, ownedCollection } from '@ld/backend'

/** Who is on a table: a place not yet given up. */
export const TABLE_GROUP: GroupScope = {
  memberships: 'trial-places',
  membershipField: 'table',
  groupField: 'id',
  active: { leftAt: { exists: false } },
}

/** Mates who compare their weekly trials. Anybody with the code can join. Only the `/trial` actions write it. */
export const trialTablesCollection = groupCollection({
  slug: 'trial-tables',
  group: TABLE_GROUP,
  admin: { useAsTitle: 'code', defaultColumns: ['code', 'closedAt', 'createdAt'] },
  fields: [
    { name: 'code', type: 'text', required: true, unique: true, index: true },
    { name: 'closedAt', type: 'date' },
  ],
})

/** One person's place on a table, with the first name they gave. Deleting their account takes them off it. */
export const trialPlacesCollection = ownedCollection({
  slug: 'trial-places',
  writes: 'server',
  admin: { defaultColumns: ['table', 'owner', 'name', 'joinedAt', 'leftAt'] },
  indexes: [{ fields: ['table', 'leftAt'] }],
  fields: [
    { name: 'table', type: 'relationship', relationTo: 'trial-tables', required: true, index: true },
    { name: 'name', type: 'text', required: true, maxLength: 60 },
    { name: 'joinedAt', type: 'date', required: true },
    { name: 'leftAt', type: 'date', index: true },
    // The first week they were here for that nobody has checked for a win yet.
    { name: 'settledTo', type: 'text', required: true },
  ],
})

/** A go at a weekly trial. The first one sent for each of the three is the one that is kept. */
export const trialGoesCollection = ownedCollection({
  slug: 'trial-goes',
  writes: 'server',
  admin: { defaultColumns: ['week', 'owner', 'go', 'seconds', 'lost'] },
  indexes: [{ fields: ['owner', 'week', 'go'], unique: true }],
  fields: [
    { name: 'week', type: 'text', required: true, index: true },
    { name: 'go', type: 'number', required: true },
    { name: 'seconds', type: 'number', required: true },
    { name: 'lost', type: 'number', required: true },
  ],
})

/** A trial won. Four of them and Midnight moves in. One a week, however many people were beaten. */
export const trialWinsCollection = ownedCollection({
  slug: 'trial-wins',
  writes: 'server',
  admin: { defaultColumns: ['week', 'owner'] },
  indexes: [{ fields: ['owner', 'week'], unique: true }],
  fields: [
    { name: 'week', type: 'text', required: true },
  ],
})
