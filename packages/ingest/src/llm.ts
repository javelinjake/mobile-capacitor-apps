import Anthropic from '@anthropic-ai/sdk'

export interface JsonRequest {
  system: string
  prompt: string
  /** A JSON Schema; every object needs `additionalProperties: false` and `required`. */
  schema: Record<string, unknown>
}

/** An AI model, asked for JSON. It is an adviser: nothing it says counts as a source. */
export interface LanguageModel {
  name: string
  json: <T>(request: JsonRequest) => Promise<T>
}

export const DEFAULT_AI_MODEL = 'claude-opus-5-5'

export function anthropicModel(model = DEFAULT_AI_MODEL, client: Anthropic = new Anthropic()): LanguageModel {
  return {
    name: `anthropic:${model}`,
    async json<T>(request: JsonRequest) {
      const response = await client.beta.messages.create({
        model,
        max_tokens: 16_000,
        // A refused request is re-run on another model inside the same call.
        betas: ['server-side-fallback-2026-07-01'],
        fallbacks: 'default',
        system: request.system,
        output_config: { effort: 'medium', format: { type: 'json_schema', schema: request.schema } },
        messages: [{ role: 'user', content: request.prompt }],
      })
      if (response.stop_reason !== 'end_turn')
        throw new Error(`The model did not finish: ${response.stop_reason}`)
      const text = response.content.flatMap(block => (block.type === 'text' ? [block.text] : [])).join('')
      return JSON.parse(text) as T
    },
  }
}

/** The model the environment names, or null: AI is off unless `PIPELINE_AI_PROVIDER` is set. */
export function modelFromEnv(env: Record<string, string | undefined>): LanguageModel | null {
  const provider = env.PIPELINE_AI_PROVIDER
  if (!provider || provider === 'none')
    return null
  if (provider !== 'anthropic')
    throw new Error(`Unknown PIPELINE_AI_PROVIDER "${provider}". Known: anthropic, none.`)
  return anthropicModel(env.PIPELINE_AI_MODEL || DEFAULT_AI_MODEL)
}
