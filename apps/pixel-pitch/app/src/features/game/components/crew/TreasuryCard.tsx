import type { CrewCard, GameResponse } from '@ld/pixel-pitch-core'
import { treasuryLevel } from '@ld/pixel-pitch-core'
import { useToast } from '@ld/ui'
import { formatPercent } from '@ld/utils/number/format-number'
import { useQueryClient } from '@tanstack/react-query'
import { formatError } from '@/utils/format-error'
import { crewApi } from '../../api/crew-api'
import { useGameAction } from '../../mutations/use-game-action'
import { crewKeys } from '../../queries/use-crew'
import { useGameConfig } from '../../queries/use-game'

const GIFTS = [10_000, 50_000, 250_000]
const amount = (value: number) => value.toLocaleString('en-GB')

/**
 * The crew treasury: what the members have given in all, the level it has reached, what the next one needs, and
 * buttons to give coins. Every level makes the coins in the crew's chests bigger for everyone.
 */
export function TreasuryCard({ crew, game }: { crew: CrewCard, game: GameResponse }) {
  const config = useGameConfig()
  const toast = useToast()
  const client = useQueryClient()
  const total = crew.treasury ?? 0
  const level = treasuryLevel(total, config)
  const give = useGameAction((coins: number) => crewApi.giveToTreasury(coins))
  const coins = game.club.state.coins
  return (
    <section className="flex flex-col gap-2 bg-base-100 p-3 shadow-[inset_0_0_0_2px_var(--color-slate)]" aria-label="Crew treasury">
      <div className="flex items-baseline justify-between">
        <span className="pp-label">Crew treasury</span>
        <span className="text-sm tabular-nums">{`Level ${level.level} of ${config.crews.treasury.levels.length}`}</span>
      </div>
      <span className="text-xl font-bold text-primary tabular-nums">{`${amount(total)} coins`}</span>
      <span className="text-sm text-muted">
        {level.chestBonus > 0 ? `Crew chests hold ${formatPercent(level.chestBonus, { signed: true })} coins. ` : ''}
        {level.next ? `${amount(level.next.coins - total)} more for level ${level.level + 1}: chests ${formatPercent(level.next.chestBonus, { signed: true })} coins.` : 'The top level.'}
      </span>
      {level.next
        ? (
            <div className="h-2 bg-base-200" role="progressbar" aria-label="Towards the next level" aria-valuenow={total} aria-valuemin={0} aria-valuemax={level.next.coins}>
              <div className="h-2 bg-primary" style={{ width: `${Math.min(100, (total / level.next.coins) * 100)}%` }} />
            </div>
          )
        : null}
      <div className="grid grid-cols-3 gap-1.5">
        {GIFTS.map(gift => (
          <button
            key={gift}
            type="button"
            className="btn btn-outline btn-sm min-h-11"
            aria-label={`Give ${amount(gift)} coins to the treasury`}
            disabled={give.isPending || coins < gift}
            onClick={() => give.mutate(gift, {
              onSuccess: () => {
                toast.push(`You gave ${amount(gift)} coins to the crew.`, 'success')
                void client.invalidateQueries({ queryKey: crewKeys.status() })
              },
              onError: error => toast.push(formatError(error), 'error'),
            })}
          >
            {`Give ${gift >= 1000 ? `${gift / 1000}k` : gift}`}
          </button>
        ))}
      </div>
      <span className="text-xs text-muted">Coins given are the crew's for good.</span>
    </section>
  )
}
