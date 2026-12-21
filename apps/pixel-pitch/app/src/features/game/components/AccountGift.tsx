import type { GameResponse } from '@ld/pixel-pitch-core'
import { useToast } from '@ld/ui'
import { useNavigate } from 'react-router'
import { useAuthStore } from '@/stores/auth.store'
import { formatError } from '@/utils/format-error'
import { gameApi } from '../api/game-api'
import { useGameAction } from '../mutations/use-game-action'
import { useGameConfig } from '../queries/use-game'
import { RewardText } from './RewardText'

/** "Save your club and get 100 gems and a Star pack": the welcome gift, wherever a guest is asked to sign up. */
export function AccountGiftLine({ lead = 'Save your club and get' }: { lead?: string }) {
  const { onboarding } = useGameConfig()
  if (onboarding.accountBonus.length === 0)
    return null
  return (
    <span className="flex flex-wrap items-center gap-x-2 text-sm">
      <span>{lead}</span>
      {onboarding.accountBonus.map(reward => <RewardText key={`${reward.kind}-${reward.amount}`} reward={reward} />)}
    </span>
  )
}

/**
 * On the Club page once the club is saved to an account: the welcome gift, to open once. A gift with a Star pack in it
 * goes straight to the Packs screen and opens that pack; the gems are already in the wallet.
 */
export function AccountGiftCard({ game }: { game: GameResponse }) {
  const toast = useToast()
  const { onboarding } = useGameConfig()
  const signedUp = useAuthStore(state => Boolean(state.user) && !state.user!.isAnonymous)
  const claim = useGameAction(() => gameApi.claimAccountBonus())
  const navigate = useNavigate()
  const hasStarPack = onboarding.accountBonus.some(reward => reward.kind === 'starPacks' && reward.amount > 0)
  if (!signedUp || game.club.state.accountBonusClaimed || onboarding.accountBonus.length === 0)
    return null
  return (
    <section className="flex flex-col gap-2 bg-raised p-3 shadow-[inset_0_0_0_3px_var(--color-primary)]" aria-label="Welcome gift">
      <span className="font-bold text-primary">Your club is saved</span>
      <AccountGiftLine lead="Your welcome gift:" />
      <button
        type="button"
        data-sound="collect"
        className="btn btn-primary min-h-12"
        disabled={claim.isPending}
        onClick={() => claim.mutate(undefined, {
          onSuccess: () => {
            if (hasStarPack) {
              toast.push('Gift opened. Your Star pack is next.', 'success')
              void navigate('/packs?open=star')
            }
            else {
              toast.push('Gift opened. It is in your club.', 'success')
            }
          },
          onError: error => toast.push(formatError(error), 'error'),
        })}
      >
        Open your gift
      </button>
    </section>
  )
}
