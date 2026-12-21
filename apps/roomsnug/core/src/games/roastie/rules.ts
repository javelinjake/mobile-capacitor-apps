import type { GameConfig } from '../../config'
import type { Ctx } from '../../context'
import type { PlayerId, Room } from '../../types'
import type { RoastieDish, RoastieMenu, RoastieRank, RoastieReveal, RoastieState } from './types'
import { timed } from '../../config'
import { roll, RoomError } from '../../context'
import { activeOf } from '../../players'
import { drawFresh } from '../shared/fresh'
import { rankBy } from '../shared/ranking'

/**
 * The Last Roastie. Each round a menu goes round the table and everyone picks a dish in secret. A dish you have to
 * yourself scores its points; a dish two of you went for scores nothing. Six rounds, the last one doubled.
 */

/** How many dishes a room of this size is served. */
export function dishCount(players: number, config: GameConfig): number {
  const bands = config.roastie.dishes
  return (bands.find(band => players <= band.upTo) ?? bands[bands.length - 1]).count
}

/** `count` dishes from a full menu, spread from best to worst, so a short menu still has a prize and a booby prize. */
export function serveDishes(dishes: readonly RoastieDish[], count: number): RoastieDish[] {
  if (count >= dishes.length)
    return [...dishes]
  if (count <= 1)
    return dishes.slice(0, 1)
  const picked = new Set(Array.from({ length: count }, (_, index) => Math.round(index * (dishes.length - 1) / (count - 1))))
  return dishes.filter((_, index) => picked.has(index))
}

export const isFinalRound = (state: Pick<RoastieState, 'round' | 'rounds'>) => state.round === state.rounds - 1

export const roundMultiplier = (state: Pick<RoastieState, 'round' | 'rounds'>, config: GameConfig) => (isFinalRound(state) ? config.roastie.finalMultiplier : 1)

function menuOf(id: string, ctx: Ctx): RoastieMenu {
  const menu = ctx.content.games.roastie.menus.find(item => item.id === id)
  if (!menu)
    throw new Error(`Menu ${id} is not in the content.`)
  return menu
}

export function startRoastie(room: Room, players: PlayerId[], ctx: Ctx): Room {
  const menus = ctx.content.games.roastie.menus
  if (menus.length === 0)
    throw new RoomError('not-now')
  const rolled = roll(room, 'roastie')
  const dealt = drawFresh(rolled.room, 'roastie-menus', menus.map(menu => menu.id), ctx.config.roastie.rounds, rolled.rng)
  const zeros = Object.fromEntries(players.map(id => [id, 0]))
  const game: RoastieState = {
    kind: 'roastie',
    players,
    phase: 'intro',
    round: 0,
    rounds: ctx.config.roastie.rounds,
    menuIds: dealt.ids,
    menu: null,
    picks: {},
    deadlineAt: ctx.now + timed(ctx.config.room.introMs, room.extraTime, ctx.config),
    reveal: null,
    scores: { ...zeros },
    alone: { ...zeros },
  }
  return { ...dealt.room, status: 'playing', pausedBy: null, game }
}

function openRound(state: RoastieState, round: number, room: Room, ctx: Ctx): RoastieState {
  const full = menuOf(state.menuIds[round], ctx)
  return {
    ...state,
    phase: 'pick',
    round,
    menu: { ...full, dishes: serveDishes(full.dishes, dishCount(state.players.length, ctx.config)) },
    picks: {},
    reveal: null,
    deadlineAt: ctx.now + timed(ctx.config.roastie.pickMs, room.extraTime, ctx.config),
  }
}

/** Everyone still here has picked: the round closes shortly, unless its time is up sooner. */
function settled(state: RoastieState, room: Room, ctx: Ctx): RoastieState {
  const active = activeOf(room, state.players)
  if (active.length === 0 || !active.every(id => state.picks[id] !== undefined))
    return state
  const sooner = ctx.now + timed(ctx.config.roastie.settleMs, room.extraTime, ctx.config)
  return sooner < state.deadlineAt ? { ...state, deadlineAt: sooner } : state
}

