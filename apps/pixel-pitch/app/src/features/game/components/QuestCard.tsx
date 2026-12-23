import type { GameResponse, QuestView } from '@ld/pixel-pitch-core'
import { useToast } from '@ld/ui'
import { Link } from 'react-router'
import { telemetry } from '@/lib/telemetry/telemetry'
import { formatError } from '@/utils/format-error'
import { gameApi } from '../api/game-api'
import { useFollowedHint } from '../lib/followed-hint'
import { questNow } from '../lib/quests'
import { rewardWords } from '../lib/reward-words'
import { useServerNow } from '../lib/server-clock'
import { countdownWords } from '../lib/time-words'
import { useGameAction } from '../mutations/use-game-action'
import { useGameConfig } from '../queries/use-game'
import { RewardText } from './RewardText'

/** Where a step's Go leads. A match step is played on the club screen itself, so it has none. */
function questGo(step: QuestView['step'], state: GameResponse['club']['state']) {
  if (step.kind === 'playChances')
    return state.chances.length > 0 ? '/chances' : null
  if (step.kind === 'playChallenge')
    return '/challenge'
  return step.to === '/club' ? null : step.to
}

/** What a step that is only waiting says: when the match kicks off, and what to do meanwhile. */
function WaitLine({ game, at }: { game: GameResponse, at: number }) {
  const now = useServerNow(game)
  return (
    <span className="text-sm text-muted">
      {now < at ? `Next match in ${countdownWords(at - now)}. Play the arcade while you wait.` : 'Kicking off now: the result is on its way.'}
    </span>
  )
}

/**
 * A new club's quest, one step at a time, leading its first day: what to do, how far along, what it pays, and the way
 * there. A done step is claimed here, from the server, which checks it. From the second day the quest is one quiet row
 * (`QuestRow`) under the To do list, which is where a done one is then claimed.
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
  const to = questGo(step, game.club.state)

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
  else if (to) {
    // The hints then point the way there, to the button that does it, until the step is done.
    action = <Link to={to} className="btn btn-accent min-h-11 font-display text-xs" onClick={() => follow({ from: 'quest', id: step.id, kind: step.kind, label: step.label })}>Go</Link>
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

/**
 * The quest from the second day on: one row under the To do list, with how far along it is and the way there. Nothing
 * once it is done (it is then claimed from the list) or once the chain is over.
 */
export function QuestRow({ game }: { game: GameResponse }) {
  const config = useGameConfig()
  const follow = useFollowedHint(store => store.follow)
  const quest = questNow(game, config)
  if (!quest || quest.done)
    return null
  const { step, progress } = quest
  const to = questGo(step, game.club.state)
  const counted = step.target > 1 && step.kind !== 'tier'
  return (
    <section className="flex min-h-16 items-center gap-3 bg-base-100 px-3 py-2 shadow-[inset_0_0_0_2px_var(--color-slate)]" aria-label="Quests">
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <h2 className="text-sm font-normal text-muted">{`${quest.guided ? 'Getting started' : 'Club quest'} ${quest.index + 1} of ${quest.total}`}</h2>
        <span className="truncate font-semibold">{step.label}</span>
        {quest.waitUntil !== undefined
          ? <WaitLine game={game} at={quest.waitUntil} />
          : (
              <span className="flex flex-wrap items-center gap-x-3 text-sm text-muted">
                {counted ? <span className="tabular-nums">{`${progress} of ${step.target}`}</span> : null}
                {step.rewards.map(reward => <RewardText key={`${reward.kind}-${reward.id ?? ''}`} reward={reward} />)}
              </span>
            )}
      </div>
      {to === null
        ? null
        : <Link to={to} className="btn btn-outline btn-sm min-h-11 w-22 shrink-0 px-1 text-base" onClick={() => follow({ from: 'quest', id: step.id, kind: step.kind, label: step.label })}>Go</Link>}
    </section>
  )
}
