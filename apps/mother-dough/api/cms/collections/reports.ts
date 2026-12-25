import { ownedCollection } from '@ld/backend'

/** Somebody has pressed Report on a jar. It belongs to whoever reported it, and says what the name was then. */
export const reportsCollection = ownedCollection({
  slug: 'name-reports',
  writes: 'server',
  admin: { defaultColumns: ['name', 'starter', 'createdAt'] },
  indexes: [{ fields: ['owner', 'starter', 'name'], unique: true }, { fields: ['starter', 'name'] }],
  fields: [
    { name: 'starter', type: 'relationship', relationTo: 'starters', required: true },
    { name: 'name', type: 'text', required: true },
  ],
})
