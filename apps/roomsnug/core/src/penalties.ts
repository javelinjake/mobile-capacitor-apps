import type { GameConfig } from './config'
import type { Ctx } from './context'
import type { PenaltiesState, PenaltyMatch, PlayerId, Room, Zone } from './types'
import { timed } from './config'
import { roll, RoomError } from './context'
import { activeOf } from './players'

export const zoneCount = (config: GameConfig) => config.penalties.columns * config.penalties.rows

/** Left, middle or right. A keeper who picks the shot's column saves it, high or low. */
export const zoneColumn = (zone: Zone, config: GameConfig) => zone % config.penalties.columns

/**
 * Once both players have taken `kicksEach` kicks it is sudden death: a lead is all that is needed, so the choices
 * shrink to the columns, high or low no longer mattering.
 */
export const isSuddenDeath = (kick: number, config: GameConfig) => kick >= config.penalties.kicksEach * 2

/** How many zones can be picked on this kick. */
export const zonesOnKick = (kick: number, config: GameConfig) => (isSuddenDeath(kick, config) ? config.penalties.columns : zoneCount(config))

/** Starts Penalties: players paired at random. With an odd number, one watches. */
export function startPenalties(room: Room, players: PlayerId[], ctx: Ctx): Room {
  const rolled = roll(room, 'penalties')
  const shuffled = rolled.rng.shuffle(players)
  const matches: PenaltyMatch[] = []
  for (let index = 0; index + 1 < shuffled.length; index += 2)
    matches.push({ a: shuffled[index], b: shuffled[index + 1], goals: [0, 0], saves: [0, 0], choices: {}, last: null, done: false })
  const game: PenaltiesState = {
    kind: 'penalties',
    players,
    phase: 'intro',
    kick: 0,
    matches,
    bye: shuffled.length % 2 === 1 ? shuffled[shuffled.length - 1] : null,
    deadlineAt: ctx.now + timed(ctx.config.room.introMs, room.extraTime, ctx.config),
  }
  return { ...rolled.room, status: 'playing', pausedBy: null, game }
}

/** `a` shoots on even kicks, `b` on odd ones. */
export function kickRoles(match: PenaltyMatch, kick: number): { shooter: PlayerId, keeper: PlayerId } {
  return kick % 2 === 0 ? { shooter: match.a, keeper: match.b } : { shooter: match.b, keeper: match.a }
}

export function matchOf(state: PenaltiesState, playerId: PlayerId): PenaltyMatch | null {
  return state.matches.find(match => match.a === playerId || match.b === playerId) ?? null
}

function openKick(state: PenaltiesState, kick: number, room: Room, ctx: Ctx): PenaltiesState {
  return {
    ...state,
    phase: 'aim',
    kick,
    matches: state.matches.map(match => (match.done ? match : { ...match, choices: {} })),
    deadlineAt: ctx.now + timed(isSuddenDeath(kick, ctx.config) ? ctx.config.penalties.suddenDeathKickMs : ctx.config.penalties.kickMs, room.extraTime, ctx.config),
  }
}

/**
 * Whether a match is over once `kicksTaken` kicks have been taken. After `kicksEach` each a lead wins it. Level, it
 * goes to sudden death: one kick each, for up to `suddenDeathRounds` rounds, and still level is a draw.
 */
export function matchDecided(match: PenaltyMatch, kicksTaken: number, config: GameConfig): boolean {
  const regular = config.penalties.kicksEach * 2
  if (kicksTaken < regular || kicksTaken % 2 !== 0)
    return false
  return match.goals[0] !== match.goals[1] || kicksTaken >= regular + config.penalties.suddenDeathRounds * 2
}

/** Resolves the kick in every match still playing. A missing choice is picked at random by the server. */
function resolveKick(state: PenaltiesState, room: Room, ctx: Ctx): { state: PenaltiesState, room: Room } {
  const rolled = roll(room, `kick-${state.kick}`)
  const zones = zonesOnKick(state.kick, ctx.config)
  const matches = state.matches.map((match, index): PenaltyMatch => {
    if (match.done)
      return match
    const { shooter, keeper } = kickRoles(match, state.kick)
    const rng = rolled.rng.fork(index)
    const aim = match.choices[shooter] ?? rng.int(0, zones - 1)
    const dive = match.choices[keeper] ?? rng.int(0, zones - 1)
    const goal = zoneColumn(aim, ctx.config) !== zoneColumn(dive, ctx.config)
    const shooterSide = shooter === match.a ? 0 : 1
    const goals: [number, number] = [...match.goals]
    const saves: [number, number] = [...match.saves]
    if (goal)
      goals[shooterSide] += 1
    else
      saves[1 - shooterSide] += 1
    return { ...match, goals, saves, choices: { [shooter]: aim, [keeper]: dive }, last: { kick: state.kick, shooter, aim, dive, goal } }
  })
  return {
    room: rolled.room,
    state: {
      ...state,
      phase: 'resolve',
      matches,
      deadlineAt: ctx.now + timed(ctx.config.penalties.resolveMs, room.extraTime, ctx.config),
    },
  }
}

