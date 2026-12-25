import { ownedCollection } from '@ld/backend'
import { LOOK_IDS, NAME } from '@ld/mother-dough-core'

export const NAME_STATUSES = ['fine', 'waiting', 'allowed', 'hidden'] as const
export type NameStatus = typeof NAME_STATUSES[number]

/**
 * One player's starter: his name, and how he is. There is one each. Deleting the player deletes this, and his place in
 * the tree then says "Someone".
 */
export const keepersCollection = ownedCollection({
  slug: 'keepers',
  writes: 'server',
  admin: { useAsTitle: 'name', defaultColumns: ['name', 'nameStatus', 'reports', 'starter', 'livingUntil'] },
  indexes: [{ fields: ['owner'], unique: true }],
  fields: [
    { name: 'starter', type: 'relationship', relationTo: 'starters', required: true, unique: true },
    { name: 'name', type: 'text', required: true, maxLength: NAME.longest },
    {
      name: 'nameStatus',
      type: 'select',
      required: true,
      defaultValue: 'fine',
      index: true,
      options: [
        { label: 'Fine: nobody has complained', value: 'fine' },
        { label: 'Waiting: reported, hidden until somebody looks', value: 'waiting' },
        { label: 'Allowed: looked at, and shown whatever is reported', value: 'allowed' },
        { label: 'Hidden: looked at, and never shown', value: 'hidden' },
      ],
      admin: { description: 'To deal with reports, list the ones waiting and set each to allowed or hidden.' },
    },
    { name: 'reports', type: 'number', required: true, defaultValue: 0, admin: { readOnly: true, description: 'How many different people have reported this name.' } },
    { name: 'town', type: 'text', admin: { description: 'Off unless the player turned it on. Picked from a list.' } },
    { name: 'look', type: 'select', required: true, options: [...LOOK_IDS] },
    { name: 'record', type: 'json', required: true, admin: { description: 'The jar as the player’s phone last sent it, for a new phone to start from.' } },
    { name: 'livingUntil', type: 'date', required: true, index: true },
    { name: 'homeAt', type: 'date', required: true },
    { name: 'lastSplitAt', type: 'date' },
  ],
})
