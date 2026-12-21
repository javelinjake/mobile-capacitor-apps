import type { GameResponse } from '@ld/pixel-pitch-core'
import { useToast } from '@ld/ui'
import { Link } from 'react-router'
import { telemetry } from '@/lib/telemetry/telemetry'
import { formatError } from '@/utils/format-error'
import { gameApi } from '../api/game-api'
import { useFollowedHint } from '../lib/followed-hint'
import { questNow } from '../lib/quests'
import { rewardWords } from '../lib/reward-words'
import { useServerNow } from '../lib/server-clock'
import { useGameAction } from '../mutations/use-game-action'
import { useGameConfig } from '../queries/use-game'
import { RewardText } from './RewardText'

/** Minutes and seconds to go, or hours and minutes when it is longer, like the countdowns elsewhere. */
function format(ms: number) {
  const total = Math.max(0, Math.ceil(ms / 1000))
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  const seconds = total % 60
  return hours > 0 ? `${hours}h ${String(minutes).padStart(2, '0')}m` : `${minutes}:${String(seconds).padStart(2, '0')}`
}

/** What a step that is only waiting says: when the match kicks off, and what to do meanwhile. */
function WaitLine({ game, at }: { game: GameResponse, at: number }) {
  const now = useServerNow(game)
  return (
    <span className="text-sm text-muted">
      {now < at ? `Next match in ${format(at - now)}. Play the arcade while you wait.` : 'Kicking off now: the result is on its way.'}
    </span>
  )
}

/**
 * The quest chain, one step at a time: what to do, how far along, what it pays, and the way there. A done step is
 * claimed here, from the server, which checks it. The first steps are a new player's path (Getting started); the rest
 * keep the first days going. Gone once the chain is over.
 */
export function QuestCard({ game }: { game: GameResponse }) {
  const config = useGameConfig()
  const toast = useToast()
  const claim = useGameAction((stepId: string) => gameApi.claimQuest(stepId))
  const follow = useFollowedHint(store => store.follow)
  const quest = questNow(game, config)
  if (!quest)
    return null
  const { step, progress, done } = quest

  const onClaim = () => claim.mutate(step.id, {
    onError: error => toast.push(formatError(error), 'error'),
    onSuccess: (result) => {
      telemetry.track('quest_step_claimed', { step: step.id, index: quest.index })
      toast.push(`Claimed: ${result.rewards.map(rewardWords).join(', ')}`, 'success')
    },
  })

  let action = null
  if (done) {
    action = <button type="button" className="btn btn-accent min-h-11 font-display text-xs" data-hint="quest-claim" disabled={claim.isPending} onClick={onClaim}>Claim</button>
  }
  else if (step.to === '/club') {
    // The match card, Big Chances and today's challenge are on this screen: the button takes the player to the match.
    if (step.kind === 'matches' || step.kind === 'winMatches')
      action = <button type="button" className="btn btn-accent min-h-11 font-display text-xs" onClick={() => document.getElementById('next-match')?.scrollIntoView({ behavior: 'smooth', block: 'center' })}>Go to the match</button>
  }
  else {
    // The hints then point the way there, to the button that does it, until the step is done.
    action = <Link to={step.to} className="btn btn-accent min-h-11 font-display text-xs" onClick={() => follow({ from: 'quest', id: step.id, kind: step.kind, label: step.label })}>Go</Link>
  }

  return (
    <section className="flex flex-col gap-2 border-2 border-accent bg-base-100 p-3" aria-label="Quests">
      <div className="flex items-baseline justify-between">
        <h2>{quest.guided ? 'Getting started' : 'Club quests'}</h2>
        <span className="text-muted tabular-nums">{`${quest.index + 1}/${quest.total}`}</span>
      </div>
      <p className={`text-lg ${done ? 'text-accent' : ''}`}>{`${done ? '✓' : '›'} ${step.label}`}</p>
      {step.target > 1 && step.kind !== 'tier'
        ? (
            <div className="flex items-center gap-2">
              <progress className="progress progress-accent flex-1" value={progress} max={step.target} aria-label={`${progress} of ${step.target}`} />
              <span className="text-sm text-muted tabular-nums">{`${progress}/${step.target}`}</span>
            </div>
          )
        : null}
      {quest.waitUntil !== undefined ? <WaitLine game={game} at={quest.waitUntil} /> : null}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
        <span className="text-muted">Reward</span>
        {step.rewards.map(reward => <RewardText key={`${reward.kind}-${reward.id ?? ''}`} reward={reward} />)}
      </div>
      {action}
    </section>
  )
}
