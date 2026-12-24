import type { GameResponse } from '@ld/pixel-pitch-core'
import { idleToCollect } from '@ld/pixel-pitch-core'
import { useToast } from '@ld/ui'
import { formatError } from '@/utils/format-error'
import { gameApi } from '../../api/game-api'
import { useServerNow } from '../../lib/server-clock'
import { useGameAction } from '../../mutations/use-game-action'
import { useGameConfig } from '../../queries/use-game'
import { AdRewardButton, useAdOffer } from '../AdRewardButton'
import { Icon } from '../sprites'

const amount = (value: number) => value.toLocaleString('en-GB')

/**
 * Collects the stadium's coins and the arcade tray's tokens in one tap, wherever it is shown (the top of the club
 * screen, the stadium page). A few coins are not worth a tap, so it waits until there is a sensible amount. Once
 * collected, "Double it" takes its place while that is on offer, so nothing on the screen moves. `wide` is one line,
 * for a full-width place; otherwise the amounts are under the word.
 */
export function CollectButton({ game, tone = 'btn-primary', wide = false, className = '', onCollected }: { game: GameResponse, tone?: string, wide?: boolean, className?: string, onCollected?: () => void }) {
  const config = useGameConfig()
  const toast = useToast()
  const now = useServerNow(game)
  const { state } = game.club
  const { coins, tokens, coinsWorth, tokensWorth } = idleToCollect(state, config, now)
  const collect = useGameAction(() => gameApi.collectIdle())
  const double = useAdOffer(game, 'stadium')
  const minCoins = config.stadium.collectPromptCoins
  const last = state.ads.lastStadium
  const worth = coinsWorth || tokensWorth

  if (!worth && double.shown && last && last.coins >= minCoins)
    return <AdRewardButton game={game} reward="stadium" compact label={`Double it: +${amount(last.coins)}`} className={`h-14 px-2 py-1 ${wide ? 'w-full' : ''} ${className}`} />

  const parts = [coinsWorth ? `${amount(coins)} coins` : null, tokensWorth ? `${tokens} tokens` : null].filter(Boolean)
  return (
    <button
      type="button"
      data-sound="coin"
      className={`btn h-14 text-lg leading-tight ${wide ? 'w-full flex-row justify-between px-4' : 'flex-col justify-center gap-1.5 px-2'} ${tone} ${className}`}
      disabled={!worth || collect.isPending}
      aria-label={worth ? `Collect ${parts.join(' and ')}` : coins >= 1 ? `Collect from ${amount(minCoins)} coins` : 'Nothing to collect yet'}
      onClick={() => collect.mutate(undefined, { onSuccess: () => onCollected?.(), onError: error => toast.push(formatError(error), 'error') })}
    >
      <span className="leading-none">Collect</span>
      {worth
        ? (
            <span className="flex items-center gap-3 text-base leading-none tabular-nums">
              {coinsWorth
                ? (
                    <span className="flex items-center gap-1">
                      <Icon path="icons/currency_coin.png" size={wide ? 12 : 8} />
                      {amount(coins)}
                    </span>
                  )
                : null}
              {tokensWorth
                ? (
                    <span className="flex items-center gap-1">
                      <Icon path="icons/currency_token.png" size={wide ? 12 : 8} />
                      {tokens}
                    </span>
                  )
                : null}
            </span>
          )
        : <span className="text-sm font-normal">{coins >= 1 ? `from ${amount(minCoins)} coins` : 'nothing yet'}</span>}
    </button>
  )
}
