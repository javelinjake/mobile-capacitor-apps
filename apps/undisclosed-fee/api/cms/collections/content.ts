// architecture: public-data
// The quiz content: no user data. `people` is the suggestion pool and anyone may read it. `questions` and `matchdays`
// hold the answers, so only admins read them; the `/quiz` actions read them on the server and send the app a question
// only when it is served, and never its answers.
import type { CollectionConfig } from 'payload'
import { adminOnly } from '@ld/backend'
import { TOPICS } from '@ld/undisclosed-fee-core'

export const peopleCollection: CollectionConfig = {
  slug: 'people',
  admin: { useAsTitle: 'name', defaultColumns: ['name', 'kind', 'fame', 'personId'] },
  access: { read: () => true, create: adminOnly, update: adminOnly, delete: adminOnly },
  fields: [
    { name: 'personId', type: 'text', required: true, unique: true, index: true },
    { name: 'name', type: 'text', required: true },
    { name: 'aliases', type: 'json', admin: { description: 'Other names fans use, as a list of strings.' } },
    { name: 'kind', type: 'select', options: ['player', 'manager'], required: true },
    { name: 'fame', type: 'number', required: true, min: 1, max: 100, admin: { description: '1 to 100. Better known people show first in suggestions.' } },
  ],
}

export const questionsCollection: CollectionConfig = {
  slug: 'questions',
  admin: { useAsTitle: 'prompt', defaultColumns: ['prompt', 'topic', 'difficulty', 'questionId'] },
  access: { read: adminOnly, create: adminOnly, update: adminOnly, delete: adminOnly },
  fields: [
    { name: 'questionId', type: 'text', required: true, unique: true, index: true },
    { name: 'prompt', type: 'text', required: true, maxLength: 140 },
    { name: 'topic', type: 'select', options: [...TOPICS], required: true },
    { name: 'answerType', type: 'select', options: ['player', 'manager', 'any'], required: true, defaultValue: 'player' },
    { name: 'difficulty', type: 'select', options: ['easy', 'medium', 'hard'] },
    { name: 'answers', type: 'json', required: true, admin: { description: 'Valid answers: [{ "person": "<personId>", "share": 0.12 }]. Share sets the fee.' } },
    { name: 'sources', type: 'json' },
    { name: 'notes', type: 'textarea' },
  ],
}

export const matchdaysCollection: CollectionConfig = {
  slug: 'matchdays',
  admin: { useAsTitle: 'label', defaultColumns: ['label', 'day', 'slot'] },
  access: { read: adminOnly, create: adminOnly, update: adminOnly, delete: adminOnly },
  fields: [
    { name: 'label', type: 'text', required: true },
    { name: 'day', type: 'text', unique: true, index: true, admin: { description: 'YYYY-MM-DD (UK) this five plays on. Leave empty for a rotation slot.' } },
    { name: 'slot', type: 'number', unique: true, index: true, admin: { description: 'Rotation slot, used on days with no dated matchday.' } },
    { name: 'questions', type: 'json', required: true, admin: { description: 'The five questionIds, in order.' } },
  ],
}