function afterResolve(state: PenaltiesState, room: Room, ctx: Ctx): PenaltiesState {
  const taken = state.kick + 1
  const matches = state.matches.map(match => (match.done ? match : { ...match, done: matchDecided(match, taken, ctx.config) }))
  if (matches.every(match => match.done))
    return { ...state, matches, phase: 'results', deadlineAt: 0 }
  return openKick({ ...state, matches }, taken, room, ctx)
}

function everyoneChose(state: PenaltiesState, room: Room) {
  const active = new Set(activeOf(room, state.players))
  const waiting = state.matches.filter(match => !match.done).flatMap(match => [match.a, match.b]).filter(id => active.has(id))
  return waiting.length > 0 && waiting.every(id => matchOf(state, id)!.choices[id] !== undefined)
}

/** An aim or a dive. It is locked in once sent, and neither player sees the other's until the kick resolves. */
export function penaltiesChoose(state: PenaltiesState, room: Room, playerId: PlayerId, message: { kick: number, zone: number }, ctx: Ctx): PenaltiesState {
  if (state.phase !== 'aim' || message.kick !== state.kick)
    throw new RoomError('not-now')
  const match = matchOf(state, playerId)
  if (!match || match.done || !activeOf(room, state.players).includes(playerId))
    throw new RoomError('not-now')
  if (!Number.isInteger(message.zone) || message.zone < 0 || message.zone >= zonesOnKick(state.kick, ctx.config))
    throw new RoomError('bad-message')
  if (match.choices[playerId] !== undefined)
    return state
  return {
    ...state,
    matches: state.matches.map(item => (item === match ? { ...item, choices: { ...item.choices, [playerId]: message.zone } } : item)),
  }
}

export function penaltiesTick(state: PenaltiesState, room: Room, ctx: Ctx): { state: PenaltiesState, room: Room } {
  if (state.phase === 'intro' && ctx.now >= state.deadlineAt)
    return { state: openKick(state, 0, room, ctx), room }
  if (state.phase === 'aim' && (ctx.now >= state.deadlineAt || everyoneChose(state, room)))
    return resolveKick(state, room, ctx)
  if (state.phase === 'resolve' && ctx.now >= state.deadlineAt)
    return { state: afterResolve(state, room, ctx), room }
  return { state, room }
}

/** The host skips the intro card or the result on show. */
export function penaltiesNext(state: PenaltiesState, room: Room, ctx: Ctx): PenaltiesState {
  if (state.phase === 'intro')
    return openKick(state, 0, room, ctx)
  if (state.phase === 'resolve')
    return afterResolve(state, room, ctx)
  throw new RoomError('not-now')
}

export function penaltiesRestartTimers(state: PenaltiesState, room: Room, ctx: Ctx): PenaltiesState {
  const { config, now } = ctx
  const base = { intro: config.room.introMs, aim: isSuddenDeath(state.kick, config) ? config.penalties.suddenDeathKickMs : config.penalties.kickMs, resolve: config.penalties.resolveMs, results: 0 }[state.phase]
  return base === 0 ? state : { ...state, deadlineAt: now + timed(base, room.extraTime, config) }
}

export interface PenaltyRank {
  playerId: PlayerId
  rank: number
  goals: number
  saves: number
  /** They sat out: an odd number of players. */
  watched: boolean
}

/** Most goals scored first, then most saves made. Players level on both share a place. */
export function penaltiesRanking(state: PenaltiesState): PenaltyRank[] {
  const rows = state.players.map((playerId) => {
    const match = matchOf(state, playerId)
    const side = match?.a === playerId ? 0 : 1
    return { playerId, goals: match ? match.goals[side] : 0, saves: match ? match.saves[side] : 0, watched: !match }
  })
  const compare = (a: (typeof rows)[number], b: (typeof rows)[number]) =>
    Number(a.watched) - Number(b.watched) || b.goals - a.goals || b.saves - a.saves
  const sorted = [...rows].sort(compare)
  return sorted.map(row => ({ ...row, rank: sorted.findIndex(other => compare(other, row) === 0) + 1 }))
}
