import type { LanguageModel } from '@ld/ingest'
import type { SportPack } from './pack'

// The two things an AI model is asked. It advises only: it never adds an answer and never counts as a source.

/** Who plays: "UK football fans". */
const fansOf = (pack: SportPack) => pack.words?.fans ?? `UK ${pack.id} fans`

const system = (pack: SportPack) => `You help check ${pack.id} quiz questions for a game played by ${fansOf(pack)}. Answer only with the requested JSON.`

const object = (properties: Record<string, unknown>) => ({ type: 'object', additionalProperties: false, required: Object.keys(properties), properties })

/** How likely a typical UK fan is to say each name for the prompt, 1 to 5. Names it does not rate are left out. */
export async function rateRelevance(model: LanguageModel, pack: SportPack, prompt: string, names: string[]): Promise<Map<string, number>> {
  const { ratings } = await model.json<{ ratings: Array<{ name: string, rating: number }> }>({
    system: system(pack),
    prompt: `Question: ${prompt}\n\nRate each answer from 1 to 5 on one thing: how likely a typical fan is to say this name here (1 almost nobody, 5 the first name most think of). Repeat each name exactly.\n\n${names.join('\n')}`,
    schema: object({ ratings: { type: 'array', items: object({ name: { type: 'string' }, rating: { type: 'integer', enum: [1, 2, 3, 4, 5] } }) } }),
  })
  return new Map(ratings.filter(r => names.includes(r.name) && r.rating >= 1 && r.rating <= 5).map(r => [r.name, r.rating]))
}

/** Well-known valid answers the model thinks the list lacks. Each only sends the question to a person. */
export async function missingAnswers(model: LanguageModel, pack: SportPack, prompt: string, notes: string | null, names: string[]): Promise<string[]> {
  const { missing } = await model.json<{ missing: string[] }>({
    system: system(pack),
    prompt: `Question: ${prompt}${notes ? `\nRules: ${notes}` : ''}\n\nThese answers are accepted:\n${names.join('\n')}\n\nWhich well-known valid answers appear to be missing? Name only ones you are confident are correct. An empty list is a good answer.`,
    schema: object({ missing: { type: 'array', items: { type: 'string' } } }),
  })
  return missing.filter(name => !names.includes(name))
}
