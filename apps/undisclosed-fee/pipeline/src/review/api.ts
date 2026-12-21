import type { PoliteHttp } from '@ld/ingest'
import type { ContentBundle } from '@ld/undisclosed-fee-core'
import type { FullContext } from '../context'
import type { Body } from './input'
import type { Jobs } from './jobs'
import { asBody } from './input'
import { ReviewError } from './log'
import { listRoutes } from './routes/lists'
import { matchdayRoutes } from './routes/matchdays'
import { peopleRoutes } from './routes/people'
import { questionRoutes } from './routes/questions'
import { studioRoutes } from './routes/studio'

// The review screens' API as plain functions: Studio's server hands each request here, and tests call it directly.

export interface ApiRequest {
  method: string
  /** The path after `/api`, such as `/questions/abc`. */
  path: string
  query: URLSearchParams
  body?: unknown
}

export interface ApiResponse {
  status: number
  body: unknown
}

export interface Studio {
  ctx: FullContext
  jobs: Jobs
  /** Today's game day, YYYY-MM-DD: matchdays before it are played and locked. */
  today: () => string
  /** For looking people up on Wikidata. Without it, that part of Studio says it cannot. */
  wikimedia?: PoliteHttp
  /** Where the list files are; the repository's own folder unless a test says otherwise. */
  listsDir?: URL
  /** The game's own content, which an export keeps; the repository's unless a test says otherwise. */
  seed?: ContentBundle
  /** Where an export writes; the pipeline's `out/` folder unless a test says otherwise. */
  exportDir?: string
}

export interface Call {
  params: Record<string, string>
  query: URLSearchParams
  body: Body
}

export interface Route {
  method: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE'
  /** Such as `/questions/:id/answers/:entityId`. */
  path: string
  /** Allowed while a job runs (reads, and starting the job itself is refused by the runner). */
  duringJob?: boolean
  handle: (studio: Studio, call: Call) => Promise<unknown>
}

interface Compiled extends Route {
  pattern: RegExp
  keys: string[]
}

function compile(route: Route): Compiled {
  const keys: string[] = []
  const source = route.path.replace(/:(\w+)/g, (_, key: string) => {
    keys.push(key)
    return '([^/]+)'
  })
  return { ...route, pattern: new RegExp(`^${source}/?$`), keys }
}

const ROUTES: Compiled[] = [...studioRoutes, ...questionRoutes, ...peopleRoutes, ...listRoutes, ...matchdayRoutes].map(compile)

/** Adds the routes of another part of Studio. */
export function addRoutes(routes: Route[]): void {
  ROUTES.push(...routes.map(compile))
}

export async function route(studio: Studio, request: ApiRequest): Promise<ApiResponse> {
  const method = request.method.toUpperCase()
  let pathFound = false
  for (const r of ROUTES) {
    const match = r.pattern.exec(request.path)
    if (!match)
      continue
    pathFound = true
    if (r.method !== method)
      continue
    try {
      const writes = method !== 'GET'
      if (writes && !r.duringJob && studio.jobs.running)
        throw new ReviewError('A job is running. Changes wait until it has finished.', 409)
      const params = Object.fromEntries(r.keys.map((key, i) => [key, decodeURIComponent(match[i + 1]!)]))
      const body = await r.handle(studio, { params, query: request.query, body: asBody(request.body) })
      return { status: body === undefined ? 204 : 200, body: body ?? null }
    }
    catch (error) {
      if (error instanceof ReviewError)
        return { status: error.status, body: { error: error.message } }
      studio.ctx.log(`Studio: ${request.method} ${request.path} failed: ${error instanceof Error ? error.stack ?? error.message : String(error)}`)
      return { status: 500, body: { error: error instanceof Error ? error.message : 'Something went wrong.' } }
    }
  }
  return pathFound ? { status: 405, body: { error: `${method} is not allowed here.` } } : { status: 404, body: { error: `Nothing at ${request.path}.` } }
}
