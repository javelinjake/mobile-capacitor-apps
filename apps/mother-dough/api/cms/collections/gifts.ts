import type { GroupScope } from '@ld/backend'
import { groupCollection } from '@ld/backend'

/** The pieces of a starter are read by whoever keeps him. */
const HIS_KEEPER: GroupScope = { memberships: 'keepers', membershipField: 'starter', groupField: 'from' }

/**
 * Half a starter, on its way to somebody. The link has the code in it. Once `shelfAt` has passed it is an orphan as
 * well, which needs nothing to run: the link goes on working until somebody takes the piece, by either way in.
 */
export const giftsCollection = groupCollection({
  slug: 'gifts',
  group: HIS_KEEPER,
  admin: { defaultColumns: ['code', 'from', 'sentAt', 'shelfAt', 'openedAt'] },
  indexes: [{ fields: ['openedAt', 'shelfAt'] }],
  fields: [
    { name: 'from', type: 'relationship', relationTo: 'starters', required: true, index: true },
    { name: 'code', type: 'text', required: true, unique: true },
    { name: 'sentAt', type: 'date', required: true },
    { name: 'shelfAt', type: 'date', required: true },
    { name: 'openedAt', type: 'date' },
    // The one it became.
    { name: 'became', type: 'relationship', relationTo: 'starters', unique: true },
  ],
})
