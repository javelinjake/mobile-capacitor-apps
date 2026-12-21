import type { Ctx } from '../../context'
import type { PlayerId, Room } from '../../types'
import type { TeaRank, TeaState } from './types'
import { timed } from '../../config'
import { roll, RoomError } from '../../context'
import { activeOf } from '../../players'
import { rankBy } from '../shared/ranking'
import { makeRoute } from './physics'

/**
 * Hold My Tea. Everyone carries a cup of tea on a tray on the same bus route: bends, potholes and braking, with a
 * road sign a second ahead. Each phone runs its own tray and sends its tea level every few seconds; the room sends
 * them round on a beat rather than on every report. Everyone has one Request Stop, which jolts the whole room
 * (the ringer too) a moment later. Most tea left wins.
 *
 * The phones work out their own tea, so a determined cheat could fake it. That is fine for a party game; the room
 * still never lets a level go back up.
 */

type Step = TeaState | { state: TeaState, room: Room }

const later = (ms: number, room: Room, ctx: Ctx) => ctx.now + timed(ms, room.extraTime, ctx.config)

export function startTea(room: Room, players: PlayerId[], ctx: Ctx): Room {
  const rolled = roll(room, 'tea')
  const game: TeaState = {
    kind: 'tea',
    players,
    phase: 'intro',
    route: makeRoute(rolled.rng, ctx.config.tea),
    ready: [],
    rideStartAt: 0,
    deadlineAt: later(ctx.config.room.introMs, room, ctx),
    levels: {},
    reportedAt: {},
    bells: [],
  }
  return { ...rolled.room, status: 'playing', pausedBy: null, game }
}

function openBoard(state: TeaState, room: Room, ctx: Ctx): TeaState {
  return { ...state, phase: 'board', ready: [], deadlineAt: later(ctx.config.tea.boardMs, room, ctx) }
}

/**
 * The bus pulls away after a countdown. The ride itself is never stretched by Extra time: the route is the same
 * length for everyone, and Extra time is about reading, not reflexes.
 */
function openRide(state: TeaState, room: Room, ctx: Ctx): TeaState {
  const rideStartAt = later(ctx.config.tea.countdownMs, room, ctx)
  return { ...state, phase: 'ride', rideStartAt, deadlineAt: rideStartAt + ctx.config.tea.rideMs, levels: {}, reportedAt: {}, bells: [] }
}

/** When the ride's last stretch starts: a phone must report in it to finish. */
const lastStretch = (state: TeaState, ctx: Ctx) => state.deadlineAt - ctx.config.tea.finishWindowMs

/**
 * The ride is over. A phone that last reported before its last stretch dropped out on the way, so its tea counts as
 * spilt: otherwise a phone that said "full" early and then went quiet would beat everyone who rode to the end.
 */
function finish(state: TeaState, ctx: Ctx): TeaState {
  const from = lastStretch(state, ctx)
  const levels = Object.fromEntries(Object.entries(state.levels).filter(([id]) => (state.reportedAt[id] ?? -Infinity) >= from))
  return { ...state, phase: 'results', deadlineAt: 0, levels }
}

function everyoneReady(state: TeaState, room: Room) {
  const active = activeOf(room, state.players)
  return active.length > 0 && active.every(id => state.ready.includes(id))
}

/** A player is holding their tray, with tilt or thumbs chosen. */
export function teaReady(state: TeaState, room: Room, playerId: PlayerId, ctx: Ctx): TeaState {
  if (state.phase !== 'board' || !state.players.includes(playerId))
    throw new RoomError('not-now')
  if (state.ready.includes(playerId))
    return state
  const next = { ...state, ready: [...state.ready, playerId] }
  return everyoneReady(next, room) ? openRide(next, room, ctx) : next
}

/**
 * A phone's tea level. Late or out-of-order reports are harmless: a level can only ever go down. The time is kept so
 * the end can tell a phone that rode to the end from one that dropped out.
 */
export function teaLevel(state: TeaState, playerId: PlayerId, message: { level: number }, ctx: Ctx): TeaState {
  if (state.phase !== 'ride' || !state.players.includes(playerId))
    throw new RoomError('not-now')
  const level = Math.min(message.level, ctx.config.tea.fullCup, state.levels[playerId] ?? ctx.config.tea.fullCup)
  const from = lastStretch(state, ctx)
  const counted = (state.reportedAt[playerId] ?? -Infinity) >= from || ctx.now < from
  if (state.levels[playerId] === level && counted)
    return state
  return { ...state, levels: { ...state.levels, [playerId]: level }, reportedAt: { ...state.reportedAt, [playerId]: ctx.now } }
}

/** Request Stop: once a ride, while the bus is moving and not right at the end. The jolt lands a moment later. */
export function teaBell(state: TeaState, playerId: PlayerId, ctx: Ctx): TeaState {
  const { bellDelayMs, bellCutoffMs } = ctx.config.tea
  if (state.phase !== 'ride' || !state.players.includes(playerId) || state.bells.some(bell => bell.by === playerId))
    throw new RoomError('not-now')
  if (ctx.now < state.rideStartAt || ctx.now > state.deadlineAt - bellCutoffMs)
    throw new RoomError('not-now')
  return { ...state, bells: [...state.bells, { by: playerId, at: ctx.now + bellDelayMs }] }
}

export function teaTick(state: TeaState, room: Room, ctx: Ctx): Step {
  if (state.phase === 'intro' && ctx.now >= state.deadlineAt)
    return openBoard(state, room, ctx)
  if (state.phase === 'board' && (ctx.now >= state.deadlineAt || everyoneReady(state, room)))
    return openRide(state, room, ctx)
  if (state.phase === 'ride' && ctx.now >= state.deadlineAt + ctx.config.tea.finishGraceMs)
    return finish(state, ctx)
  return state
}

/** The host skips the intro, or starts the bus before everyone is ready. The ride itself runs its course. */
export function teaNext(state: TeaState, room: Room, ctx: Ctx): Step {
  if (state.phase === 'intro')
    return openBoard(state, room, ctx)
  if (state.phase === 'board')
    return openRide(state, room, ctx)
  throw new RoomError('not-now')
}

/** After a pause the ride starts again from the stop, with full cups and every bell unrung. */
export function teaRestartTimers(state: TeaState, room: Room, ctx: Ctx): TeaState {
  if (state.phase === 'intro')
    return { ...state, deadlineAt: later(ctx.config.room.introMs, room, ctx) }
  if (state.phase === 'board')
    return { ...state, deadlineAt: later(ctx.config.tea.boardMs, room, ctx) }
  return state.phase === 'ride' ? openRide(state, room, ctx) : state
}

/** During the ride the room also wakes on a regular beat, to send round the levels the phones have reported. */
export function teaWakeAt(state: TeaState, ctx: Ctx): number {
  if (state.phase !== 'ride')
    return state.deadlineAt
  const end = state.deadlineAt + ctx.config.tea.finishGraceMs
  const { beatMs } = ctx.config.tea
  const beat = ctx.now < state.rideStartAt ? state.rideStartAt : state.rideStartAt + (Math.floor((ctx.now - state.rideStartAt) / beatMs) + 1) * beatMs
  return Math.min(end, beat)
}

/** Most tea left first. A phone that never said, or dropped out before the end, spilt the lot. */
export function teaRanking(state: TeaState): TeaRank[] {
  return rankBy(state.players.map(playerId => ({ playerId, score: Math.round(state.levels[playerId] ?? 0) })), row => [row.score])
}
