import type { GameModule } from '../module'
import type { MinuteState, MinuteView } from './types'
import { RoomError } from '../../context'
import { minuteNext, minuteRanking, minuteRestartTimers, minuteSet, minuteTick, startMinute } from './rules'

export const minuteModule: GameModule<MinuteState, MinuteView> = {
  kind: 'minute',
  minPlayers: config => config.minute.minPlayers,
  start: (room, players, _message, ctx) => startMinute(room, players, ctx),
  act(state, room, playerId, message, ctx) {
    if (message.t === 'minute.set')
      return minuteSet(state, room, playerId, message, ctx)
    throw new RoomError('not-now')
  },
  tick: minuteTick,
  next: minuteNext,
  restartTimers: minuteRestartTimers,
  view(state, { viewerId }) {
    const shown = state.phase === 'reveal' || state.phase === 'results'
    const mine = viewerId !== null && state.players.includes(viewerId)
    return {
      kind: 'minute',
      phase: state.phase,
      players: state.players,
      index: state.index,
      total: state.total,
      question: state.question,
      deadlineAt: state.deadlineAt,
      done: state.done,
      // Your own answer stays on your phone through the guess. Nobody else's is sent until the reveal.
      yourAnswer: mine && !shown ? state.answers[viewerId] ?? null : null,
      yourGuess: mine && !shown ? state.guesses[viewerId] ?? null : null,
      reveal: shown ? state.reveal : null,
      scores: state.scores,
      ranking: minuteRanking(state),
    }
  },
  places: state => minuteRanking(state).map(({ playerId, rank }) => ({ playerId, rank })),
}
