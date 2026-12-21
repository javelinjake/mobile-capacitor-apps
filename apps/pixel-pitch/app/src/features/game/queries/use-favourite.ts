import type { FavouriteResponse, ReportPage, SavedReport } from '@ld/pixel-pitch-core'
import type { QueryClient, QueryKey } from '@tanstack/react-query'
import { useToast } from '@ld/ui'
import { useIsMutating, useMutation, useQueryClient } from '@tanstack/react-query'
import { telemetry } from '@/lib/telemetry/telemetry'
import { gameApi } from '../api/game-api'
import { gameKeys } from './game.keys'

// A favourite changes one match. Its star changes at once wherever that match is cached (every page of the history
// and the match itself), and if the server refuses only that match goes back: a pin on another match that was sent
// at the same time, or a page read meanwhile, is left as it is. One change per match at a time; the lists are read
// again once the last of the changes in flight has settled, so the server's count of favourites is the one shown.

type Where = Array<{ key: QueryKey, was: boolean }>

interface Pending { seq: number, favourite: boolean }

const pendingByClient = new WeakMap<QueryClient, Map<string, Pending>>()
let lastSeq = 0

function pendingOf(client: QueryClient) {
  let pending = pendingByClient.get(client)
  if (!pending) {
    pending = new Map()
    pendingByClient.set(client, pending)
  }
  return pending
}

/** Sets one match's star in every cached page and in the match itself. Returns where it changed and what it was. */
function setStar(client: QueryClient, id: string, favourite: boolean, only?: Where): Where {
  const changed: Where = []
  const keep = only && new Map(only.map(entry => [JSON.stringify(entry.key), entry]))
  for (const [key, page] of client.getQueriesData<ReportPage>({ queryKey: [...gameKeys.reports(), 'page'] })) {
    const row = page?.reports.find(entry => entry.id === id)
    if (!page || !row || row.favourite === favourite || (keep && !keep.has(JSON.stringify(key))))
      continue
    changed.push({ key, was: row.favourite })
    client.setQueryData<ReportPage>(key, { ...page, reports: page.reports.map(entry => (entry.id === id ? { ...entry, favourite } : entry)) })
  }
  const detailKey = gameKeys.report(id)
  const one = client.getQueryData<SavedReport>(detailKey)
  if (one && one.favourite !== favourite && (!keep || keep.has(JSON.stringify(detailKey)))) {
    changed.push({ key: detailKey, was: one.favourite })
    client.setQueryData<SavedReport>(detailKey, { ...one, favourite })
  }
  return changed
}

/** Puts back what a refused change set, in only the places it set it, and only where it is still showing. */
function undoStar(client: QueryClient, id: string, favourite: boolean, where: Where) {
  setStar(client, id, !favourite, where)
}

/** Whether a change to this match's star is on its way: every star for it waits, so two screens cannot cross. */
export function useFavouritePending(id: string): boolean {
  return useIsMutating({ mutationKey: gameKeys.favourite(id) }) > 0
}

/**
 * Pins a saved match, or unpins it. If the server does not confirm it (offline, the favourites full, the match gone),
 * that match's star goes back as it was and the toast says why, to try again.
 */
export function useFavourite(id: string) {
  const client = useQueryClient()
  const toast = useToast()
  return useMutation<FavouriteResponse, Error, boolean, { seq: number, where: Where }>({
    mutationKey: gameKeys.favourite(id),
    mutationFn: favourite => gameApi.setFavourite(id, favourite),
    onMutate: async (favourite) => {
      await client.cancelQueries({ queryKey: gameKeys.reports() })
      const seq = ++lastSeq
      pendingOf(client).set(id, { seq, favourite })
      return { seq, where: setStar(client, id, favourite) }
    },
    onSuccess: (response, favourite) => {
      setStar(client, id, response.favourite)
      telemetry.track('match_favourite', { pinned: favourite })
    },
    onError: (error, favourite, context) => {
      if (context && pendingOf(client).get(id)?.seq === context.seq)
        undoStar(client, id, favourite, context.where)
      toast.push(error.message || 'That did not save. Try again.', 'error')
    },
    onSettled: (_response, _error, _favourite, context) => {
      const pending = pendingOf(client)
      if (context && pending.get(id)?.seq === context.seq)
        pending.delete(id)
      // The favourites list gains or loses the match, and an unpinned match may have dropped out of the history.
      if (pending.size === 0)
        return client.invalidateQueries({ queryKey: gameKeys.reports() })
    },
  })
}
