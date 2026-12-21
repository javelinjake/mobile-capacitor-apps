import type { GameModule } from '../module'
import type { NormalState, NormalView } from './types'
import { RoomError } from '../../context'
import { judgingView } from '../shared/claims'
import { normalClaim, normalNext, normalRanking, normalRestartTimers, normalTick, normalVote, startNormal } from './rules'

export const normalModule: GameModule<NormalState, NormalView> = {
  kind: 'normal',
  minPlayers: config => config.normal.minPlayers,
  start: (room, players, _message, ctx) => startNormal(room, players, ctx),
  act(state, _room, playerId, message) {
    if (message.t === 'normal.claim')
      return normalClaim(state, playerId, message)
    if (message.t === 'judge.vote')
      return normalVote(state, playerId, message)
    throw new RoomError('not-now')
  },
  tick: normalTick,
  next: normalNext,
  restartTimers: normalRestartTimers,
  view(state, { viewerId }) {
    const playing = viewerId !== null && state.players.includes(viewerId)
    return {
      kind: 'normal',
      phase: state.phase,
      players: state.players,
      round: state.round,
      rounds: state.rounds,
      problem: state.phase === 'intro' ? null : state.problem,
      deadlineAt: state.deadlineAt,
      yourMission: playing && state.phase !== 'intro' && state.phase !== 'results' ? state.missions[viewerId] ?? null : null,
      youClaimed: playing && state.claimed.includes(viewerId),
      judging: state.phase === 'judge' && state.judging ? judgingView(state.judging, viewerId) : null,
      summary: state.phase === 'summary' || state.phase === 'results' ? state.summary : null,
      scores: state.scores,
      ranking: normalRanking(state),
    }
  },
  places: state => normalRanking(state).map(({ playerId, rank }) => ({ playerId, rank })),
}
