// architecture: public-data
// Every season's tracks, and the levels: no user data. Only admins read the collection, because tomorrow's is in it. The
// `/race` actions read it on the server and send a day's track only once its day has come.
import type { CollectionConfig } from 'payload'
import { adminOnly } from '@ld/backend'

export const tracksCollection: CollectionConfig = {
  slug: 'tracks',
  admin: { useAsTitle: 'name', defaultColumns: ['key', 'name'] },
  access: { read: adminOnly, create: adminOnly, update: adminOnly, delete: adminOnly },
  fields: [
    { name: 'key', type: 'text', required: true, unique: true, index: true, admin: { description: 'Its day, YYYY-MM-DD in the UK, or its level: village-3.' } },
    { name: 'name', type: 'text', required: true, maxLength: 40 },
    { name: 'points', type: 'json', required: true, admin: { description: 'x, y, x, y and so on: whole numbers, each point about 6 from the last. Never change them once somebody has driven it: every lap would stop matching.' } },
    { name: 'quick', type: 'json', required: true, admin: { description: 'The quick robot\'s lap at each pace: its steps, and its steering kept the way a lap\'s is. Star times and the pace car come from it.' } },
  ],
}
