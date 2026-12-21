import type { GameResponse } from '@ld/pixel-pitch-core'
import type { SquadCard } from '../../lib/club'
import { canUpgrade } from '@ld/pixel-pitch-core'
import { useToast } from '@ld/ui'
import { useQueryClient } from '@tanstack/react-query'
import { formatError } from '@/utils/format-error'
import { gameApi } from '../../api/game-api'
import { useGameAction } from '../../mutations/use-game-action'
import { gameKeys } from '../../queries/game.keys'
import { useGameConfig } from '../../queries/use-game'

/**
 * In a sale, the ticked players who are ready to merge: merging is free and a star higher, and a sold card takes its
 * copies with it. "Merge first" takes them out of the sale at the tap (the player chose to keep them, so no failure can
 * put one back in), then merges each as far as its copies go. While it runs `onBusy` says so, for the sale button to
 * wait. If one upgrade fails, the club is fetched again, so the list shows what did merge. Selling anyway stays possible.
 */
export function MergeFirst({ ready, onKeep, onBusy }: { ready: readonly SquadCard[], onKeep: (cardIds: string[]) => void, onBusy?: (busy: boolean) => void }) {
  const config = useGameConfig()
  const toast = useToast()
  const client = useQueryClient()
  const mergeAll = useGameAction(async (cardIds: string[]) => {
    let last: GameResponse | null = null
    for (const cardId of cardIds) {
      let stars = ready.find(entry => entry.card.id === cardId)?.card.stars
      for (let guard = 0; guard < config.cards.maxStars; guard++) {
        last = await gameApi.upgrade(cardId, stars)
        const card = last.cards.find(entry => entry.id === cardId)
        if (!card || !canUpgrade(card, config))
          break
        stars = card.stars
      }
    }
    return last!
  })
  if (ready.length === 0)
    return null
  const names = ready.slice(0, 3).map(entry => entry.player.name).join(', ') + (ready.length > 3 ? ` and ${ready.length - 3} more` : '')
  return (
    <section className="flex items-center gap-3 bg-base-100 p-3 shadow-[inset_0_0_0_3px_var(--color-success)]" aria-label="Merge first">
      <span className="min-w-0 flex-1">
        <span className="block font-bold text-success">{`${names} ${ready.length === 1 ? 'is' : 'are'} ready to merge`}</span>
        <span className="block text-sm text-muted">Merge first: free, and a star higher. Selling loses the copies.</span>
      </span>
      <button
        type="button"
        className="btn btn-success btn-sm min-h-11 shrink-0 px-4"
        disabled={mergeAll.isPending}
        onClick={() => {
          const ids = ready.map(entry => entry.card.id)
          const first = ready[0].player.name
          onKeep(ids)
          onBusy?.(true)
          mergeAll.mutate(ids, {
            onSuccess: () => toast.push(ids.length === 1 ? `Merged ${first}` : `Merged ${ids.length} players`, 'success'),
            onError: (error) => {
              toast.push(formatError(error), 'error')
              // Some may have merged before the error: fetch the club again.
              void client.invalidateQueries({ queryKey: gameKeys.club() })
            },
            onSettled: () => onBusy?.(false),
          })
        }}
      >
        {ready.length === 1 ? 'Merge' : `Merge ${ready.length}`}
      </button>
    </section>
  )
}
