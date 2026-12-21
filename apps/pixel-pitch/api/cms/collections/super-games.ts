import { groupCollection } from '@ld/backend'
import { CREW_GROUP } from './crews'

/**
 * One crew's week of the Super Computer Clash. Members read it; only the `/crew/super...` actions write it. Before
 * Saturday's kick-off it holds each member's arcade go; at kick-off it is settled: every member's part (`lines`), the
 * total and whether the crew beat it. `claimed` lists who has taken their chest.
 */
export const superGamesCollection = groupCollection({
  slug: 'super-games',
  group: { ...CREW_GROUP, groupField: 'crew' },
  admin: { defaultColumns: ['crew', 'week', 'mark', 'status', 'points', 'beaten'] },
  indexes: [{ fields: ['crew', 'week'], unique: true }],
  fields: [
    { name: 'crew', type: 'relationship', relationTo: 'crews', required: true, index: true },
    { name: 'week', type: 'number', required: true, index: true },
    { name: 'mark', type: 'number', required: true, min: 1 },
    { name: 'status', type: 'select', options: ['open', 'settled'], required: true, defaultValue: 'open' },
    // Each member's arcade go, by their user id: { score, max }.
    { name: 'arcade', type: 'json', required: true, defaultValue: {} },
    // After kick-off: every member's part, best first (`SuperLine[]`).
    { name: 'lines', type: 'json' },
    { name: 'points', type: 'number' },
    { name: 'beaten', type: 'checkbox', defaultValue: false },
    // User ids who have taken their chest.
    { name: 'claimed', type: 'json', required: true, defaultValue: [] },
    { name: 'settledAt', type: 'date' },
  ],
})
