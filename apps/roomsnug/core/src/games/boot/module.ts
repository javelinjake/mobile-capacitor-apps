import type { GameModule } from '../module'
import type { BootBootView, BootState, BootView } from './types'
import { RoomError } from '../../context'
import { bootNext, bootPlace, bootRanking, bootRestartTimers, bootTick, bootWakeAt, packerOf, shownVerdicts, startBoot } from './rules'

export const bootModule: GameModule<BootState, BootView> = {
  kind: 'boot',
  minPlayers: config => config.boot.minPlayers,
  start: (room, players, _message, ctx) => startBoot(room, players, ctx),
  act(state, room, playerId, message, ctx) {
    if (message.t === 'boot.place')
      return bootPlace(state, room, playerId, message, ctx)
    throw new RoomError('not-now')
  },
  tick: bootTick,
  next: bootNext,
  restartTimers: bootRestartTimers,
  wakeAt: bootWakeAt,
  view(state, { viewerId, config }) {
    const itemOf = (id: string) => state.items.find(item => item.id === id)
    const packing = state.phase === 'pack'
    const boots = state.boots.map((boot, index): BootBootView => ({
      id: boot.id,
      ownerId: boot.ownerId,
      packed: boot.packed.map(item => ({ ...item, name: itemOf(item.itemId)?.name ?? '', cells: itemOf(item.itemId)?.cells ?? [] })),
      dropped: boot.dropped.map(item => ({ ...item, name: itemOf(item.itemId)?.name ?? '', cells: itemOf(item.itemId)?.cells ?? [] })),
      packerId: packing ? packerOf(state, index, state.pass) : null,
    }))
    const jobIndex = packing && viewerId ? state.boots.findIndex((_, index) => packerOf(state, index, state.pass) === viewerId) : -1
    const jobItem = jobIndex >= 0 ? itemOf(state.handed[state.pass][jobIndex]) : undefined
    const ranking = bootRanking(state)
    return {
      kind: 'boot',
      phase: state.phase,
      players: state.players,
      pass: state.pass,
      passes: state.passes,
      grid: config.boot.grid,
      lidRow: config.boot.lidRow,
      boots,
      yourJob: jobItem && !state.placed.includes(viewerId!) ? { bootId: state.boots[jobIndex].id, item: jobItem } : null,
      placed: state.placed,
      deadlineAt: state.deadlineAt,
      revealIndex: state.revealIndex,
      verdicts: shownVerdicts(state),
      scores: Object.fromEntries(ranking.map(row => [row.playerId, row.score])),
      ranking,
    }
  },
  places: state => bootRanking(state).map(({ playerId, rank }) => ({ playerId, rank })),
}
