import type { GameResponse } from '@ld/pixel-pitch-core'
import { useToast } from '@ld/ui'
import { formatError } from '@/utils/format-error'
import { gameApi } from '../../api/game-api'
import { useGemConfirm } from '../../lib/use-gem-confirm'
import { useGameAction } from '../../mutations/use-game-action'
import { useGameConfig } from '../../queries/use-game'

/**
 * Buys more bench places with gems, right where they are needed (the squad, a full pack), so the player never has to
 * go to the Shop and lose their place. Shows the gem balance; hidden once the gem buys are used up. Gems are slow to
 * earn, so it asks first: the price, and the gems left after.
 */
export function BenchBuyButton({ game, onBought, className = 'btn btn-outline btn-sm h-auto min-h-11 max-w-full py-1.5 leading-tight whitespace-normal', label }: { game: GameResponse, onBought?: () => void, className?: string, /** In place of the full wording, where the row around it says what it buys (the Shop). */ label?: string }) {
  const config = useGameConfig()
  const toast = useToast()
  const buy = useGameAction(() => gameApi.buyBenchSlots())
  const { state } = game.club
  const gemConfirm = useGemConfirm(state.idle.gems)
  const { benchSlotsEach, benchSlotsMaxBuys, gems } = config.shop
  if (state.perks.benchBuys >= benchSlotsMaxBuys)
    return null
  const short = gems.benchSlots - state.idle.gems
  const left = benchSlotsMaxBuys - state.perks.benchBuys
  return (
    <>
      <button
        type="button"
        className={className}
        disabled={buy.isPending || short > 0}
        onClick={() => gemConfirm.ask({
          gems: gems.benchSlots,
          what: `${benchSlotsEach} bench places`,
          note: `Bench places can be bought ${left === 1 ? 'once more' : `${left} more times`}; selling bench players makes room for free.`,
          run: () => buy.mutate(undefined, {
            onSuccess: (response) => {
              toast.push(`Your bench holds ${response.bench} now`, 'success')
              onBought?.()
            },
            onError: error => toast.push(formatError(error), 'error'),
          }),
        })}
      >
        {label ?? (short > 0 ? `+${benchSlotsEach} places: ${gems.benchSlots} gems (${short} short)` : `+${benchSlotsEach} bench places · ${gems.benchSlots} gems (you have ${state.idle.gems})`)}
      </button>
      {gemConfirm.dialog}
    </>
  )
}
