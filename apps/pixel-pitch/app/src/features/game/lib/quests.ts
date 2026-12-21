import type { GameConfig, GameResponse, QuestView } from '@ld/pixel-pitch-core'
import { currentQuest, kickoffIsFree } from '@ld/pixel-pitch-core'

export interface Quest extends QuestView {
  /**
   * A league match step the player cannot do yet, only wait for: the server time of the next kick-off. In the opening
   * run the player kicks it off, so there is nothing to wait for.
   */
  waitUntil?: number
}

/** The quest chain's step to do now, read from the club, or null once it is over. */
export function questNow(game: GameResponse, config: GameConfig): Quest | null {
  const { state } = game.club
  const view = currentQuest(state, game.cards, config)
  if (!view)
    return null
  const waits = !view.done && view.step.kind === 'matches' && !kickoffIsFree(state, config)
  return waits ? { ...view, waitUntil: state.league.nextKickoffAt } : view
}

/**
 * The one tab to badge while a new player is on the guided steps: where the step is done, or the club screen (where
 * the card is) once it can be claimed. Null when every tab shows its own count: past the guided steps, or while the
 * step can only be waited for.
 */
export function guidedTab(quest: Quest | null): string | null {
  if (!quest?.guided || quest.waitUntil !== undefined)
    return null
  return quest.done ? '/club' : quest.step.to
}
