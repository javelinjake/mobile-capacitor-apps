import type { MinuteView } from '@ld/roomsnug-core'
import type { BotBrain } from './types'
import { middleOf, snapValue } from '@ld/roomsnug-core'

export const MINUTE_BOT = {
  answerMs: [2_500, 12_000],
  guessMs: [2_000, 9_000],
  /** How far a guess strays from the true middle, as a share of the question's range. */
  guessSpread: 0.2,
} as const

/**
 * A pretend player answers somewhere sensible (nearer the middle of the scale than the ends), then guesses the room's
 * middle answer from the real answers, give or take. Pretend players cannot argue, so they peek.
 */
export const minuteBrain: BotBrain<MinuteView> = ({ game, view, me, playing, rng, truth }) => {
  const question = game.question
  if (!playing || !question || (game.phase !== 'answer' && game.phase !== 'guess') || game.done.includes(me))
    return null
  const range = question.max - question.min
  const key = `minute:${view.gamesPlayed}:${game.index}:${game.phase}`
  if (game.phase === 'answer') {
    return {
      key,
      waitMs: MINUTE_BOT.answerMs,
      message: () => ({ t: 'minute.set', index: game.index, stage: 'answer', value: snapValue(question, question.min + ((rng.next() + rng.next()) / 2) * range), done: true }),
    }
  }
  const answers = truth.game?.kind === 'minute' ? Object.values(truth.game.answers) : []
  const middle = middleOf(answers) ?? question.min + range / 2
  return {
    key,
    waitMs: MINUTE_BOT.guessMs,
    message: () => ({ t: 'minute.set', index: game.index, stage: 'guess', value: snapValue(question, middle + (rng.next() * 2 - 1) * MINUTE_BOT.guessSpread * range), done: true }),
  }
}
