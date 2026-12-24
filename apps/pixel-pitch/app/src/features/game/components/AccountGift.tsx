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
