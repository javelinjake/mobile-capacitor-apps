import type { Route, Studio } from '../api'
import { ingest, loadFame, mergeFacts, reconcile } from '@ld/ingest'
import { folderUrl, readLists } from '../../sources/lists/format'
import { check } from '../../steps/check'
import { generate } from '../../steps/generate'
import { applyLists } from '../../steps/lists'
import { score } from '../../steps/score'
import { shares } from '../../steps/shares'
import { verify } from '../../steps/verify'
import { maybeNumber, queryNumber, queryText } from '../input'
import { listCounts } from '../lists'
import { recent, ReviewError } from '../log'
import { searchEntities } from '../read'
import { facets, summary } from '../summary'
import { undo } from '../undo'

/** Jobs a screen can start, each a chain of pipeline steps. More are added by the parts that need them. */
export interface Job {
  label: string
  run: (studio: Studio) => Promise<unknown>
  /** Remake questions after it (the sport's own jobs, such as football's Wikipedia reading). */
  rebuild?: boolean
  /** For a sport's own job: the button on Studio's home screen and a line on what it does. */
  button?: { label: string, about: string }
}

/** The sport's hand-kept list files, or the folder Studio was given (a copy, for trying things). */
export const listsDir = (studio: Studio) => studio.listsDir ?? folderUrl(studio.ctx.pack.dirs.lists)

const QUESTION_STEPS = [generate, score, shares, verify, check]

/** Sources whose records live in the repository. */
const LOCAL_SOURCES = ['seed', 'lists']

/** Fame sources that read what is already stored rather than asking a service. */
export const OFFLINE_FAME = ['seed', 'sitelinks']

/**
 * Reads the list files again, joins people up from every record (using duplicate decisions and anything added), then
 * remakes questions.
 */
export const APPLY: Job = {
  label: 'Joining people up and rebuilding',
  async run({ ctx, ...studio }) {
    const active = (id: string) => ctx.registry.active.some(a => a.id === id)
    const lists = active('lists')
    // The sources kept in the repository are read again: a changed list names other clubs and grounds, and the game's
    // own people carry the fame a possible duplicate is checked against. Neither asks a service.
    for (const source of LOCAL_SOURCES.filter(active))
      await ingest(ctx, { scope: { name: 'studio' }, source, fresh: true })
    await reconcile(ctx)
    await mergeFacts(ctx)
    if (lists)
      await applyLists(ctx, { lists: readLists(ctx.pack, listsDir({ ctx, ...studio })) })
    // Wikipedia pageviews take seconds a person, so a rebuild here uses only what needs no lookups (the game's own
    // figures and Wikipedia's sitelinks). The next full pipeline run fills in pageviews.
    await loadFame(ctx, { sources: OFFLINE_FAME })
    for (const step of QUESTION_STEPS)
      await step(ctx)
  },
}

export const JOBS: Record<string, Job> = {
  questions: {
    label: 'Rebuilding questions',
    async run({ ctx }) {
      for (const step of QUESTION_STEPS)
        await step(ctx)
    },
  },
  apply: APPLY,
}

export const studioRoutes: Route[] = [
  { method: 'GET', path: '/summary', handle: async studio => ({ ...await summary(studio.ctx), lists: listCounts(listsDir(studio)) }) },
  { method: 'GET', path: '/facets', handle: ({ ctx }) => facets(ctx) },
  {
    method: 'GET',
    path: '/entities',
    handle: ({ ctx }, { query }) => searchEntities(ctx, queryText(query, 'q') ?? '', { kind: queryText(query, 'kind'), limit: queryNumber(query, 'limit') }),
  },
  { method: 'GET', path: '/history', handle: ({ ctx }, { query }) => recent(ctx.db, Math.min(200, queryNumber(query, 'limit') ?? 50)) },
  {
    method: 'POST',
    path: '/undo',
    handle: async ({ ctx }, { body }) => ({ undone: await undo(ctx, maybeNumber(body, 'id')) }),
  },
  { method: 'GET', path: '/jobs/current', handle: async ({ jobs }, { query }) => jobs.view(queryNumber(query, 'from') ?? 0) },
  {
    method: 'POST',
    path: '/jobs/:name',
    duringJob: true,
    handle: async (studio, { params }) => {
      const job = JOBS[params.name!] ?? studio.ctx.pack.jobs?.[params.name!]
      if (!job)
        throw new ReviewError(`There is no job ${params.name}.`, 404)
      return studio.jobs.start(params.name!, job.label, async () => {
        await job.run(studio)
        if (job.rebuild)
          await JOBS.questions!.run(studio)
      })
    },
  },
]
