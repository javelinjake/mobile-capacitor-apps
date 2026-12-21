import type { GameResponse } from '@ld/pixel-pitch-core'
import { rollbackOwned } from '@ld/utils/object/rollback-owned'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { gameKeys } from '../queries/game.keys'
import { writeClub } from '../queries/write-club'

/**
 * Runs one game action. The server's answer is the new club, so it replaces the cached one (unless a newer one is
 * there already: `writeClub`); matches it played refresh the results list. `optimistic` shows a change (a lineup edit)
 * before the server confirms it.
 *
 * If it fails, only what the optimistic change still owns is undone (`rollbackOwned`): a newer club from the server (a
 * reward, a poll) is kept whole, balance, squad and careers, since the server never had the edit; another edit made on
 * top keeps its own change. The club is then read again, since the failure may mean the server's club has moved on.
 */
export function useGameAction<Input, Output extends GameResponse = GameResponse>(run: (input: Input) => Promise<Output>, optimistic?: (current: GameResponse, input: Input) => GameResponse) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: run,
    onMutate: async (input) => {
      if (!optimistic)
        return { previous: undefined, shown: undefined }
      await client.cancelQueries({ queryKey: gameKeys.club() })
      const previous = client.getQueryData<GameResponse | null>(gameKeys.club())
      if (!previous)
        return { previous: undefined, shown: undefined }
      client.setQueryData(gameKeys.club(), optimistic(previous, input))
      // What the cache really holds: it keeps unchanged parts of the old club (structural sharing), so ownership is
      // judged against this, not the object `optimistic` returned.
      const shown = client.getQueryData<GameResponse | null>(gameKeys.club()) ?? undefined
      return { previous, shown }
    },
    onError: (_error, _input, context) => {
      if (!context?.previous || !context.shown)
        return
      const { previous, shown } = context
      const current = client.getQueryData<GameResponse | null>(gameKeys.club())
      // Another account's club, or none: nothing of this edit is there to undo. A newer version came from the server,
      // which never had this edit: it is kept whole.
      if (current && current.club.id === previous.club.id && current.club.version === previous.club.version)
        client.setQueryData(gameKeys.club(), rollbackOwned(previous, shown, current))
      void client.invalidateQueries({ queryKey: gameKeys.club() })
    },
    onSuccess: response => void writeClub(client, response),
  })
}
