// Copy this folder to sources/<id>/, write the mapping, add `<id>: { enabled: true, trust: 2 }` to
// pipeline.config.ts, and run the contract test against recorded responses (tests/contract.spec.ts). No step changes.
import type { SourceAdapter } from '@ld/ingest'
import type { SourceFactory } from '../types'

const SOURCE = 'template'

export function templateAdapter(): SourceAdapter {
  return {
    id: SOURCE,
    // Only what is written below: 'entities', 'facts', 'fame', 'verify'.
    provides: ['entities', 'facts'],
    isConfigured: env => !!env.TEMPLATE_API_KEY,
    async* load(_scope, cursor) {
      // Yield one resumable page at a time, with the cursor that follows it.
      if (cursor?.done)
        return
      yield { entities: [], facts: [], cursor: { done: true } }
    },
  }
}

const factory: SourceFactory = () => templateAdapter()

export default factory
