// architecture: public-data
// The quiz content: no user data. `people` is the suggestion pool and anyone may read it. `questions` and `matchdays`
// hold the answers, so only admins read them; the `/quiz` actions read them on the server and send the app a question
// only when it is served, and never its answers.
import type { Edition } from '@ld/undisclosed-fee-core'
import type { CollectionConfig } from 'payload'
import { adminOnly } from '@ld/backend'
import { ANY_ROLE, roleIds, topicIds } from '@ld/undisclosed-fee-core'

const adminWrites = { create: adminOnly, update: adminOnly, delete: adminOnly }

export const matchdaysCollection: CollectionConfig = {
  slug: 'matchdays',
  admin: { useAsTitle: 'label', defaultColumns: ['label', 'day', 'slot'] },
  access: { read: adminOnly, ...adminWrites },
  fields: [
    { name: 'label', type: 'text', required: true },
    { name: 'day', type: 'text', unique: true, index: true, admin: { description: 'YYYY-MM-DD (UK) this five plays on. Leave empty for a rotation slot.' } },
    { name: 'slot', type: 'number', unique: true, index: true, admin: { description: 'Rotation slot, used on days with no dated matchday.' } },
    { name: 'questions', type: 'json', required: true, admin: { description: 'The five questionIds, in order.' } },
  ],
}

/**
 * The collections whose choices depend on the sport: who can be an answer (a select, so each api's database holds its
 * own roles) and which topics a question may have.
 */
export function contentCollections(edition: Edition): { people: CollectionConfig, questions: CollectionConfig, matchdays: CollectionConfig } {
  const roles = roleIds(edition)
  const topics = topicIds(edition)
  const people: CollectionConfig = {
    slug: 'people',
    admin: { useAsTitle: 'name', defaultColumns: ['name', 'kind', 'fame', 'personId'] },
    access: { read: () => true, ...adminWrites },
    fields: [
      { name: 'personId', type: 'text', required: true, unique: true, index: true },
      { name: 'name', type: 'text', required: true },
      { name: 'aliases', type: 'json', admin: { description: 'Other names fans use, as a list of strings.' } },
      { name: 'kind', type: 'select', options: roles, required: true },
      { name: 'fame', type: 'number', required: true, min: 1, max: 100, admin: { description: '1 to 100. Better known people show first in suggestions.' } },
    ],
  }
  const questions: CollectionConfig = {
    slug: 'questions',
    admin: { useAsTitle: 'prompt', defaultColumns: ['prompt', 'topic', 'difficulty', 'questionId'] },
    access: { read: adminOnly, ...adminWrites },
    fields: [
      { name: 'questionId', type: 'text', required: true, unique: true, index: true },
      { name: 'prompt', type: 'text', required: true, maxLength: 140 },
      {
        name: 'topic',
        type: 'text',
        required: true,
        // Text, not a select: topics are content, and a new one should not need a database migration.
        validate: (value: unknown) => (typeof value === 'string' && topics.includes(value)) || `Use one of: ${topics.join(', ')}.`,
        admin: { description: `One of: ${topics.join(', ')}.` },
      },
      { name: 'answerType', type: 'select', options: [...roles, ANY_ROLE], required: true, defaultValue: roles[0] },
      { name: 'difficulty', type: 'select', options: ['easy', 'medium', 'hard'] },
      { name: 'answers', type: 'json', required: true, admin: { description: 'Valid answers: [{ "person": "<personId>", "share": 0.12 }]. Share sets the fee.' } },
      { name: 'sources', type: 'json' },
      { name: 'notes', type: 'textarea' },
    ],
  }
  return { people, questions, matchdays: matchdaysCollection }
}
