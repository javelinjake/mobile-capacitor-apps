import type { GameModule } from '../module'
import type { TeaState, TeaView } from './types'
import { RoomError } from '../../context'
import { startTea, teaBell, teaLevel, teaNext, teaRanking, teaReady, teaRestartTimers, teaTick, teaWakeAt } from './rules'

export const teaModule: GameModule<TeaState, TeaView> = {
  kind: 'tea',
  minPlayers: config => config.tea.minPlayers,
  start: (room, players, _message, ctx) => startTea(room, players, ctx),
  act(state, room, playerId, message, ctx) {
    if (message.t === 'tea.ready')
      return teaReady(state, room, playerId, ctx)
    if (message.t === 'tea.level')
      return teaLevel(state, playerId, message, ctx)
    if (message.t === 'tea.bell')
      return teaBell(state, playerId, ctx)
    throw new RoomError('not-now')
  },
  tick: teaTick,
  next: teaNext,
  restartTimers: teaRestartTimers,
  wakeAt: teaWakeAt,
  quiet: message => message.t === 'tea.level',
  view: state => ({
    kind: 'tea',
    phase: state.phase,
    players: state.players,
    route: state.route,
    ready: state.ready,
    rideStartAt: state.rideStartAt,
    deadlineAt: state.deadlineAt,
    levels: state.levels,
    bells: state.bells,
    ranking: teaRanking(state),
  }),
  places: state => teaRanking(state).map(({ playerId, rank }) => ({ playerId, rank })),
  // Rides saved before report times were kept: every level so far counts as reported at the end, as it did then.
  upgrade: saved => (saved.reportedAt ? saved : { ...saved, reportedAt: Object.fromEntries(Object.keys(saved.levels).map(id => [id, saved.deadlineAt])) }),
}
