import type { GameResponse, Player } from '@ld/pixel-pitch-core'
import { BottomSheet } from '@ld/mobile-ui'
import { dayIndex, transferOffer, transferPrice, transfersNow } from '@ld/pixel-pitch-core'
import { useToast } from '@ld/ui'
import { useState } from 'react'
import { formatError } from '@/utils/format-error'
import { gameApi } from '../../api/game-api'
import { kitOf } from '../../lib/club'
import { RARITY_LABEL, RARITY_TEXT } from '../../lib/packs'
import { useGameAction } from '../../mutations/use-game-action'
import { useCatalogue, useGameConfig } from '../../queries/use-game'
import { Icon, PlayerSprite } from '../sprites'
import { NationFlag } from '../squad/Chemistry'
import { TransferPlayerSheet } from './TransferPlayerSheet'

/**
 * The transfer list: today's named players for this club at fixed prices, so a player can buy the copies a card needs
 * for its next star. Two a day, and two Stars or Legends a week. A player already in the squad shows as a copy.
 * Tapping a player opens their stats, with the same Buy button.
 */
export function TransferList({ game, busy }: { game: GameResponse, busy: boolean }) {
  const config = useGameConfig()
  const toast = useToast()
  const { data: catalogue } = useCatalogue()
  const { state } = game.club
  const buy = useGameAction((playerId: string) => gameApi.buyTransfer(playerId))
  const [looking, setLooking] = useState<Player | null>(null)
  if (!catalogue)
    return null
  const day = dayIndex(game.now, config)
  const offer = transferOffer(game.club.id, day, catalogue, config)
  const counts = transfersNow(state, game.now, config)
  const { buysPerDay, topBuysPerWeek } = config.market.transfer
  const buysLeft = buysPerDay - counts.bought.length
  const topLeft = topBuysPerWeek - counts.topBuys
  const owned = new Set(game.cards.map(card => card.playerId))

  /**
   * Buy, or why not. Short of coins, the price stays on the button with what is missing under it, in tight lines, so
   * a long amount fits the button.
   */
  const buyButton = (player: Player, size: string, onBought?: () => void) => {
    const price = transferPrice(player, config)
    const top = player.rarity === 'star' || player.rarity === 'legend'
    const bought = counts.bought.includes(player.id)
    const why = bought ? 'Bought' : buysLeft < 1 ? 'None left today' : top && topLeft < 1 ? 'No Stars left this week' : null
    const short = why === null && state.coins < price ? price - state.coins : 0
    const reason = why ?? (short > 0 ? `${short.toLocaleString('en-GB')} coins short` : null)
    return (
      <button
        type="button"
        className={`btn btn-accent btn-sm h-auto min-h-11 shrink-0 flex-col gap-0 px-2 py-1 leading-none ${size}`}
        aria-label={reason ? `${player.name}: ${reason}` : `Buy ${player.name} for ${price.toLocaleString('en-GB')} coins`}
        disabled={busy || buy.isPending || reason !== null}
        onClick={() => buy.mutate(player.id, {
          onSuccess: () => {
            toast.push(owned.has(player.id) ? `${player.name}: a copy on their card` : `${player.name} signed`, 'success')
            onBought?.()
          },
          onError: error => toast.push(formatError(error), 'error'),
        })}
      >
        {why ?? (
          <>
            <span className="flex items-center gap-1">
              <Icon path="icons/currency_coin.png" />
              {price.toLocaleString('en-GB')}
            </span>
            {short > 0 ? <span className="text-xs font-normal">{`${short.toLocaleString('en-GB')} short`}</span> : null}
          </>
        )}
      </button>
    )
  }

  return (
    <section className="flex flex-col gap-2 bg-base-100 p-3 shadow-[inset_0_0_0_2px_var(--color-slate)]" aria-label="Transfer list">
      <div className="flex items-baseline justify-between">
        <span className="pp-label">Transfer list</span>
        <span className="text-sm text-muted">{`${Math.max(0, buysLeft)} of ${buysPerDay} today · Stars ${Math.max(0, topLeft)} of ${topBuysPerWeek} this week`}</span>
      </div>
      <span className="text-sm text-muted">New players every day, just for your club. A player you already have joins as a copy, towards his next star.</span>
      <ul className="flex flex-col gap-1.5">
        {offer.map(player => (
          <li key={player.id} className="flex items-center gap-2.5 bg-base-200 px-2 py-1.5">
            <button type="button" className="flex min-h-11 min-w-0 flex-1 items-center gap-2.5 text-left" aria-label={`${player.name}: see stats`} onClick={() => setLooking(player)}>
              <PlayerSprite player={player} kit={kitOf(game)} scale={2} />
              <span className="flex min-w-0 flex-1 flex-col leading-tight">
                <span className="flex items-center gap-1.5">
                  <NationFlag nation={player.nation} />
                  <span className="truncate">{player.name}</span>
                </span>
                <span className="truncate text-sm">
                  <span className="text-muted">{`${player.position} · `}</span>
                  <span className={RARITY_TEXT[player.rarity]}>{RARITY_LABEL[player.rarity]}</span>
                  <span className="text-muted">{` · ${player.rating}${owned.has(player.id) ? ' · copy' : ''}`}</span>
                </span>
              </span>
            </button>
            {buyButton(player, 'w-28')}
          </li>
        ))}
      </ul>
      <BottomSheet open={looking !== null} title={looking?.name ?? ''} onClose={() => setLooking(null)}>
        {looking
          ? (
              <div className="flex flex-col gap-3">
                <TransferPlayerSheet player={looking} game={game} />
                {buyButton(looking, 'w-full min-h-12', () => setLooking(null))}
              </div>
            )
          : null}
      </BottomSheet>
    </section>
  )
}