/** Forks down: a dish with one fork in it scores, a dish with two or more scores nothing. */
export function scoreRoastieRound(state: RoastieState, config: GameConfig): RoastieReveal {
  const multiplier = roundMultiplier(state, config)
  const forks = new Map<string, number>()
  for (const dishId of Object.values(state.picks))
    forks.set(dishId, (forks.get(dishId) ?? 0) + 1)
  const points = new Map((state.menu?.dishes ?? []).map(dish => [dish.id, dish.points]))
  const gained = Object.fromEntries(state.players.map((id) => {
    const pick = state.picks[id]
    return [id, pick !== undefined && forks.get(pick) === 1 ? (points.get(pick) ?? 0) * multiplier : 0]
  }))
  return { round: state.round, multiplier, picks: { ...state.picks }, gained }
}

function closeRound(state: RoastieState, room: Room, ctx: Ctx): RoastieState {
  const reveal = scoreRoastieRound(state, ctx.config)
  const scores = { ...state.scores }
  const alone = { ...state.alone }
  for (const id of state.players) {
    scores[id] = (scores[id] ?? 0) + (reveal.gained[id] ?? 0)
    if ((reveal.gained[id] ?? 0) > 0)
      alone[id] = (alone[id] ?? 0) + 1
  }
  return { ...state, phase: 'reveal', reveal, scores, alone, deadlineAt: ctx.now + timed(ctx.config.roastie.revealMs, room.extraTime, ctx.config) }
}

function afterReveal(state: RoastieState, room: Room, ctx: Ctx): RoastieState {
  if (state.round + 1 >= state.rounds)
    return { ...state, phase: 'results', deadlineAt: 0 }
  return openRound(state, state.round + 1, room, ctx)
}

/** A pick, or a change of mind. Only dishes on this round's menu. */
export function roastiePick(state: RoastieState, room: Room, playerId: PlayerId, message: { round: number, dishId: string }, ctx: Ctx): RoastieState {
  if (state.phase !== 'pick' || message.round !== state.round || !state.players.includes(playerId))
    throw new RoomError('not-now')
  if (!state.menu?.dishes.some(dish => dish.id === message.dishId))
    throw new RoomError('bad-message')
  if (state.picks[playerId] === message.dishId)
    return state
  return settled({ ...state, picks: { ...state.picks, [playerId]: message.dishId } }, room, ctx)
}

export function roastieTick(state: RoastieState, room: Room, ctx: Ctx): RoastieState {
  if (state.phase === 'intro' && ctx.now >= state.deadlineAt)
    return openRound(state, 0, room, ctx)
  if (state.phase === 'pick') {
    // Someone who has not picked may have gone away since: the rest need not wait for them.
    const next = settled(state, room, ctx)
    return ctx.now >= next.deadlineAt ? closeRound(next, room, ctx) : next
  }
  if (state.phase === 'reveal' && ctx.now >= state.deadlineAt)
    return afterReveal(state, room, ctx)
  return state
}

/** The host skips the intro card or a reveal. Picking always gets its time. */
export function roastieNext(state: RoastieState, room: Room, ctx: Ctx): RoastieState {
  if (state.phase === 'intro')
    return openRound(state, 0, room, ctx)
  if (state.phase === 'reveal')
    return afterReveal(state, room, ctx)
  throw new RoomError('not-now')
}

export function roastieRestartTimers(state: RoastieState, room: Room, ctx: Ctx): RoastieState {
  const { config, now } = ctx
  const base = { intro: config.room.introMs, pick: config.roastie.pickMs, reveal: config.roastie.revealMs, results: 0 }[state.phase]
  return base === 0 ? state : { ...state, deadlineAt: now + timed(base, room.extraTime, config) }
}

/** Most points first, then most rounds with a dish to yourself. */
export function roastieRanking(state: RoastieState): RoastieRank[] {
  const rows = state.players.map(playerId => ({ playerId, score: state.scores[playerId] ?? 0, alone: state.alone[playerId] ?? 0 }))
  return rankBy(rows, row => [row.score, row.alone])
}
