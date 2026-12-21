import type { HistoryFilter, ReportPage, SavedReport } from '@ld/pixel-pitch-core'
import type { QueryClient } from '@tanstack/react-query'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { gameApi } from '../api/game-api'
import { refusalCode, refused } from '../lib/refused'
import { readableReport } from '../replays/available'
import { gameKeys } from './game.keys'

// The club's saved match reports. Kept in the persisted cache, so a report seen once opens offline; every game answer
// marks them stale (`takeAnswer`).

/** A page of saved matches, newest first. */
export function useReportPage(filter: HistoryFilter, page = 1) {
  return useQuery<ReportPage>({ queryKey: gameKeys.reportPage(filter, page), queryFn: () => gameApi.readReports(filter, page), staleTime: 60_000 })
}

/** The server said this match is not kept any more (pruned from the history, perhaps on another device). */
export const REPORT_GONE = 'report-gone'

/** Takes a match that is gone out of every cached page, and reads the pages again. */
function forgetReport(client: QueryClient, id: string) {
  client.setQueriesData<ReportPage>({ queryKey: [...gameKeys.reports(), 'page'] }, page => (page && page.reports.some(row => row.id === id) ? { ...page, reports: page.reports.filter(row => row.id !== id) } : page))
  void client.invalidateQueries({ queryKey: [...gameKeys.reports(), 'page'] })
}

/** A saved match as this app can show it (`readableReport`); kept raw in the cache. */
const readable = (saved: SavedReport | null) => (saved ? { ...saved, report: readableReport(saved.report) } : saved)

/**
 * One saved match, or null once the server has said it is not kept: that answer replaces a copy cached before, so a
 * pruned match does not stay on screen. A failure that is not an answer (offline, the server down) keeps the copy
 * that was loaded before, readable, and is an error to try again. Not asked for until there is an id.
 */
export function useMatchReport(id: string | null) {
  const client = useQueryClient()
  return useQuery<SavedReport | null>({
    queryKey: gameKeys.report(id ?? ''),
    queryFn: async () => {
      try {
        return await gameApi.readReport(id!)
      }
      catch (error) {
        if (refusalCode(error) !== REPORT_GONE)
          throw error
        forgetReport(client, id!)
        return null
      }
    },
    select: readable,
    enabled: id !== null,
    staleTime: 60_000,
    retry: (count, error) => count < 1 && !refused(error),
  })
}
