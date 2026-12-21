import type { GameResponse, GauntletView } from '@ld/pixel-pitch-core'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect } from 'react'
import { gameApi } from '../api/game-api'
import { gameKeys } from '../queries/game.keys'
import { useServerNow } from './server-clock'

/** While a copy from a week that has ended is all there is, ask again this often (the reset can be a second late). */
const TURNED_RETRY_MS = 5_000

/** Whether a Gauntlet copy's week has ended by `now` (the server's clock): it is last week's, not this week's. */
export const gauntletWeekTurned = (view: Pick<GauntletView, 'resetsAt'> | undefined, now: number) => view !== undefined && now >= view.resetsAt

/**
 * The Gauntlet's week (theme, reset, each ladder's run and tables), shared by every screen that shows it. Read again
 * when the week turns over on the server's clock (Monday, UK midnight), every few seconds until the new week has come,
 * and when the app comes back to the front. `current` is the copy only while its week is still on: a cached copy
 * from last week is not drawn as this week's (`docs/mobile-ux.md`, Time). `refresh` asks again now.
 */
export function useGauntletView(game: GameResponse, options: { enabled?: boolean, staleTime?: number } = {}) {
  const client = useQueryClient()
  const now = useServerNow(game)
  const enabled = options.enabled ?? true
  const query = useQuery({ queryKey: gameKeys.gauntlet(), queryFn: gameApi.readGauntlet, staleTime: options.staleTime ?? 15_000, enabled })
  const refresh = useCallback(() => void client.invalidateQueries({ queryKey: gameKeys.gauntlet() }), [client])
  const turned = gauntletWeekTurned(query.data, now)

  useEffect(() => {
    if (!turned || !enabled)
      return
    refresh()
    const retry = setInterval(refresh, TURNED_RETRY_MS)
    return () => clearInterval(retry)
  }, [turned, enabled, refresh])

  useEffect(() => {
    if (!enabled)
      return
    const back = () => {
      if (document.visibilityState === 'visible')
        refresh()
    }
    document.addEventListener('visibilitychange', back)
    return () => document.removeEventListener('visibilitychange', back)
  }, [enabled, refresh])

  return { query, view: query.data, current: turned ? undefined : query.data, turned, refresh, now }
}
