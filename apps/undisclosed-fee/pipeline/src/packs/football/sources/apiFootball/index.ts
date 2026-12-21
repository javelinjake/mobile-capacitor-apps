import type { SourceFactory } from '../../../../sources/types'
import { politeHttp } from '@ld/ingest'
import { apiFootballAdapter, BASE } from './adapter'
import { baseUrl, meteredFetch } from './http'

const whole = (value: string | undefined) => (value && /^\d+$/.test(value) ? Number(value) : undefined)

// Its allowance is small and counted by the minute and the day, so it has its own pace (under ten a minute) and
// stops before the day's allowance runs out. API_FOOTBALL_KEEP sets how many to keep back (default 10);
// API_FOOTBALL_MAX_REQUESTS caps one run; API_FOOTBALL_MAX_PAGE is the last page the plan allows (3 on the free plan).
const factory: SourceFactory = (deps) => {
  const meter = meteredFetch({ keep: whole(deps.env.API_FOOTBALL_KEEP), max: whole(deps.env.API_FOOTBALL_MAX_REQUESTS), log: deps.log })
  return apiFootballAdapter({
    http: politeHttp({ userAgent: 'quiz-question-pipeline/0.1', minIntervalMs: 6500, attempts: 2, fetch: meter.fetch, log: deps.log }),
    key: () => deps.env.API_FOOTBALL_KEY,
    base: baseUrl(deps.env.API_FOOTBALL_URL, BASE),
    maxPage: whole(deps.env.API_FOOTBALL_MAX_PAGE),
    log: deps.log,
  })
}

export default factory
