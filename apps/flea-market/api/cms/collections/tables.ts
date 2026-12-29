import type { GroupScope } from '@ld/backend'
import { groupCollection, ownedCollection } from '@ld/backend'
import { TABLE } from '@ld/flea-market-core'

/** Who is at a table: a seat nobody has got up from. */
export const TABLE_GROUP: GroupScope = {
  memberships: 'table-seats',
  membershipField: 'table',
  groupField: 'id',
  active: { leftAt: { exists: false } },
}

/** A table for the Sunday fair, for a street or a family. Whoever is at it reads it; only the `/fair` actions write it. */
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

/** How one player’s Sunday went, worked out by the server from what they did. There is one go a week. */
export const fairsCollection = ownedCollection({
  slug: 'fairs',
  writes: 'server',
  admin: { defaultColumns: ['date', 'owner', 'takings', 'sold', 'walked'] },
  indexes: [{ fields: ['owner', 'date'], unique: true }, { fields: ['date'] }],
  fields: [
    { name: 'date', type: 'text', required: true },
    { name: 'takings', type: 'number', required: true },
    { name: 'sold', type: 'number', required: true },
    { name: 'walked', type: 'number', required: true },
    // Who paid the most over the usual price, and how much. Empty for a day with no sales.
    { name: 'bestWho', type: 'text' },
    { name: 'bestPrice', type: 'number' },
    { name: 'tookEveryFirstOffer', type: 'checkbox', required: true, defaultValue: false },
    // What they did, so the rest of the table can see how (see moves.ts in the core). Empty if they packed up at once.
    { name: 'moves', type: 'textarea' },
  ],
})
