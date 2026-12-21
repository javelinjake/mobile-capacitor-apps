import type { ContentBundle } from '@ld/undisclosed-fee-core'
import type { Payload } from 'payload'
import { DEFAULT_CONFIG, validateContent } from '@ld/undisclosed-fee-core'
import { clearQuizCache } from './load'

const all = { depth: 0, pagination: false, overrideAccess: true } as const

/**
 * Upserts a content bundle: people by `personId`, questions by `questionId`, and matchdays by slot. Refuses a bundle
 * that fails the checks. Used by the seed script and the integration tests; the sourcing tool will use it too.
 */
export async function importContent(payload: Payload, bundle: ContentBundle): Promise<{ people: number, questions: number, matchdays: number }> {
  const problems = validateContent(bundle, DEFAULT_CONFIG)
  if (problems.length > 0)
    throw new Error(`The content has problems:\n- ${problems.join('\n- ')}`)

  const upsert = async (collection: 'people' | 'questions' | 'matchdays', key: string, value: string | number, data: Record<string, unknown>) => {
    const found = await payload.find({ collection, where: { [key]: { equals: value } }, ...all, limit: 1 })
    const existing = found.docs[0] as { id: number } | undefined
    if (existing)
      await payload.update({ collection, id: existing.id, data: data as never, ...all })
    else
      await payload.create({ collection, data: data as never, ...all })
  }

  for (const person of bundle.people)
    await upsert('people', 'personId', person.id, { personId: person.id, name: person.name, aliases: person.aliases, kind: person.kind, fame: person.fame })
  for (const question of bundle.questions) {
    await upsert('questions', 'questionId', question.id, {
      questionId: question.id,
      prompt: question.prompt,
      topic: question.topic,
      answerType: question.answerType,
      difficulty: question.difficulty,
      answers: question.answers,
      sources: question.sources ?? [],
      notes: question.notes,
    })
  }
  for (const day of bundle.matchdays)
    await upsert('matchdays', 'slot', day.slot, { label: `Rotation ${day.slot}`, slot: day.slot, questions: day.questions })
  clearQuizCache()
  return { people: bundle.people.length, questions: bundle.questions.length, matchdays: bundle.matchdays.length }
}
