import type { SourceAdapter } from '@ld/ingest'
import type { ContentBundle } from '@ld/undisclosed-fee-core'
import type { SourceFactory } from '../types'

export const SOURCE = 'seed'

/**
 * The people already in the game. Loading them keeps their ids and their hand-set fame, so an export does not rename
 * or demote anyone a player has met.
 */
export function seedAdapter(content: ContentBundle, options: { whole?: boolean } = {}): SourceAdapter {
  const fame = new Map(content.people.map(p => [p.id, p.fame]))
  return {
    id: SOURCE,
    // For a sport whose seed is all it has (`seedQuestions`), the seed stands in as its fact source, with no facts.
    provides: options.whole ? ['entities', 'facts', 'fame'] : ['entities', 'fame'],
    isConfigured: () => true,
    async* load(_scope, cursor) {
      if (cursor?.done)
        return
      yield {
        entities: content.people.map(p => ({ source: SOURCE, externalId: p.id, kind: 'person', name: p.name, aliases: p.aliases, meta: { seedId: p.id, seedKind: p.kind, gameFame: p.fame } })),
        facts: [],
        cursor: { done: true },
      }
    },
    async* loadFame(entities) {
      yield entities.flatMap((e) => {
        const known = fame.get(e.externalIds[SOURCE] ?? '')
        return known === undefined ? [] : [{ entityId: e.id, fame: known }]
      })
    },
  }
}

const factory: SourceFactory = deps => seedAdapter(deps.pack.seed, { whole: deps.pack.seedQuestions })

export default factory
