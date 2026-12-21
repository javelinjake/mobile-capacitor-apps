import type { SourceAdapter } from '../types'

/**
 * Fame from how many Wikipedias write about something, read off the entity itself, so it costs no requests. Rougher
 * than page views: use it where views have not been fetched.
 */
export function sitelinksAdapter(key = 'sitelinks'): SourceAdapter {
  return {
    id: 'sitelinks',
    provides: ['fame'],
    isConfigured: () => true,
    async* loadFame(entities) {
      yield entities.map(e => ({ entityId: e.id, raw: Number(e.meta[key] ?? 0) }))
    },
  }
}
