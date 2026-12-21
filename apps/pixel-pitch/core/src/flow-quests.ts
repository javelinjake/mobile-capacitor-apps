import type { OwnedCard } from './cards'
import type { ClubState } from './club-state'
import type { GameConfig, Reward } from './config'
import type { QuestKind, QuestStep } from './config-quests'
import type { FlowContext, FlowResult, LedgerEntry } from './flow'
import { GameRuleError } from './errors'
import { grantReward } from './progress'

/** Where the club stands on what a quest step measures. */
export function questMeasure(state: ClubState, cards: readonly OwnedCard[], kind: QuestKind): number {
  switch (kind) {
    case 'packsOpened':
      return state.packsOpened
    case 'squad':
      return cards.length
    case 'matches':
      return Math.max(0, state.league.fixtureNo)
    case 'tier':
      return state.league.tier
    case 'standLevels':
      return state.idle.stands.reduce((sum, level) => sum + level, 0)
    default:
      return state.counts[kind] ?? 0
  }
}

export interface QuestView {
  step: QuestStep
  /** Its place in the chain, from 0. */
  index: number
  total: number
  /** How far along, capped at the target. */
  progress: number
  done: boolean
  /** One of the new player's first steps (see `quests.guidedSteps`). */
  guided: boolean
}

/** The step to do now: the first not yet claimed. Null once the chain is over, or for a club that skipped it. */
export function currentQuest(state: ClubState, cards: readonly OwnedCard[], config: Pick<GameConfig, 'quests'>): QuestView | null {
  if (state.quests.skipped)
    return null
  const { steps, guidedSteps } = config.quests
  const index = steps.findIndex(step => !state.quests.claimed.includes(step.id))
  if (index < 0)
    return null
  const step = steps[index]
  const progress = Math.min(step.target, questMeasure(state, cards, step.kind))
  return { step, index, total: steps.length, progress, done: progress >= step.target, guided: index < guidedSteps }
}

/**
 * Whether the chain has come as far as a step: it is the step to do now or one before it. A step already done but not
 * claimed counts as passed, so a player who never opens the quest card is not held back. Always true for a club that
 * skipped the chain, once the chain is over, and for a step the chain does not have.
 */
export function questReached(state: ClubState, cards: readonly OwnedCard[], stepId: string, config: Pick<GameConfig, 'quests'>): boolean {
  if (state.quests.skipped)
    return true
  const { steps } = config.quests
  const at = steps.findIndex(step => step.id === stepId)
  const front = steps.findIndex(step => !state.quests.claimed.includes(step.id) && questMeasure(state, cards, step.kind) < step.target)
  return at < 0 || front < 0 || at <= front
}

/** Claims the step to do now, once it is done, and pays its rewards. Steps are claimed in order, one at a time. */
export function claimQuest(ctx: FlowContext, stepId: string): FlowResult<{ step: QuestStep, rewards: Reward[] }> {
  const view = currentQuest(ctx.state, ctx.cards, ctx.config)
  if (!view || view.step.id !== stepId)
    throw new GameRuleError('quest-not-next', 'That is not the step to claim now.')
  if (!view.done)
    throw new GameRuleError('quest-not-done', 'Finish this step first.')
  let state: ClubState = { ...ctx.state, quests: { ...ctx.state.quests, claimed: [...ctx.state.quests.claimed, stepId] } }
  const ledger: LedgerEntry[] = []
  for (const reward of view.step.rewards) {
    const granted = grantReward(state, reward, 'quest', stepId)
    state = granted.state
    ledger.push(...granted.ledger)
  }
  return { state, ledger, extra: { step: view.step, rewards: view.step.rewards } }
}
