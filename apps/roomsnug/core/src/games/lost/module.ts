import type { GameModule } from '../module'
import type { LostCounterItem, LostCustomerView, LostItem, LostState, LostView } from './types'
import { RoomError } from '../../context'
import { lostNext, lostRanking, lostRestartTimers, lostSend, lostSkip, lostTick, lostWakeAt, startLost } from './rules'

export const lostModule: GameModule<LostState, LostView> = {
  kind: 'lost',
  minPlayers: config => config.lost.minPlayers,
  start: (room, players, _message, ctx) => startLost(room, players, ctx),
  act(state, room, playerId, message, ctx) {
    if (message.t === 'lost.send')
      return lostSend(state, room, playerId, message, ctx)
    if (message.t === 'lost.skip')
      return lostSkip(state, room, playerId, message, ctx)
    throw new RoomError('not-now')
  },
  tick: lostTick,
  next: lostNext,
  restartTimers: lostRestartTimers,
  wakeAt: lostWakeAt,
  view(state, { viewerId, config }) {
    const playing = viewerId !== null && state.players.includes(viewerId)
    const byWords = config.lost.shifts[state.shift]?.byWords ?? false
    const itemOf = (id: string): LostItem | undefined => state.items.find(item => item.id === id)
    // Without `says`: on the words shift that is what the customer reads out, so it would give the match away.
    const counter = playing
      ? (state.counters[viewerId] ?? []).flatMap((id): LostCounterItem[] => {
          const item = itemOf(id)
          return item ? [{ id: item.id, name: item.name, family: item.family }] : []
        })
      : null
    const waiting = playing ? state.customers[viewerId] ?? null : null
    const wanted = waiting ? itemOf(waiting.itemId) : undefined
    // The holder is never in the view: who has it is what the room has to find out.
    const customer: LostCustomerView | null = waiting && wanted
      ? { id: waiting.id, item: byWords ? null : wanted, says: byWords ? wanted.says : '', arrivedAt: waiting.arrivedAt }
      : null
    return {
      kind: 'lost',
      phase: state.phase,
      players: state.players,
      shift: state.shift,
      shifts: state.shifts,
      byWords,
      deadlineAt: state.deadlineAt,
      counter,
      customer,
      lockedUntil: playing ? state.lockedUntil[viewerId] ?? 0 : 0,
      miss: playing ? state.misses[viewerId] ?? null : null,
      thanks: playing ? state.thanks[viewerId] ?? null : null,
      served: state.served,
      sent: state.sent,
      shiftTotals: state.shiftTotals,
      mixUps: state.mixUps,
      ranking: lostRanking(state, { config }),
    }
  },
  places: (state, _room, config) => lostRanking(state, { config }).map(({ playerId, rank }) => ({ playerId, rank })),
}
