import type { QuizState } from '../types'
import type { QuizView } from '../view'
import type { GameModule } from './module'
import { RoomError } from '../context'
import { quizAnswer, quizNext, quizRanking, quizRestartTimers, quizTick, startQuiz } from '../quiz'

/** Quick Quiz. The rules are in `quiz.ts`. */
export const quizModule: GameModule<QuizState, QuizView> = {
  kind: 'quiz',
  minPlayers: config => config.room.minPlayers,
  start(room, players, message, ctx) {
    const pack = ctx.content.packs.find(item => item.id === (message.packId ?? ctx.content.packs.find(free => free.free)?.id))
    if (!pack)
      throw new RoomError('not-now')
    // The lock is enforced here. The app only hides or shows it.
    if (!pack.free && !room.unlocks[pack.id])
      throw new RoomError('pack-locked')
    return startQuiz(room, players, pack.id, ctx, { category: message.category, pace: message.pace })
  },
  act(state, room, playerId, message, ctx) {
    if (message.t === 'quiz.answer')
      return quizAnswer(state, room, playerId, message, ctx)
    throw new RoomError('not-now')
  },
  tick: quizTick,
  next: quizNext,
  restartTimers: quizRestartTimers,
  view(state, { viewerId, config }) {
    const revealed = state.phase === 'reveal' || state.phase === 'results'
    const yours = viewerId ? state.answers[viewerId] : undefined
    return {
      kind: 'quiz',
      manual: state.pace === 'manual',
      phase: state.phase,
      packId: state.packId,
      players: state.players,
      index: state.index,
      total: state.questionIds.length,
      question: state.question,
      revealAt: state.revealAt,
      deadlineAt: state.deadlineAt,
      answered: Object.keys(state.answers),
      yourChoice: yours ? yours.choice : null,
      reveal: revealed && state.reveal
        ? {
            ...state.reveal,
            picks: Object.fromEntries(Object.entries(state.answers).map(([id, given]) => [id, given.choice])),
            yourElapsedMs: yours ? yours.elapsedMs : null,
          }
        : null,
      ranking: quizRanking(state, config),
    }
  },
  places: (state, _room, config) => quizRanking(state, config).map(({ playerId, rank }) => ({ playerId, rank })),
  upgrade: saved => (saved.pace ? saved : { ...saved, pace: 'quick' }),
}
