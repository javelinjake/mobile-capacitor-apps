import type { GameConfig } from '../../config'
import type { Ctx } from '../../context'
import type { PlayerId, Room } from '../../types'
import type { WaitCard, WaitRank, WaitReveal, WaitState } from './types'
import { timed } from '../../config'
import { roll, RoomError } from '../../context'
import { activeOf } from '../../players'
import { acceptedElapsed } from '../../quiz'
import { drawFresh } from '../shared/fresh'
import { rankBy } from '../shared/ranking'

/**
 * Wait for It…. The clock shows for two seconds, then hides. Tap when you think the target has passed. From the third
 * round, one or two players are handed something to do out loud, to throw everyone else's count.
 */

/** Points for a tap this far from the target: all of them on the dot, none from `zeroAtMs` out. */
export function tapPoints(missMs: number, config: GameConfig): number {
  const { perfectPoints, zeroAtMs } = config.wait
  return Math.round(perfectPoints * Math.max(0, 1 - Math.abs(missMs) / zeroAtMs))
}

/** How many distractors a round has. */
export function distractorsFor(round: number, players: number, config: GameConfig): number {
  const { distractFromRound, distractMinPlayers, twoDistractorsFrom } = config.wait
  if (round < distractFromRound || players < distractMinPlayers)
    return 0
  return players >= twoDistractorsFrom ? 2 : 1
}

/**
 * Scores a round. Tappers score their tap; distractors score how far out the tappers were, on average. A tapper still
 * here who never tapped was thrown completely; one who had gone away (`active` is who is still here) and never tapped
 * was not thrown by anyone, so they are left out of the average.
 */
export function scoreWaitRound(state: WaitState, config: GameConfig, active: readonly PlayerId[]): Record<PlayerId, number> {
  const { perfectPoints, zeroAtMs } = config.wait
  const tappers = state.players.filter(id => !state.distractors.includes(id) && (state.taps[id] !== undefined || active.includes(id)))
  const misses = tappers.map(id => (state.taps[id] === undefined ? zeroAtMs : Math.min(zeroAtMs, Math.abs(state.taps[id] - state.targetMs))))
  const thrown = misses.length === 0 ? 0 : Math.round(perfectPoints * (misses.reduce((sum, miss) => sum + miss, 0) / misses.length) / zeroAtMs)
  return Object.fromEntries(state.players.map((id) => {
    if (state.distractors.includes(id))
      return [id, thrown]
    const tap = state.taps[id]
    return [id, tap === undefined ? 0 : tapPoints(tap - state.targetMs, config)]
  }))
}

export function startWait(room: Room, players: PlayerId[], ctx: Ctx): Room {
  const zeros = Object.fromEntries(players.map(id => [id, 0]))
  const game: WaitState = {
    kind: 'wait',
    players,
    phase: 'intro',
    round: 0,
    rounds: ctx.config.wait.rounds,
    targetMs: 0,
    startAt: 0,
    deadlineAt: ctx.now + timed(ctx.config.room.introMs, room.extraTime, ctx.config),
    distractors: [],
    cards: {},
    taps: {},
    reveal: null,
    scores: { ...zeros },
    distracted: { ...zeros },
  }
  return { ...room, status: 'playing', pausedBy: null, game }
}

/** The next round's target and roles. Distracting goes to whoever has done it least, by lot among them. */
function openBrief(state: WaitState, round: number, room: Room, ctx: Ctx): { state: WaitState, room: Room } {
  const { config } = ctx
  const rolled = roll(room, `wait-${round}`)
  const rng = rolled.rng
  const targetMs = round === 0
    ? config.wait.firstTargetMs
    : rng.int(Math.ceil(config.wait.minTargetMs / config.wait.targetStepMs), Math.floor(config.wait.maxTargetMs / config.wait.targetStepMs)) * config.wait.targetStepMs
  const count = distractorsFor(round, state.players.length, config)
  const active = activeOf(room, state.players)
  const pool = rng.shuffle(active.length > count ? active : state.players)
  const distractors = [...pool].sort((a, b) => (state.distracted[a] ?? 0) - (state.distracted[b] ?? 0)).slice(0, count)
  const decks = ctx.content.games.wait.distractions
  const dealt = drawFresh(rolled.room, 'wait-cards', decks.map(card => card.id), distractors.length, rng.fork('cards'))
  const cards: Record<PlayerId, WaitCard> = {}
  for (const [index, id] of distractors.entries()) {
    const card = decks.find(item => item.id === dealt.ids[index])
    if (card)
      cards[id] = card
  }
  return {
    room: dealt.room,
    state: {
      ...state,
      phase: 'brief',
      round,
      targetMs,
      startAt: 0,
      distractors,
      cards,
      taps: {},
      reveal: null,
      deadlineAt: ctx.now + timed(config.wait.briefMs, room.extraTime, config),
    },
  }
}

