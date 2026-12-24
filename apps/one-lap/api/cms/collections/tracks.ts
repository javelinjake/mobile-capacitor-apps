// architecture: public-data
// The season's tracks: no user data. Only admins read the collection, because tomorrow's is in it. The `/race` actions
// read it on the server and send a track only once its day has come.
import type { CollectionConfig } from 'payload'
import { adminOnly } from '@ld/backend'

export const tracksCollection: CollectionConfig = {
  slug: 'tracks',
  admin: { useAsTitle: 'name', defaultColumns: ['day', 'name'] },
  access: { read: adminOnly, create: adminOnly, update: adminOnly, delete: adminOnly },
  fields: [
    { name: 'day', type: 'text', required: true, unique: true, index: true, admin: { description: 'YYYY-MM-DD, in the UK.' } },
    { name: 'name', type: 'text', required: true, maxLength: 40 },
    { name: 'points', type: 'json', required: true, admin: { description: 'x, y, x, y and so on: whole numbers, each point about 6 from the last. Never change them once the day has come: every lap would stop matching.' } },
  ],
}
