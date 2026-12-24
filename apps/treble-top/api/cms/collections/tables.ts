import type { GroupScope } from '@ld/backend'
import { groupCollection, ownedCollection } from '@ld/backend'
import { TABLE } from '@ld/treble-top-core'

/** Who is at a table: a seat nobody has got up from. */
export const TABLE_GROUP: GroupScope = {
  memberships: 'table-seats',
  membershipField: 'table',
  groupField: 'id',
  active: { leftAt: { exists: false } },
}

/** A mates’ table for tonight’s run. Whoever is at it reads it; only the `/tonight` actions write it. */
export const tablesCollection = groupCollection({
  slug: 'tables',
  group: TABLE_GROUP,
  admin: { useAsTitle: 'name', defaultColumns: ['name', 'inviteCode', 'createdAt', 'closedAt'] },
  fields: [
    { name: 'name', type: 'text', required: true, maxLength: TABLE.longestTableName },
    { name: 'inviteCode', type: 'text', required: true, unique: true, index: true },
    // The last one to leave closes it, so its code stops working.
    { name: 'closedAt', type: 'date' },
  ],
})

/** One player’s seat, with the first name they gave when they sat down. Deleting the player empties it. */
export const seatsCollection = ownedCollection({
  slug: 'table-seats',
  writes: 'server',
  admin: { defaultColumns: ['table', 'name', 'owner', 'joinedAt', 'leftAt'] },
  indexes: [{ fields: ['table', 'leftAt'] }],
  fields: [
    { name: 'table', type: 'relationship', relationTo: 'tables', required: true, index: true },
    { name: 'name', type: 'text', required: true, maxLength: TABLE.longestName },
    { name: 'joinedAt', type: 'date', required: true },
    { name: 'leftAt', type: 'date', index: true },
  ],
})

/** How one player’s tonight’s run went, worked out by the server from their darts. There is one go a night. */
export const nightsCollection = ownedCollection({
  slug: 'nights',
  writes: 'server',
  admin: { defaultColumns: ['date', 'owner', 'matchesWon', 'dartsUsed'] },
  indexes: [{ fields: ['owner', 'date'], unique: true }, { fields: ['date'] }],
  fields: [
    { name: 'date', type: 'text', required: true },
    { name: 'matchesWon', type: 'number', required: true },
    { name: 'dartsUsed', type: 'number', required: true },
  ],
})