/** The clock starts a moment from now, so every phone starts it together. It runs until a tap could no longer score. */
function openCount(state: WaitState, ctx: Ctx): WaitState {
  const startAt = ctx.now + ctx.config.room.leadMs
  return { ...state, phase: 'count', startAt, deadlineAt: startAt + state.targetMs + ctx.config.wait.zeroAtMs }
}

function closeRound(state: WaitState, room: Room, ctx: Ctx): WaitState {
  const gained = scoreWaitRound(state, ctx.config, activeOf(room, state.players))
  const scores = { ...state.scores }
  const distracted = { ...state.distracted }
  for (const id of state.players)
    scores[id] = (scores[id] ?? 0) + (gained[id] ?? 0)
  for (const id of state.distractors)
    distracted[id] = (distracted[id] ?? 0) + 1
  const reveal: WaitReveal = { round: state.round, targetMs: state.targetMs, taps: { ...state.taps }, distractors: state.distractors, gained }
  return { ...state, phase: 'reveal', reveal, scores, distracted, deadlineAt: ctx.now + timed(ctx.config.wait.revealMs, room.extraTime, ctx.config) }
}

function afterReveal(state: WaitState, room: Room, ctx: Ctx): { state: WaitState, room: Room } {
  if (state.round + 1 >= state.rounds)
    return { state: { ...state, phase: 'results', deadlineAt: 0 }, room }
  return openBrief(state, state.round + 1, room, ctx)
}

function tappersStillToGo(state: WaitState, room: Room) {
  return activeOf(room, state.players).filter(id => !state.distractors.includes(id) && state.taps[id] === undefined)
}

/**
 * A tap. The phone's own timing is believed only within this game's narrow allowance (see its config). Distractors do
 * not tap, and a tap before the clock starts is refused.
 */
export function waitTap(state: WaitState, room: Room, playerId: PlayerId, message: { round: number, elapsedMs: number }, ctx: Ctx): WaitState {
  if (state.phase !== 'count' || message.round !== state.round || !state.players.includes(playerId) || state.distractors.includes(playerId) || ctx.now < state.startAt)
    throw new RoomError('not-now')
  if (state.taps[playerId] !== undefined)
    return state
  const limitMs = state.deadlineAt - state.startAt
  const { clientEarlyAllowanceMs, clientLateAllowanceMs } = ctx.config.wait
  const elapsed = acceptedElapsed(message.elapsedMs, ctx.now - state.startAt, limitMs, { earlyMs: clientEarlyAllowanceMs, lateMs: clientLateAllowanceMs })
  const next = { ...state, taps: { ...state.taps, [playerId]: elapsed } }
  return tappersStillToGo(next, room).length === 0 ? closeRound(next, room, ctx) : next
}

export function waitTick(state: WaitState, room: Room, ctx: Ctx): WaitState | { state: WaitState, room: Room } {
  if (state.phase === 'intro' && ctx.now >= state.deadlineAt)
    return openBrief(state, 0, room, ctx)
  if (state.phase === 'brief' && ctx.now >= state.deadlineAt)
    return openCount(state, ctx)
  if (state.phase === 'count' && (ctx.now >= state.deadlineAt || (ctx.now >= state.startAt && tappersStillToGo(state, room).length === 0)))
    return closeRound(state, room, ctx)
  if (state.phase === 'reveal' && ctx.now >= state.deadlineAt)
    return afterReveal(state, room, ctx)
  return state
}

export function waitNext(state: WaitState, room: Room, ctx: Ctx): WaitState | { state: WaitState, room: Room } {
  if (state.phase === 'intro')
    return openBrief(state, 0, room, ctx)
  if (state.phase === 'reveal')
    return afterReveal(state, room, ctx)
  throw new RoomError('not-now')
}

/** After a pause the round starts again from its brief: a count cannot be resumed halfway. */
export function waitRestartTimers(state: WaitState, room: Room, ctx: Ctx): WaitState {
  const { config, now } = ctx
  if (state.phase === 'count' || state.phase === 'brief')
    return { ...state, phase: 'brief', taps: {}, startAt: 0, deadlineAt: now + timed(config.wait.briefMs, room.extraTime, config) }
  const base = { intro: config.room.introMs, reveal: config.wait.revealMs, results: 0 }[state.phase]
  return base === 0 ? state : { ...state, deadlineAt: now + timed(base, room.extraTime, config) }
}

export function waitRanking(state: WaitState): WaitRank[] {
  return rankBy(state.players.map(playerId => ({ playerId, score: state.scores[playerId] ?? 0 })), row => [row.score])
}
