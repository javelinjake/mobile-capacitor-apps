import type { Ctx } from './context'
import type { Chain, DoodleState, PlayerId, Room } from './types'
import { timed } from './config'
import { roll, RoomError } from './context'
import { winnersOf } from './games/shared/award-vote'
import { activeOf } from './players'
import { strokesProblem } from './strokes'

/** Starts Doodle Relay: one chain per player, each from a preset prompt, in a drawing order fixed for the game. */
export function startDoodle(room: Room, players: PlayerId[], ctx: Ctx): Room {
  const { config, content, now } = ctx
  if (content.prompts.length === 0)
    throw new RoomError('not-now')
  const rolled = roll(room, 'doodle')
  const order = rolled.rng.shuffle(players)
  const prompts = rolled.rng.shuffle(content.prompts)
  const chains: Chain[] = order.map((starterId, index) => ({
    id: `c${room.gamesStarted}-${index}`,
    prompt: prompts[index % prompts.length],
    starterId,
    layers: [],
  }))
  const game: DoodleState = {
    kind: 'doodle',
    players,
    phase: 'intro',
    turn: 0,
    turns: Math.min(players.length, config.doodle.maxTurns),
    order,
    chains,
    submitted: [],
    deadlineAt: now + timed(config.room.introMs, room.extraTime, config),
    voteDone: [],
    revealIndex: 0,
    awardIndex: 0,
    awards: [...config.doodle.awards, content.award3(room.themeId)],
    votes: [],
    winners: [],
  }
  return { ...rolled.room, status: 'playing', pausedBy: null, game }
}

/**
 * The chain a player draws on this turn. On turn `n` the player at position `i` adds to the chain started by
 * position `(i - n) mod players`, so everyone starts their own and then each chain passes down the line.
 */
export function chainForTurn(state: DoodleState, playerId: PlayerId, turn = state.turn): Chain | null {
  const position = state.order.indexOf(playerId)
  if (position === -1)
    return null
  const count = state.order.length
  const starter = state.order[(((position - turn) % count) + count) % count]
  return state.chains.find(chain => chain.starterId === starter) ?? null
}

/** The prompt card before a turn: everyone sees what they are about to draw, then every phone starts together. */
function openPrompt(state: DoodleState, turn: number, room: Room, ctx: Ctx): DoodleState {
  return {
    ...state,
    phase: 'prompt',
    turn,
    submitted: [],
    deadlineAt: ctx.now + timed(ctx.config.doodle.promptMs, room.extraTime, ctx.config),
  }
}

function openTurn(state: DoodleState, room: Room, ctx: Ctx): DoodleState {
  return {
    ...state,
    phase: 'draw',
    submitted: [],
    deadlineAt: ctx.now + timed(ctx.config.doodle.turnMs, room.extraTime, ctx.config),
  }
}

function openVote(state: DoodleState, awardIndex: number, room: Room, ctx: Ctx): DoodleState {
  return {
    ...state,
    phase: 'vote',
    awardIndex,
    votes: [...state.votes.slice(0, awardIndex), {}],
    voteDone: [],
    deadlineAt: ctx.now + timed(ctx.config.doodle.voteMs, room.extraTime, ctx.config),
  }
}

/** Ends the turn. Anyone who sent nothing (away, or their phone never answered) adds an empty layer. */
function closeTurn(state: DoodleState, room: Room, ctx: Ctx): DoodleState {
  const missing = state.order.filter(id => !state.submitted.includes(id))
  const chains = state.chains.map((chain) => {
    const drawer = missing.find(id => chainForTurn(state, id)?.id === chain.id)
    return drawer ? { ...chain, layers: [...chain.layers, { playerId: drawer, strokes: [] }] } : chain
  })
  const closed = { ...state, chains }
  if (state.turn + 1 < state.turns)
    return openPrompt(closed, state.turn + 1, room, ctx)
  return {
    ...closed,
    phase: 'reveal',
    revealIndex: 0,
    submitted: [],
    deadlineAt: ctx.now + timed(ctx.config.doodle.revealMs, room.extraTime, ctx.config),
  }
}

function afterReveal(state: DoodleState, room: Room, ctx: Ctx): DoodleState {
  if (state.revealIndex + 1 < state.chains.length) {
    return {
      ...state,
      revealIndex: state.revealIndex + 1,
      deadlineAt: ctx.now + timed(ctx.config.doodle.revealMs, room.extraTime, ctx.config),
    }
  }
  return openVote(state, 0, room, ctx)
}

/** The chains with the most votes for an award. A tie shares it; no votes at all means nobody wins it. */
export function awardWinners(state: DoodleState, awardIndex: number): string[] {
  return winnersOf(state.votes[awardIndex] ?? {}, state.chains.map(chain => chain.id))
}

function closeVote(state: DoodleState, room: Room, ctx: Ctx): DoodleState {
  const winners = [...state.winners.slice(0, state.awardIndex), awardWinners(state, state.awardIndex)]
  const closed = { ...state, winners }
  if (state.awardIndex + 1 < state.awards.length)
    return openVote(closed, state.awardIndex + 1, room, ctx)
  return { ...closed, phase: 'results', deadlineAt: 0 }
}

