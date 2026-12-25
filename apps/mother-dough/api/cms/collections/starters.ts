// architecture: public-data
import type { CollectionConfig } from 'payload'
import { adminOnly } from '@ld/backend'
import { FOUNDERS } from '@ld/mother-dough-core'

/**
 * A place in a family tree: which starter this one was split from, and nothing about who has it. Whoever does is a
 * `keepers` row. Deleting that one leaves this where it is, so his children stay joined to the rest of the family.
 */
export const startersCollection: CollectionConfig = {
  slug: 'starters',
  admin: { defaultColumns: ['id', 'founder', 'generation', 'parent', 'born'] },
  // The game reads these through its actions, which answer only a player's own family.
  access: { create: adminOnly, read: adminOnly, update: adminOnly, delete: adminOnly },
  fields: [
    { name: 'parent', type: 'relationship', relationTo: 'starters', index: true },
    { name: 'founder', type: 'select', required: true, index: true, options: FOUNDERS.map(({ id, owner }) => ({ label: owner, value: id })) },
    { name: 'generation', type: 'number', required: true },
    { name: 'born', type: 'date', required: true },
    // Set on the twelve the game made up, and on nobody else, so there can only be one of each.
    { name: 'foundedAs', type: 'text', unique: true },
  ],
}
