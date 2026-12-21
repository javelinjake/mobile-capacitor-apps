import type { SourceAdapter } from '../types'
import type { PoliteHttp } from './http'
import { HttpError } from './http'

/** Monthly views start here. */
export const PAGEVIEWS_FROM = '20150701'

export interface PageviewsOptions {
  http: PoliteHttp
  /** Which `meta` key holds the article title. */
  titleKey?: string
  project?: string
  /** The last day of the window, YYYYMMDD. */
  until: string
  batch?: number
  /** Which numeric `meta` key says how prominent an entity is: the most prominent are looked up first. */
  orderKey?: string
  /** Stop after this many lookups; the rest wait for another run. */
  maxLookups?: number
}

export async function monthlyAverage(options: PageviewsOptions, title: string): Promise<number | null> {
  const article = encodeURIComponent(title.replace(/ /g, '_'))
  const url = `https://wikimedia.org/api/rest_v1/metrics/pageviews/per-article/${options.project ?? 'en.wikipedia.org'}/all-access/user/${article}/monthly/${PAGEVIEWS_FROM}/${options.until}`
  try {
    const { items } = await options.http.json<{ items: Array<{ views: number }> }>(url)
    return items.length === 0 ? null : Math.round(items.reduce((sum, item) => sum + item.views, 0) / items.length)
  }
  catch (error) {
    if (error instanceof HttpError && error.status === 404)
      return null
    throw error
  }
}

/** Fame from Wikipedia traffic: the average monthly views over the whole window, scaled by the fame step. */
export function pageviewsAdapter(options: PageviewsOptions): SourceAdapter {
  const titleKey = options.titleKey ?? 'article'
  return {
    id: 'pageviews',
    provides: ['fame'],
    isConfigured: () => true,
    async* loadFame(entities) {
      const size = options.batch ?? 20
      // Only what has a title is looked up. About the rest this source says nothing, and another may know better.
      const rank = (meta: Record<string, unknown>) => Number(meta[options.orderKey ?? 'sitelinks'] ?? 0)
      const known = entities.filter(e => typeof e.meta[titleKey] === 'string')
        .sort((a, b) => rank(b.meta) - rank(a.meta))
        .slice(0, options.maxLookups)
      for (let at = 0; at < known.length; at += size) {
        const batch = []
        for (const entity of known.slice(at, at + size))
          batch.push({ entityId: entity.id, raw: await monthlyAverage(options, entity.meta[titleKey] as string) ?? 0 })
        yield batch
      }
    },
  }
}
