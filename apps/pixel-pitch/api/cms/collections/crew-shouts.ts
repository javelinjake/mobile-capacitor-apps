import { groupCollection } from '@ld/backend'
import { CREW_GROUP } from './crews'

/**
 * The crew wall: set messages members post for each other (there is no chat). Members read them; only the
 * `/crew/shout` action writes them, and it keeps the newest `crews.wallSize`. The poster is named by membership.
 */
export const crewShoutsCollection = groupCollection({
  slug: 'crew-shouts',
  group: { ...CREW_GROUP, groupField: 'crew' },
  admin: { defaultColumns: ['crew', 'clubName', 'shout', 'at'] },
  indexes: [{ fields: ['crew', 'at'] }],
  fields: [
    { name: 'crew', type: 'relationship', relationTo: 'crews', required: true, index: true },
    { name: 'member', type: 'number', required: true },
    { name: 'clubName', type: 'text', required: true },
    // Which of `crews.shouts`.
    { name: 'shout', type: 'text', required: true },
    { name: 'at', type: 'date', required: true },
  ],
})
