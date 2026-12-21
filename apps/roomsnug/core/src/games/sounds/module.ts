import type { GameModule } from '../module'
import type { SoundsState, SoundsView } from './types'
import { RoomError } from '../../context'
import { groupOf, soundsNext, soundsPick, soundsRanking, soundsRestartTimers, soundsTick, startSounds } from './rules'

export const soundsModule: GameModule<SoundsState, SoundsView> = {
  kind: 'sounds',
  minPlayers: config => config.sounds.minPlayers,
  start: (room, players, _message, ctx) => startSounds(room, players, ctx),
  act(state, _room, playerId, message) {
    if (message.t === 'sounds.pick')
      return soundsPick(state, playerId, message)
    throw new RoomError('not-now')
  },
  tick: soundsTick,
  next: soundsNext,
  restartTimers: soundsRestartTimers,
  view(state, { viewerId }) {
    const shown = state.phase === 'reveal' || state.phase === 'results'
    const group = viewerId && !shown ? groupOf(state, viewerId) : undefined
    return {
      kind: 'sounds',
      phase: state.phase,
      players: state.players,
      round: state.round,
      rounds: state.rounds,
      family: state.family,
      deadlineAt: state.deadlineAt,
      yourSound: group?.sound ?? null,
      matches: group ? group.players.length - 1 : 0,
      yourPicks: viewerId && !shown ? state.picks[viewerId] ?? [] : [],
      decided: shown ? [] : state.players.filter(id => (state.picks[id]?.length ?? 0) >= (groupOf(state, id)?.players.length ?? 1) - 1),
      reveal: shown ? state.reveal : null,
      scores: state.scores,
      ranking: soundsRanking(state),
    }
  },
  places: state => soundsRanking(state).map(({ playerId, rank }) => ({ playerId, rank })),
}
