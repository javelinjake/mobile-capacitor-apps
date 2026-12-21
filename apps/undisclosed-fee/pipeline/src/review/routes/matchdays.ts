import type { Route, Studio } from '../api'
import type { ExportOptions } from '../exporting'
import { preflight, writeExport } from '../exporting'
import { maybeNumber, maybeTexts } from '../input'
import { listLists } from '../lists'
import { ReviewError } from '../log'
import { clearDays, fillDays, getCalendar, reshuffleDay, setDay, swapOptions } from '../matchdays'
import { listsDir } from './studio'

async function exportOptions(studio: Studio): Promise<ExportOptions> {
  // Where the CLI's `export` writes too, so either way the import command is the same.
  const { pack } = studio.ctx
  const out = studio.exportDir ?? pack.dirs.out
  const lists = await listLists(studio.ctx, listsDir(studio))
  return {
    seed: studio.seed ?? pack.seed,
    out,
    command: `pnpm --filter ${pack.api} cms:import ${out}`,
    today: studio.today(),
    lists: { total: lists.length, unchecked: lists.filter(l => !l.checkedOn).length, held: lists.filter(l => !l.loaded).length },
  }
}

export const matchdayRoutes: Route[] = [
  { method: 'GET', path: '/matchdays', handle: studio => getCalendar(studio.ctx, studio.today()) },
  {
    method: 'POST',
    path: '/matchdays/fill',
    handle: async (studio, { body }) => fillDays(studio.ctx, maybeNumber(body, 'days') ?? 7, studio.today()),
  },
  {
    method: 'GET',
    path: '/matchdays/:day/swaps',
    handle: async (studio, { params, query }) => {
      const replace = query.get('replace')
      if (!replace)
        throw new ReviewError('Say which question to replace.')
      return swapOptions(studio.ctx, params.day!, replace, studio.today())
    },
  },
  {
    method: 'PUT',
    path: '/matchdays/:day',
    handle: async (studio, { params, body }) => setDay(studio.ctx, params.day!, maybeTexts(body, 'questions') ?? [], studio.today()),
  },
  {
    method: 'POST',
    path: '/matchdays/:day/reshuffle',
    handle: async (studio, { params }) => reshuffleDay(studio.ctx, params.day!, studio.today()),
  },
  {
    method: 'DELETE',
    path: '/matchdays/:day',
    handle: async (studio, { params, body }) => clearDays(studio.ctx, params.day!, studio.today(), { onwards: body.onwards === true }),
  },
  { method: 'GET', path: '/export/preflight', handle: async studio => preflight(studio.ctx, await exportOptions(studio)) },
  { method: 'POST', path: '/export', handle: async studio => writeExport(studio.ctx, await exportOptions(studio)) },
]
