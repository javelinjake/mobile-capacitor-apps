import type { AnyTaps, GameResponse, GauntletLadderId, GauntletMatch, GauntletRun, GauntletView } from '@ld/pixel-pitch-core'
import type { FinishOutcome } from './gauntlet-finish'
import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useRef, useState } from 'react'
import { gameApi } from '../api/game-api'
import { gameKeys } from '../queries/game.keys'
import { writeClub } from '../queries/write-club'
import { finishReliably } from './gauntlet-finish'

/** A ladder's run in the match's own week: this week's, or last week's once Monday's reset has passed. */
export function runOfWeek(view: GauntletView, ladder: GauntletLadderId, week: number): GauntletRun | null {
  const entry = view.ladders.find(item => item.ladder === ladder)
  return (view.week === week ? entry?.run : view.week === week + 1 ? entry?.lastWeekRun : null) ?? null
}

/**
 * Finishes Gauntlet matches on one ladder (`finishReliably`): the match's own id and week, its one key, tries again
 * while the screen is open, and the saved run read back when the answer is not the result. The club in the cache is
 * the answer's, or read again when the result came from the saved run. `retrying` is true while a try has failed and
 * another is waiting.
 */
export function useGauntletFinish(ladder: GauntletLadderId, clubId: number) {
  const client = useQueryClient()
  const open = useRef(true)
  const [retrying, setRetrying] = useState(false)
  useEffect(() => {
    open.current = true
    return () => {
      open.current = false
    }
  }, [])

  const finish = useCallback(async (match: Pick<GauntletMatch, 'id' | 'week'>, taps: AnyTaps | null): Promise<FinishOutcome> => {
    const active = () => open.current && client.getQueryData<GameResponse>(gameKeys.club())?.club.id === clubId
    const outcome = await finishReliably(match, taps, {
      clubId,
      send: (key, sent) => gameApi.finishGauntlet({ ladder, matchId: match.id, week: match.week, taps: sent }, key),
      read: async () => runOfWeek(await client.fetchQuery({ queryKey: gameKeys.gauntlet(), queryFn: gameApi.readGauntlet, staleTime: 0 }), ladder, match.week),
      wait: ms => new Promise(resolve => setTimeout(resolve, ms)),
      active,
      onRetry: () => setRetrying(true),
    })
    if (!active())
      return { kind: 'stopped' }
    setRetrying(false)
    if (outcome.kind === 'finished') {
      if (outcome.response)
        writeClub(client, outcome.response)
      else
        void client.invalidateQueries({ queryKey: gameKeys.club() })
    }
    return outcome
  }, [client, ladder, clubId])

  return { finish, retrying }
}
