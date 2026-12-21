import type { RawEntity, SourceAdapter } from '@ld/ingest'
import type { SourceFactory } from '../types'
import type { ListFile } from './format'
import { slug } from '@ld/ingest'
import { readLists } from './format'

export const SOURCE = 'lists'

/**
 * Hand-kept lists. The countries, clubs and grounds they name become entities here. People are not created from a
 * name alone: the lists step matches them to people another source has described.
 */
export function listsAdapter(read: () => ListFile[]): SourceAdapter {
  return {
    id: SOURCE,
    provides: ['entities'],
    isConfigured: () => true,
    async* load(_scope, cursor) {
      if (cursor?.done)
        return
      const entities = new Map<string, RawEntity>()
      for (const list of read()) {
        if (list.memberKind === 'person')
          continue
        for (const member of list.members) {
          const externalId = `${list.memberKind}:${slug(member.name)}`
          entities.set(externalId, { source: SOURCE, externalId, kind: list.memberKind, name: member.name, meta: member.detail?.article ? { article: member.detail.article } : {} })
        }
      }
      yield { entities: [...entities.values()], facts: [], cursor: { done: true } }
    },
  }
}

const factory: SourceFactory = deps => listsAdapter(() => readLists(deps.pack))

export default factory
