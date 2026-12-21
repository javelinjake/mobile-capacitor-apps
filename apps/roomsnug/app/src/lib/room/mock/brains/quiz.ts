import type { QuizView } from '@ld/roomsnug-core'
import type { BotBrain } from './types'

export const QUIZ_BOT = { thinkMs: [1500, 8000], rightChance: 0.65, nextMs: [3500, 3500] } as const

export const quizBrain: BotBrain<QuizView> = ({ game, view, isHost, playing, rng, answerOf }) => {
  // A pretend host on the relaxed pace is the one who has to tap Next, even one who joined too late to play.
  if (game.phase === 'reveal' && game.manual && isHost)
    return { key: `quiz-next:${view.gamesPlayed}:${game.index}`, waitMs: QUIZ_BOT.nextMs, message: () => ({ t: 'host.next' }) }
  if (!playing || game.phase !== 'question' || !game.question || game.yourChoice !== null)
    return null
  const question = game.question
  return {
    // A question can come round again once the pack runs out, so the game is part of the key.
    key: `quiz:${view.gamesPlayed}:${question.id}`,
    waitMs: QUIZ_BOT.thinkMs,
    message: () => {
      const right = answerOf(question.id)
      const choice = right !== null && rng.next() < QUIZ_BOT.rightChance ? right : rng.int(0, question.options.length - 1)
      return { t: 'quiz.answer', index: game.index, choice, elapsedMs: Math.max(0, Date.now() - game.revealAt) }
    },
  }
}
