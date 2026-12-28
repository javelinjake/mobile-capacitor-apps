import { ownedCollection } from '@ld/backend'
import { COLOURS, DRIVER_NAME_LENGTH } from '@ld/one-lap-core'

/** Who somebody is to their mates: a first name and a car colour. Nothing else is asked for. */
export const racersCollection = ownedCollection({
  slug: 'racers',
  writes: 'server',
  admin: { useAsTitle: 'name', defaultColumns: ['name', 'colour', 'owner'] },
  indexes: [{ fields: ['owner'], unique: true }],
  fields: [
    // Empty until they start or join a group, or share a lap.
    { name: 'name', type: 'text', maxLength: DRIVER_NAME_LENGTH.most },
    // Text, not a select: a new colour should not need a database migration.
    { name: 'colour', type: 'text', required: true, maxLength: 30, admin: { description: `One of: ${COLOURS.map(colour => colour.id).join(', ')}.` } },
  ],
})

/**
 * Somebody's best lap of a track, at one pace. A quicker lap replaces it and a slower one is thrown away. What is
 * kept is the steering, and the time the server worked out by driving it again.
 */
export const lapsCollection = ownedCollection({
  slug: 'laps',
  writes: 'server',
  admin: { defaultColumns: ['track', 'owner', 'pace', 'steps', 'setAt'] },
  indexes: [{ fields: ['owner', 'track', 'pace', 'isAfter'], unique: true }, { fields: ['track', 'owner'] }],
  fields: [
    { name: 'track', type: 'text', required: true, admin: { description: 'The day, YYYY-MM-DD, or the level: village-3.' } },
    { name: 'pace', type: 'select', options: ['normal', 'slower'], required: true },
    { name: 'steps', type: 'number', required: true, admin: { description: 'Divide by 120 for seconds.' } },
    { name: 'changes', type: 'json', required: true, admin: { description: 'A step, then where they steered from it (-1 left, 0 straight, 1 right), and so on.' } },
    { name: 'setAt', type: 'date', required: true },
    { name: 'isLate', type: 'checkbox', required: true, defaultValue: false, admin: { description: 'It could not be sent before midnight, and came within the hour.' } },
    { name: 'isAfter', type: 'checkbox', required: true, defaultValue: false, admin: { description: 'Driven once the day was over, on a season\'s track. Never in a table.' } },
    // Made when they share it. Whoever has the link can race this one lap, and see nothing else.
    { name: 'shareToken', type: 'text', unique: true, index: true },
  ],
})
