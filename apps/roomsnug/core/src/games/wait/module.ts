import type { GameModule } from '../module'
import type { WaitState, WaitView } from './types'
import { RoomError } from '../../context'
import { startWait, waitNext, waitRanking, waitRestartTimers, waitTap, waitTick } from './rules'

export const waitModule: GameModule<WaitState, WaitView> = {
  kind: 'wait',
  minPlayers: config => config.wait.minPlayers,
  start: (room, players, _message, ctx) => startWait(room, players, ctx),
  act(state, room, playerId, message, ctx) {
    if (message.t === 'wait.tap')
      return waitTap(state, room, playerId, message, ctx)
    throw new RoomError('not-now')
  },
  tick: waitTick,
  next: waitNext,
  restartTimers: waitRestartTimers,
  // The brief ends at its deadline; the count must also wake when the clock starts, to catch a room with nobody to tap.
  wakeAt: (state, ctx) => (state.phase === 'count' && ctx.now < state.startAt ? state.startAt : state.deadlineAt),
  view(state, { viewerId }) {
    const shown = state.phase === 'reveal' || state.phase === 'results'
    return {
      kind: 'wait',
      phase: state.phase,
      players: state.players,
      round: state.round,
      rounds: state.rounds,
      targetMs: state.targetMs,
      startAt: state.startAt,
      deadlineAt: state.deadlineAt,
      distractors: state.distractors,
      yourCard: viewerId && !shown ? state.cards[viewerId] ?? null : null,
      yourTap: viewerId && !shown ? state.taps[viewerId] ?? null : null,
      reveal: shown ? state.reveal : null,
      scores: state.scores,
      ranking: waitRanking(state),
    }
  },
  places: state => waitRanking(state).map(({ playerId, rank }) => ({ playerId, rank })),
}
