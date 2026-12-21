import type { SourceFactory } from '../types'
import { pageviewsAdapter } from '@ld/ingest'

/** The last day of the last whole month before `now`, as YYYYMMDD. */
export const lastMonthEnd = (now: Date): string => new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 0)).toISOString().slice(0, 10).replace(/-/g, '')

const factory: SourceFactory = deps => pageviewsAdapter({
  http: deps.wikimedia,
  until: lastMonthEnd(deps.now),
  maxLookups: Number(deps.env.PIPELINE_PAGEVIEWS_LIMIT ?? deps.config.pageviews.maxLookups),
})

export default factory
