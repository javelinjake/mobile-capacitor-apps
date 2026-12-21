import type { GameModule } from '../module'
import type { RoastieState, RoastieView } from './types'
import { RoomError } from '../../context'
import { isFinalRound, roastieNext, roastiePick, roastieRanking, roastieRestartTimers, roastieTick, roundMultiplier, startRoastie } from './rules'

export const roastieModule: GameModule<RoastieState, RoastieView> = {
  kind: 'roastie',
  minPlayers: config => config.roastie.minPlayers,
  start: (room, players, _message, ctx) => startRoastie(room, players, ctx),
  act(state, room, playerId, message, ctx) {
    if (message.t === 'roastie.pick')
      return roastiePick(state, room, playerId, message, ctx)
    throw new RoomError('not-now')
  },
  tick: roastieTick,
  next: roastieNext,
  restartTimers: roastieRestartTimers,
  view(state, { viewerId, config }) {
    const shown = state.phase === 'reveal' || state.phase === 'results'
    return {
      kind: 'roastie',
      phase: state.phase,
      players: state.players,
      round: state.round,
      rounds: state.rounds,
      final: isFinalRound(state),
      multiplier: roundMultiplier(state, config),
      menu: state.menu,
      deadlineAt: state.deadlineAt,
      decided: state.phase === 'pick' ? state.players.filter(id => state.picks[id] !== undefined) : [],
      yourPick: state.phase === 'pick' && viewerId ? state.picks[viewerId] ?? null : null,
      reveal: shown ? state.reveal : null,
      scores: state.scores,
      ranking: roastieRanking(state),
    }
  },
  places: state => roastieRanking(state).map(({ playerId, rank }) => ({ playerId, rank })),
}
