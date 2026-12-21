import type { PenaltiesState } from '../types'
import type { PenaltiesView } from '../view'
import type { GameModule } from './module'
import { RoomError } from '../context'
import { isSuddenDeath, penaltiesChoose, penaltiesNext, penaltiesRanking, penaltiesRestartTimers, penaltiesTick, startPenalties } from '../penalties'

/** Penalties. The rules are in `penalties.ts`. */
export const penaltiesModule: GameModule<PenaltiesState, PenaltiesView> = {
  kind: 'penalties',
  minPlayers: config => config.room.minPlayers,
  start: (room, players, _message, ctx) => startPenalties(room, players, ctx),
  act(state, room, playerId, message, ctx) {
    if (message.t === 'pens.choose')
      return penaltiesChoose(state, room, playerId, message, ctx)
    throw new RoomError('not-now')
  },
  tick: penaltiesTick,
  next: penaltiesNext,
  restartTimers: penaltiesRestartTimers,
  view(state, { viewerId, config }) {
    const yourMatch = viewerId ? state.matches.find(match => match.a === viewerId || match.b === viewerId) : undefined
    return {
      kind: 'penalties',
      suddenDeath: isSuddenDeath(state.kick, config),
      phase: state.phase,
      players: state.players,
      kick: state.kick,
      deadlineAt: state.deadlineAt,
      bye: state.bye,
      matches: state.matches.map(match => ({
        a: match.a,
        b: match.b,
        goals: match.goals,
        saves: match.saves,
        done: match.done,
        chosen: state.phase === 'aim' ? Object.keys(match.choices) : [],
        last: match.last,
      })),
      yourChoice: state.phase === 'aim' && viewerId && yourMatch ? yourMatch.choices[viewerId] ?? null : null,
      ranking: penaltiesRanking(state),
    }
  },
  // The player who sat out (an odd number) is not placed.
  places: state => penaltiesRanking(state).filter(row => !row.watched).map(({ playerId, rank }) => ({ playerId, rank })),
}