/** Who may vote right now: everyone in the game who is here. Away players do not vote. */
const voters = (state: DoodleState, room: Room) => activeOf(room, state.players)

function everyoneSubmitted(state: DoodleState, room: Room) {
  const active = activeOf(room, state.order)
  return active.length > 0 && active.every(id => state.submitted.includes(id))
}

/** Everyone here has tapped Done. (Only a vote can be changed until then, so Done is what ends the round early.) */
function everyoneDone(state: DoodleState, room: Room) {
  const active = voters(state, room)
  return active.length > 0 && active.every(id => state.voteDone.includes(id))
}

/** A player's strokes for this turn: sent on Done, or by the phone itself at the deadline. */
export function doodleSubmit(state: DoodleState, room: Room, playerId: PlayerId, message: { chainId: string, strokes: unknown }, ctx: Ctx): DoodleState {
  if (state.phase !== 'draw')
    throw new RoomError('not-now')
  const chain = chainForTurn(state, playerId)
  if (!chain || chain.id !== message.chainId || state.submitted.includes(playerId))
    throw new RoomError('not-now')
  if (strokesProblem(message.strokes, ctx.config.doodle))
    throw new RoomError('bad-drawing')
  const strokes = message.strokes as Chain['layers'][number]['strokes']
  const submitted: DoodleState = {
    ...state,
    submitted: [...state.submitted, playerId],
    chains: state.chains.map(item => (item.id === chain.id ? { ...item, layers: [...item.layers, { playerId, strokes }] } : item)),
  }
  return everyoneSubmitted(submitted, room) ? closeTurn(submitted, room, ctx) : submitted
}

/** One vote per award. Nobody can vote for the chain they started. A vote can be changed until Done is tapped. */
export function doodleVote(state: DoodleState, room: Room, playerId: PlayerId, message: { awardIndex: number, chainId: string }): DoodleState {
  if (state.phase !== 'vote' || message.awardIndex !== state.awardIndex)
    throw new RoomError('not-now')
  if (!voters(state, room).includes(playerId) || state.voteDone.includes(playerId))
    throw new RoomError('not-now')
  const chain = state.chains.find(item => item.id === message.chainId)
  if (!chain || chain.starterId === playerId)
    throw new RoomError('not-now')
  const votes = [...state.votes]
  votes[state.awardIndex] = { ...(state.votes[state.awardIndex] ?? {}), [playerId]: chain.id }
  return { ...state, votes }
}

/** A player is happy with their vote (or has none to give). When everyone here is, the award closes early. */
export function doodleDone(state: DoodleState, room: Room, playerId: PlayerId, message: { awardIndex: number }, ctx: Ctx): DoodleState {
  if (state.phase !== 'vote' || message.awardIndex !== state.awardIndex)
    throw new RoomError('not-now')
  if (!voters(state, room).includes(playerId))
    throw new RoomError('not-now')
  if (state.voteDone.includes(playerId))
    return state
  const done = { ...state, voteDone: [...state.voteDone, playerId] }
  return everyoneDone(done, room) ? closeVote(done, room, ctx) : done
}

export function doodleTick(state: DoodleState, room: Room, ctx: Ctx): DoodleState {
  const { now, config } = ctx
  if (state.phase === 'intro' && now >= state.deadlineAt)
    return openPrompt(state, 0, room, ctx)
  if (state.phase === 'prompt' && now >= state.deadlineAt)
    return openTurn(state, room, ctx)
  if (state.phase === 'draw' && (now >= state.deadlineAt + config.doodle.submitGraceMs || everyoneSubmitted(state, room)))
    return closeTurn(state, room, ctx)
  if (state.phase === 'reveal' && now >= state.deadlineAt)
    return afterReveal(state, room, ctx)
  if (state.phase === 'vote' && (now >= state.deadlineAt || everyoneDone(state, room)))
    return closeVote(state, room, ctx)
  return state
}

/** The host skips the intro card or the chain on show. */
export function doodleNext(state: DoodleState, room: Room, ctx: Ctx): DoodleState {
  if (state.phase === 'intro')
    return openPrompt(state, 0, room, ctx)
  if (state.phase === 'reveal')
    return afterReveal(state, room, ctx)
  throw new RoomError('not-now')
}

export function doodleRestartTimers(state: DoodleState, room: Room, ctx: Ctx): DoodleState {
  const { config, now } = ctx
  const base = { intro: config.room.introMs, prompt: config.doodle.promptMs, draw: config.doodle.turnMs, reveal: config.doodle.revealMs, vote: config.doodle.voteMs, results: 0 }[state.phase]
  return base === 0 ? state : { ...state, deadlineAt: now + timed(base, room.extraTime, config) }
}

/** When the draw phase will move on by itself (the deadline plus the wait for the phones' automatic submits). */
export function doodleWakeAt(state: DoodleState, ctx: Ctx): number {
  return state.phase === 'draw' ? state.deadlineAt + ctx.config.doodle.submitGraceMs : state.deadlineAt
}
